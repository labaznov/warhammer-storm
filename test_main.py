"""Functional checks for the six-second storm study. Pass the built binary."""
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


def frame(number):
    with tempfile.TemporaryDirectory() as folder:
        image = Path(folder, "output.ppm")
        subprocess.run([binary, str(number), image], check=True, timeout=60)
        return image.read_bytes().split(b"\n", 3)


class Study(unittest.TestCase):
    """Inspect the exported picture without a graphics library."""

    def test_preview_has_a_complete_rgb_frame(self):
        """§11. P6 at the catalogue dimensions."""
        magic, size, maximum, rgb = frame(17)
        self.assertEqual((magic, size, maximum, len(rgb)),
                         (b"P6", b"1024 576", b"255", 1024 * 576 * 3))

    def test_wet_cobalt_and_brass_read_in_the_cold_light(self):
        """§11. Both materials survive the dark grade."""
        pixels = frame(46)[3]
        colours = list(zip(pixels[::3], pixels[1::3], pixels[2::3]))
        blue = sum(b > 85 and b > 1.6 * r for r, g, b in colours)
        gold = sum(r > 75 and r > 1.25 * b and r > g for r, g, b in colours)
        self.assertGreater(min(blue / 12000, gold / 450), 1)

    def test_flash_lifts_red_in_the_middle_of_the_frame(self):
        """§11. Measure a physical response away from the border."""
        def red(n):
            image = frame(n)[3]
            return sum(sum(image[y * 3072 + 768:y * 3072 + 2304:3])
                       for y in range(144, 432)) / (512 * 288)
        self.assertGreater(red(102) - red(101), 10)

    def test_motion_is_repeatable(self):
        """§11. A chosen frame is independent of playback history."""
        self.assertEqual(frame(143) == frame(143), True)

    def test_invalid_frame_cannot_create_output(self):
        """§11. Reject the exclusive upper bound."""
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder, "bad.ppm")
            run = subprocess.run([binary, "144", path], capture_output=True, timeout=5)
            self.assertTrue(run.returncode and not path.exists())


if __name__ == "__main__":
    binary = Path(sys.argv.pop(1)).resolve()
    unittest.main()
