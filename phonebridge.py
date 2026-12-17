"""PhoneBridge: простой USB-мост Android -> Windows/Linux для экранных касаний."""
from __future__ import print_function

import base64
import json
import math
import os
import queue
import shutil
import subprocess
import sys
import threading

APP_NAME = "PhoneBridge"
SCREEN_MAX_WIDTH = 900
SCREEN_MAX_HEIGHT = 720
REFRESH_MS = 1200
DEFAULT_KEYS = [
    "W", "A", "S", "D", "Space", "Enter", "Shift", "Ctrl",
    "Up", "Down", "Left", "Right", "J", "K", "L", "U", "I", "O",
    "1", "2", "3", "4", "5", "6", "7", "8", "9", "0",
]


def config_path():
    """Return a writable per-user config path (works on Windows 7 too)."""
    if sys.platform == "win32":
        base = os.environ.get("APPDATA") or os.path.expanduser("~")
    else:
        base = os.environ.get("XDG_CONFIG_HOME") or os.path.join(os.path.expanduser("~"), ".config")
    folder = os.path.join(base, APP_NAME)
    if not os.path.isdir(folder):
        os.makedirs(folder)
    return os.path.join(folder, "controls.json")


def normalize_key(key):
    key = str(key).strip().lower()
    if not key:
        raise ValueError("Пустая клавиша")
    # Tk reports physical modifier/enter keys using these canonical keysyms.
    return {"enter": "return", "shift": "shift_l", "ctrl": "control_l"}.get(key, key)


def load_mappings(path):
    """Load key -> physical screenshot pixel coordinate mapping."""
    try:
        with open(path, "r") as stream:
            data = json.load(stream)
        if data.get("version") != 1 or not isinstance(data.get("mappings"), dict):
            return {}
        result = {}
        for key, point in data["mappings"].items():
            if (isinstance(point, dict) and isinstance(point.get("x"), int)
                    and isinstance(point.get("y"), int)):
                result[normalize_key(key)] = {"x": point["x"], "y": point["y"]}
        return result
    except (IOError, ValueError, TypeError):
        return {}


def save_mappings(path, mappings):
    folder = os.path.dirname(path)
    if folder and not os.path.isdir(folder):
        os.makedirs(folder)
    with open(path, "w") as stream:
        json.dump({"version": 1, "mappings": mappings}, stream, indent=2, sort_keys=True)


def application_dir():
    if getattr(sys, "frozen", False):
        return os.path.dirname(sys.executable)
    return os.path.dirname(os.path.abspath(__file__))


def subprocess_no_console():
    return getattr(subprocess, "CREATE_NO_WINDOW", 0) if sys.platform == "win32" else 0


def find_adb():
    """Prefer the Win7-compatible ADB shipped beside scrcpy; fall back to PATH."""
    executable = "adb.exe" if sys.platform == "win32" else "adb"
    root = application_dir()
    candidates = [os.path.join(root, "scrcpy", executable),
                  os.path.join(root, "platform-tools", executable),
                  os.path.join(root, executable)]
    for candidate in candidates:
        if os.path.isfile(candidate):
            return candidate
    return shutil.which(executable)


def find_scrcpy():
    executable = "scrcpy.exe" if sys.platform == "win32" else "scrcpy"
    candidate = os.path.join(application_dir(), "scrcpy", executable)
    return candidate if os.path.isfile(candidate) else None


def key_from_virtual_key(vk):
    if 0x41 <= vk <= 0x5A:
        return chr(vk).lower()
    if 0x30 <= vk <= 0x39:
        return chr(vk)
    special = {
        0x20: "space", 0x0D: "return", 0xA0: "shift_l", 0xA1: "shift_l",
        0x10: "shift_l", 0xA2: "control_l", 0xA3: "control_l", 0x11: "control_l",
        0x25: "left", 0x26: "up", 0x27: "right", 0x28: "down",
    }
    return special.get(vk)


