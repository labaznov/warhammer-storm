"""Storm 2 §5. Exercise both native hosts using rendered RGB pixels."""
from pathlib import Path
import ctypes as ct
import subprocess
import sys
import tempfile
import unittest

import numpy as np
from PIL import Image


def picture(host, seconds):
    with tempfile.TemporaryDirectory() as folder:
        destination = Path(folder)/"result.png"
        subprocess.run([sys.executable,"-B","render.py",str(seconds),str(destination),
                        "--width","640","--host",host],check=True,timeout=60)
        with Image.open(destination) as image:
            return np.array(image,dtype=float)


# The colour grade, depth and elapsed time must survive the native interface.
class Render(unittest.TestCase):
    def test_armour_fits_the_example_cameras(self):
        """§7. Project opaque armour only, allowing loose flags past the top."""
        from render import library
        host=library("kits")
        for t,reverse in [(4.125,0),(13.79,1)]:
            data=(ct.c_float*48)()
            host.stage(t,data,reverse)
            pointer=ct.cast(host.vertices(),ct.POINTER(ct.c_float))
            raw=np.ctypeslib.as_array(pointer,shape=(int(data[42]),13))
            actors=(raw[:,12]>=8)&(raw[:,12]%8<1.)
            points=raw[actors,:3]-np.array(data[:3])
            depth=(points@data[9:12])*data[18]
            bounds=np.array([max(abs(points@data[3:6])*.5625/depth),
                             max(abs(points@data[6:9])/depth)])
            self.assertTrue(min(depth)>0 and max(bounds)<.975,(t,bounds))

    def test_base_shows_weathered_metal_under_light(self):
        """§5. The standalone host has real contrast."""
        rgb=picture("sample",7.61)
        self.assertTrue(rgb.shape==(360,640,3) and np.ptp(np.percentile(rgb,[3,98]))>48)

    def test_light_and_motion_change_the_preview(self):
        """§5. Ensure the renderer evaluates the supplied time."""
        self.assertGreater(abs(picture("sample",7.19)-picture("sample",13.89)).mean(),5.)

    def test_the_optional_scene_shows_the_flame(self):
        """§5. Directly exercise the lantern, pavement and visor lighting."""
        red,green,blue=picture("kits",4.125).transpose(2,0,1)
        self.assertGreater(((red>180)&(red>1.45*blue)&(green>65)).sum(),64)

    def test_the_optional_scene_frames_the_cathedral(self):
        """§5. The upper half includes the hot clockwork core."""
        red,green,blue=picture("reverse",13.79)[:189].transpose(2,0,1)
        self.assertGreater(((red>200)&(red>1.16*blue)&(green>99)).sum(),60)


if __name__=="__main__":
    unittest.main()
