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
REFRESH_MS = 900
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


def find_adb():
    """Look for adb on PATH or in a platform-tools folder beside the app."""
    executable = "adb.exe" if sys.platform == "win32" else "adb"
    found = shutil.which(executable)
    if found:
        return found
    if getattr(sys, "frozen", False):
        root = os.path.dirname(sys.executable)
    else:
        root = os.path.dirname(os.path.abspath(__file__))
    candidates = [os.path.join(root, "platform-tools", executable),
                  os.path.join(root, executable)]
    for candidate in candidates:
        if os.path.isfile(candidate):
            return candidate
    return None


class PhoneBridgeApp(object):
    def __init__(self, root):
        self.root = root
        self.root.title("PhoneBridge — Android по USB")
        self.root.minsize(700, 600)
        self.adb = find_adb()
        self.config_file = config_path()
        self.mappings = load_mappings(self.config_file)
        self.devices = []
        self.serial = None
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
        ttk.Label(bottom, text="ЛКМ — поставить точку · ПКМ — убрать ближайшую · клавиша — тап").pack(side="right")

        if not self.adb:
            self.status.set("Не найден adb. Установите Android platform-tools и добавьте папку в PATH.")
        else:
            self.refresh_devices()
        self.root.after(300, self._refresh_screen)
        self.root.protocol("WM_DELETE_WINDOW", self.close)

    def _run_adb(self, args, timeout=8):
        if not self.adb:
            raise RuntimeError("ADB не найден")
        command = [self.adb]
        if self.serial:
            command.extend(["-s", self.serial])
        command.extend(args)
        return subprocess.check_output(command, stderr=subprocess.STDOUT, timeout=timeout)

    def refresh_devices(self):
        if not self.adb:
            self.status.set("ADB не найден. Положите adb.exe в platform-tools рядом с программой или добавьте в PATH.")
            return
        try:
            output = subprocess.check_output([self.adb, "devices"], stderr=subprocess.STDOUT,
                                             timeout=8).decode("utf-8", "replace")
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
                self.status.set("Телефон не найден. Подключите USB-кабель с передачей данных и включите USB debugging.")
        except Exception as error:
            self.status.set("Ошибка ADB: " + str(error))

    def _device_selected(self, _event=None):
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
        self.root.after(REFRESH_MS, self._refresh_screen)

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
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            except Exception:
                pass
            self.tap_queue.task_done()

    def _save(self):
        try:
            save_mappings(self.config_file, self.mappings)
        except Exception as error:
            messagebox.showerror(APP_NAME, "Не удалось сохранить раскладку:\n" + str(error))

    def close(self):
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