class PhoneBridgeApp(object):
    def __init__(self, root):
        self.root = root
        self.root.title("PhoneBridge — Android по USB")
        self.root.geometry("1080x760")
        self.root.minsize(900, 600)
        self.adb = find_adb()
        self.config_file = config_path()
        self.mappings = load_mappings(self.config_file)
        self.devices = []
        self.serial = None
        self.scrcpy_process = None
        self.scrcpy_log_handle = None
        self.keyboard_hook = None
        self._keyboard_callback = None
        self.image = None
        self.source_width = 0
        self.source_height = 0
        self.display_scale = 1
        self.pressed = set()
        self.tap_queue = queue.Queue()
        self.tap_worker = threading.Thread(target=self._tap_loop, daemon=True)
        self.tap_worker.start()
        self.selected_key = tk.StringVar(value="W")
        self.status = tk.StringVar(value="Запуск…")

        top = ttk.Frame(root, padding=(10, 10, 10, 6))
        top.pack(fill="x")
        ttk.Label(top, text="Телефон:").pack(side="left")
        self.device_box = ttk.Combobox(top, state="readonly", width=34)
        self.device_box.pack(side="left", padx=6)
        self.device_box.bind("<<ComboboxSelected>>", self._device_selected)
        ttk.Button(top, text="Обновить ADB", command=self.refresh_devices).pack(side="left", padx=3)
        ttk.Label(top, text="Клавиша:").pack(side="left", padx=(14, 3))
        self.key_box = ttk.Combobox(top, state="readonly", width=9,
                                    values=DEFAULT_KEYS, textvariable=self.selected_key)
        self.key_box.pack(side="left")
        ttk.Button(top, text="Удалить клавишу", command=self.remove_selected).pack(side="left", padx=6)
        self.mirror_button = ttk.Button(top, text="Запустить scrcpy", command=self.start_mirror)
        self.mirror_button.pack(side="left", padx=6)
        ttk.Button(top, text="Остановить", command=self.stop_mirror).pack(side="left", padx=2)

        self.canvas = tk.Canvas(root, width=SCREEN_MAX_WIDTH, height=SCREEN_MAX_HEIGHT,
                                bg="#17191d", highlightthickness=0, cursor="crosshair")
        self.canvas.pack(fill="both", expand=True, padx=10, pady=4)
        self.canvas.bind("<Button-1>", self.set_mapping)
        self.canvas.bind("<Button-3>", self.remove_nearest)
        self.canvas.bind("<Configure>", lambda _event: self._draw())
        self.canvas.bind_all("<KeyPress>", self.key_down)
        self.canvas.bind_all("<KeyRelease>", self.key_up)

        bottom = ttk.Frame(root, padding=(10, 5, 10, 10))
        bottom.pack(fill="x")
        ttk.Label(bottom, textvariable=self.status).pack(side="left", fill="x", expand=True)
        ttk.Button(bottom, text="Диагностика ADB", command=self.diagnose_adb).pack(side="right", padx=(8, 0))
        ttk.Label(bottom, text="ЛКМ — точка · ПКМ — удалить · в scrcpy зажми ЛКМ и веди для touch-drag").pack(side="right")

        if not self.adb:
            self.status.set("ADB не найден: скачай полный архив PhoneBridge и распакуй папку scrcpy рядом с EXE.")
        else:
            self.refresh_devices()
        if sys.platform == "win32":
            self._install_keyboard_hook()
        self.root.after(300, self._refresh_screen)
        self.root.protocol("WM_DELETE_WINDOW", self.close)

    def _install_keyboard_hook(self):
        """Capture mapped keys only while the scrcpy mirror window is focused."""
        try:
            import ctypes
            user32 = ctypes.windll.user32
            kernel32 = ctypes.windll.kernel32
            callback_type = ctypes.WINFUNCTYPE(ctypes.c_ssize_t, ctypes.c_int,
                                               ctypes.c_size_t, ctypes.c_ssize_t)
            kernel32.GetModuleHandleW.argtypes = [ctypes.c_wchar_p]
            kernel32.GetModuleHandleW.restype = ctypes.c_void_p
            user32.GetForegroundWindow.restype = ctypes.c_void_p
            user32.GetWindowTextLengthW.argtypes = [ctypes.c_void_p]
            user32.GetWindowTextW.argtypes = [ctypes.c_void_p, ctypes.c_wchar_p, ctypes.c_int]
            user32.SetWindowsHookExW.argtypes = [ctypes.c_int, callback_type,
                                                 ctypes.c_void_p, ctypes.c_uint32]
            user32.SetWindowsHookExW.restype = ctypes.c_void_p
            user32.CallNextHookEx.argtypes = [ctypes.c_void_p, ctypes.c_int,
                                              ctypes.c_size_t, ctypes.c_ssize_t]
            user32.CallNextHookEx.restype = ctypes.c_ssize_t
            user32.UnhookWindowsHookEx.argtypes = [ctypes.c_void_p]
            user32.UnhookWindowsHookEx.restype = ctypes.c_int
            self._hook_user32 = user32
            keydown = (0x0100, 0x0104)  # WM_KEYDOWN / WM_SYSKEYDOWN
            keyup = (0x0101, 0x0105)    # WM_KEYUP / WM_SYSKEYUP

            class KeyboardData(ctypes.Structure):
                _fields_ = [("vkCode", ctypes.c_uint32), ("scanCode", ctypes.c_uint32),
                            ("flags", ctypes.c_uint32), ("time", ctypes.c_uint32),
                            ("dwExtraInfo", ctypes.c_size_t)]

            def callback(n_code, w_param, l_param):
                try:
                    if n_code == 0 and self.scrcpy_process is not None and self.scrcpy_process.poll() is None:
                        hwnd = user32.GetForegroundWindow()
                        title_length = user32.GetWindowTextLengthW(hwnd)
                        title = ctypes.create_unicode_buffer(title_length + 1)
                        user32.GetWindowTextW(hwnd, title, len(title))
                        if title.value == "PhoneBridge Mirror" and w_param in keydown + keyup:
                            data = ctypes.cast(l_param, ctypes.POINTER(KeyboardData)).contents
                            key = key_from_virtual_key(data.vkCode)
                            if key in self.mappings:
                                if w_param in keydown:
                                    if key not in self.pressed:
                                        self.pressed.add(key)
                                        point = self.mappings[key]
                                        if self.serial:
                                            self.tap_queue.put((self.serial, point["x"], point["y"]))
                                else:
                                    self.pressed.discard(key)
                                return 1
                except Exception:
                    pass
                return user32.CallNextHookEx(self.keyboard_hook, n_code, w_param, l_param)

            self._keyboard_callback = callback_type(callback)
            self.keyboard_hook = user32.SetWindowsHookExW(
                13, self._keyboard_callback, kernel32.GetModuleHandleW(None), 0)
            if not self.keyboard_hook:
                self.status.set("Windows не включил перехват клавиш; запусти PhoneBridge от имени обычного пользователя.")
        except Exception as error:
            self.status.set("Глобальные клавиши недоступны: " + str(error))

    def start_mirror(self):
        if not self.serial:
            self.refresh_devices()
            if not self.serial:
                return
        if self.scrcpy_process is not None and self.scrcpy_process.poll() is None:
            self.status.set("scrcpy уже запущен. Управляй в окне PhoneBridge Mirror.")
            return
        scrcpy = find_scrcpy()
        if not scrcpy:
            self.status.set("Не найден scrcpy.exe. Используй полный ZIP-релиз и распакуй папку scrcpy рядом с PhoneBridge.exe.")
            return
        try:
            environment = os.environ.copy()
            environment["ADB"] = self.adb
            log_path = os.path.join(os.path.dirname(self.config_file), "scrcpy.log")
            self.scrcpy_log_handle = open(log_path, "wb")
            self.scrcpy_process = subprocess.Popen(
                [scrcpy, "-s", self.serial, "--window-title=PhoneBridge Mirror",
                 "--max-size=1600", "--bit-rate=8M", "--max-fps=60"],
                cwd=os.path.dirname(scrcpy), env=environment,
                stdout=self.scrcpy_log_handle, stderr=subprocess.STDOUT)
            self.status.set("Поток scrcpy запущен · мышь: зажми ЛКМ и веди · назначенные клавиши работают при активном окне зеркала")
            self.root.after(1000, self._monitor_mirror)
        except Exception as error:
            if self.scrcpy_log_handle:
                try:
                    self.scrcpy_log_handle.close()
                except Exception:
                    pass
                self.scrcpy_log_handle = None
            self.status.set("Не удалось запустить scrcpy: " + str(error))

    def _monitor_mirror(self):
        if self.scrcpy_process is None:
            return
        code = self.scrcpy_process.poll()
        if code is None:
            self.root.after(1000, self._monitor_mirror)
        else:
            detail = ""
            if self.scrcpy_log_handle:
                try:
                    self.scrcpy_log_handle.flush()
                    self.scrcpy_log_handle.seek(0)
                    lines = self.scrcpy_log_handle.read().decode("utf-8", "replace").splitlines()
                    if code and lines:
                        detail = " · " + " | ".join(lines[-2:])[:220]
                except Exception:
                    pass
                try:
                    self.scrcpy_log_handle.close()
                except Exception:
                    pass
                self.scrcpy_log_handle = None
            self.status.set("Окно scrcpy закрыто" + (" · код " + str(code) if code else "") + detail)
            self.scrcpy_process = None

    def stop_mirror(self):
        process = self.scrcpy_process
        self.scrcpy_process = None
        if process is not None and process.poll() is None:
            try:
                process.terminate()
                process.wait(timeout=3)
            except Exception:
                try:
                    process.kill()
                except Exception:
                    pass
            self.status.set("Зеркало остановлено")
        if self.scrcpy_log_handle:
            try:
                self.scrcpy_log_handle.close()
            except Exception:
                pass
            self.scrcpy_log_handle = None

    def _run_adb(self, args, timeout=8):
        if not self.adb:
            raise RuntimeError("ADB не найден")
        command = [self.adb]
        if self.serial:
            command.extend(["-s", self.serial])
        command.extend(args)
        return subprocess.check_output(command, stderr=subprocess.STDOUT, timeout=timeout,
                                       creationflags=subprocess_no_console())

    def diagnose_adb(self):
        """Run explicit ADB checks and save all output instead of hiding crashes."""
        report = ["PhoneBridge ADB diagnostic", "ADB path: " + str(self.adb), ""]
        if not self.adb:
            report.append("ERROR: adb.exe was not found. Use the full ZIP release and keep its scrcpy folder beside PhoneBridge.exe.")
        else:
            creationflags = subprocess_no_console()
            for args in (["version"], ["start-server"], ["devices", "-l"]):
                report.append("$ adb " + " ".join(args))
                try:
                    result = subprocess.run([self.adb] + list(args), stdout=subprocess.PIPE,
                                            stderr=subprocess.STDOUT, timeout=12,
                                            creationflags=creationflags)
                    output = result.stdout.decode("utf-8", "replace").strip()
                    report.append("exit code: " + str(result.returncode))
                    report.append(output if output else "(no output)")
                except subprocess.TimeoutExpired as error:
                    output = error.output or b""
                    if not isinstance(output, str):
                        output = output.decode("utf-8", "replace")
                    report.append("TIMEOUT after 12 seconds")
                    if output:
                        report.append(output.strip())
                except Exception as error:
                    report.append(type(error).__name__ + ": " + str(error))
                report.append("")
        text = "\n".join(report)
        log_path = os.path.join(os.path.dirname(self.config_file), "adb-diagnostic.txt")
        try:
            with open(log_path, "w") as stream:
                stream.write(text)
        except Exception:
            log_path = "(не удалось сохранить файл диагностики)"
        self.status.set("Диагностика ADB записана: " + log_path)
        messagebox.showinfo("Диагностика ADB", text[:3500] + "\n\nПолный отчёт: " + log_path,
                            parent=self.root)

    def refresh_devices(self):
        if not self.adb:
            self.status.set("ADB не найден. Положите adb.exe в platform-tools рядом с программой или добавьте в PATH.")
            return
        try:
            output = subprocess.check_output([self.adb, "devices"], stderr=subprocess.STDOUT,
                                             timeout=8, creationflags=subprocess_no_console()).decode("utf-8", "replace")
            self.devices = []
            unavailable = []
            for line in output.splitlines()[1:]:
                columns = line.strip().split()
                if len(columns) >= 2:
                    if columns[1] == "device":
                        self.devices.append(columns[0])
                    else:
                        unavailable.append(columns[0] + " (" + columns[1] + ")")
            self.device_box["values"] = self.devices
            if self.devices:
                self.device_box.current(0)
                self.serial = self.devices[0]
                self.status.set("Подключён: " + self.serial + " · включите USB debugging, если экран не появляется")
            elif unavailable:
                self.serial = None
                self.status.set("Телефон найден, но не авторизован: разблокируйте его и подтвердите RSA-диалог USB debugging")
            else:
                self.serial = None
                self.status.set("Телефон не виден: проверь кабель с передачей данных и USB debugging; если не помогло — поставь ADB-драйвер производителя телефона.")
        except Exception as error:
            detail = getattr(error, "output", b"") or b""
            if not isinstance(detail, str):
                detail = detail.decode("utf-8", "replace")
            detail = detail.strip() or str(error)
            self.status.set("ADB не запустился: " + detail[:160] + " · нажми «Диагностика ADB» для полного отчёта")

    def _device_selected(self, _event=None):
        if self.scrcpy_process is not None:
            self.stop_mirror()
        index = self.device_box.current()
        self.serial = self.devices[index] if 0 <= index < len(self.devices) else None
        self.status.set("Выбран телефон: " + (self.serial or "нет"))

    def _refresh_screen(self):
        if self.serial:
            try:
                png = self._run_adb(["exec-out", "screencap", "-p"], timeout=7)
                photo = tk.PhotoImage(data=base64.b64encode(png))
                self.source_width, self.source_height = photo.width(), photo.height()
                max_w = max(240, self.canvas.winfo_width() - 8)
                max_h = max(240, self.canvas.winfo_height() - 8)
                self.display_scale = max(1, int(math.ceil(max(self.source_width / float(max_w),
                                                               self.source_height / float(max_h)))))
                if self.display_scale > 1:
                    photo = photo.subsample(self.display_scale, self.display_scale)
                self.image = photo
                self._draw()
            except Exception as error:
                self.status.set("Не удалось получить экран: " + str(error)[:150])
        interval = 2200 if self.scrcpy_process is not None and self.scrcpy_process.poll() is None else REFRESH_MS
        self.root.after(interval, self._refresh_screen)

    def _draw(self):
        self.canvas.delete("all")
        if self.image is None:
            self.canvas.create_text(18, 20, anchor="nw", fill="#d5d8df",
                                    font=("Segoe UI", 12),
                                    text="Подключите Android по USB, включите USB debugging и нажмите «Обновить ADB».\n\n"
                                         "Выберите клавишу сверху и щёлкните по изображению, чтобы назначить точку касания.")
            return
        self.canvas.create_image(4, 4, image=self.image, anchor="nw")
        shown_w, shown_h = self.image.width(), self.image.height()
        ratio_x = shown_w / float(self.source_width)
        ratio_y = shown_h / float(self.source_height)
        for key, point in self.mappings.items():
            x, y = 4 + point["x"] * ratio_x, 4 + point["y"] * ratio_y
            label = self._label(key)
            self.canvas.create_oval(x - 17, y - 17, x + 17, y + 17,
                                    fill="#d84242", outline="white", width=2, tags=("mapping",))
            self.canvas.create_text(x, y, text=label, fill="white",
                                    font=("Segoe UI", 10, "bold"), tags=("mapping",))

    @staticmethod
    def _label(key):
        special = {"space": "␣", "return": "↵", "shift_l": "Shift", "control_l": "Ctrl",
                   "up": "↑", "down": "↓", "left": "←", "right": "→"}
        return special.get(key, key.upper())

    def set_mapping(self, event):
        if self.image is None:
            return
        x, y = event.x - 4, event.y - 4
        if x < 0 or y < 0 or x >= self.image.width() or y >= self.image.height():
            return
        source_x = int(round(x * self.source_width / float(self.image.width())))
        source_y = int(round(y * self.source_height / float(self.image.height())))
        key = normalize_key(self.selected_key.get())
        self.mappings[key] = {"x": source_x, "y": source_y}
        self._save()
        self._draw()
        self.status.set("Клавиша " + self._label(key) + " назначена · нажмите её, чтобы проверить")

    def remove_selected(self):
        key = normalize_key(self.selected_key.get())
        if self.mappings.pop(key, None) is not None:
            self._save()
            self._draw()
            self.status.set("Назначение " + self._label(key) + " удалено")

    def remove_nearest(self, event):
        if self.image is None or not self.mappings:
            return
        nearest, distance = None, 26 ** 2
        for key, point in self.mappings.items():
            x = 4 + point["x"] / float(self.display_scale)
            y = 4 + point["y"] / float(self.display_scale)
            d = (event.x - x) ** 2 + (event.y - y) ** 2
            if d < distance:
                nearest, distance = key, d
        if nearest is not None:
            del self.mappings[nearest]
            self._save()
            self._draw()

    def key_down(self, event):
        if event.keysym in ("Escape", "Tab"):
            return
        key = normalize_key(event.keysym)
        if key in self.pressed:
            return
        self.pressed.add(key)
        point = self.mappings.get(key)
        if point and self.serial:
            self.tap_queue.put((self.serial, point["x"], point["y"]))

    def key_up(self, event):
        self.pressed.discard(normalize_key(event.keysym))

    def _tap_loop(self):
        while True:
            item = self.tap_queue.get()
            if item is None:
                self.tap_queue.task_done()
                break
            serial, x, y = item
            try:
                subprocess.call([self.adb, "-s", serial, "shell", "input", "tap", str(x), str(y)],
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                               creationflags=subprocess_no_console())
            except Exception:
                pass
            self.tap_queue.task_done()

    def _save(self):
        try:
            save_mappings(self.config_file, self.mappings)
        except Exception as error:
            messagebox.showerror(APP_NAME, "Не удалось сохранить раскладку:\n" + str(error))

    def close(self):
        self.stop_mirror()
        if self.keyboard_hook and hasattr(self, "_hook_user32"):
            try:
                self._hook_user32.UnhookWindowsHookEx(self.keyboard_hook)
            except Exception:
                pass
            self.keyboard_hook = None
        self.tap_queue.put(None)
        self.root.destroy()


def main():
    global tk, ttk, messagebox
    import tkinter as tk
    from tkinter import ttk, messagebox
    root = tk.Tk()
    PhoneBridgeApp(root)
    root.mainloop()


if __name__ == "__main__":
    main()
