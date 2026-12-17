import json
import os
import tempfile
import unittest

import phonebridge


class KeyNormalizationTests(unittest.TestCase):
    def test_windows_keysyms_match_selector_labels(self):
        self.assertEqual(phonebridge.normalize_key("W"), "w")
        self.assertEqual(phonebridge.normalize_key("Enter"), "return")
        self.assertEqual(phonebridge.normalize_key("Shift"), "shift_l")
        self.assertEqual(phonebridge.normalize_key("Ctrl"), "control_l")
        self.assertEqual(phonebridge.normalize_key("Up"), "up")
        self.assertEqual(phonebridge.normalize_key("space"), "space")

    def test_empty_key_is_rejected(self):
        with self.assertRaises(ValueError):
            phonebridge.normalize_key("  ")


class MappingPersistenceTests(unittest.TestCase):
    def test_round_trip(self):
        with tempfile.TemporaryDirectory() as directory:
            path = os.path.join(directory, "controls.json")
            expected = {"w": {"x": 180, "y": 420}, "return": {"x": 30, "y": 50}}
            phonebridge.save_mappings(path, expected)
            self.assertEqual(phonebridge.load_mappings(path), expected)

    def test_invalid_or_unknown_format_returns_empty_mapping(self):
        with tempfile.TemporaryDirectory() as directory:
            path = os.path.join(directory, "controls.json")
            with open(path, "w") as stream:
                json.dump({"version": 99, "mappings": {"w": {"x": 1, "y": 2}}}, stream)
            self.assertEqual(phonebridge.load_mappings(path), {})
            with open(path, "w") as stream:
                stream.write("not json")
            self.assertEqual(phonebridge.load_mappings(path), {})


if __name__ == "__main__":
    unittest.main()
