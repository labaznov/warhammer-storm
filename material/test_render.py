"""Visual tests for the two lighting states of the independent material sample."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import sys
import unittest

import numpy as np
from PIL import Image


def picture(frame):
    with TemporaryDirectory() as folder:
        output = Path(folder) / "plate.png"
        subprocess.run([sys.executable, "render.py", str(frame), str(output), "--width", "640"],
                       check=True, timeout=60, capture_output=True)
        with Image.open(output) as image:
            return np.array(image, dtype=float)


# §4. Exercise the GPU, shader compilation, material coordinates and grade together.
class Material(unittest.TestCase):
    def test_gate_separates_paint_from_brass(self):
        red, green, blue = picture(106)[65:295, 154:486].transpose(2, 0, 1)
        self.assertTrue(np.sum((blue > red*1.41) & (blue > 50)) > 900 and
                        np.sum((red > blue*1.35) & (red > 72)) > 300)

    def test_the_front_cools_the_plates(self):
        self.assertGreater(picture(82)[70:274, 184:456].mean(),
                           picture(138)[70:274, 184:456].mean() * 1.12)

    def test_engraving_stays_fixed_between_runs(self):
        np.testing.assert_array_equal(picture(127), picture(127))

    def test_separate_frames_show_motion(self):
        self.assertGreater(np.abs(picture(95) - picture(112)).mean(), 4)


if __name__ == "__main__":
    unittest.main()
