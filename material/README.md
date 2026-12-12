# Wet cobalt and brass

This six-second study isolates the surface treatment of *ASTRA...ASTARTES*
on a floodgate. Watch the scratches on the turning blades, then compare
the face of the gate before and after the shadow crosses it. Both the
rain and the reflected sky move independently of the metal.

## Render two stills

Open an x64 Native Tools command prompt for Visual Studio 2022 in this
directory. Use Python 3.13 and a driver with desktop OpenGL 4.3 support.
A virtual environment is recommended.

```bat
python -m pip install -r requirements.txt
mkdir build
cl /nologo /std:c++20 /EHsc /O2 /fp:fast /LD /Fo:build\gate.obj example.cpp /link /OUT:build\gate.dll /IMPLIB:build\gate.lib
python render.py 106 build/gate.png
python render.py 137 build/night.png
python -B test_render.py -v
```

The renderer accepts frames 0 through 143 at 24 fps. Each still combines
three exposures at 1280 × 720 by default. To change the size, append
`--width 1920`. Use a multiple of 16 from 320 to 3840. The output folder
must already exist. Run the tests from this directory. They check colour
separation, the passing shadow, deterministic output and motion.

The tested build runs on Windows x64. On a Linux desktop with a suitable
OpenGL context, the equivalent C++ build command is
`g++ -std=c++20 -O3 -shared -fPIC example.cpp -o build/gate.so`.
The Linux build is untested.

## Put another object under the same light

Replace the body of `gate` in [example.cpp](example.cpp). For example,
make a cobalt panel with a raised brass strip.

```cpp
void gate(F pivot, double time) {
    auto panel = pivot.ry(.28 * sin(time));
    plate(panel, {.86, .64, .10}, blue, .045);
    plate(panel.at({0, .45, .11}), {.83, .06, .02}, brass, .009);
}
```

Recompile the library and render the same two frames. Keep the original
gate for the regression tests. Distances are in metres, Y points up and
the camera faces the panel from positive Z. The panel rotates around
its centre. Each vertex stores 13 floats in order, with three each for
position, normal, colour and local coordinates, then a material selector.
Keep the local coordinates fixed when you transform a part.

## Follow one scratch through the renderer

1. [wear.hpp](src/wear.hpp) generates a 2048 × 2048 RGBA atlas. Red
   records the cuts, green captures their lips, blue groups the chips
   and alpha supplies water beads.
2. [world.frag](src/world.frag) samples the atlas at two scales. The
   masks alter the finish and the surface relief. The cloud shadow
   changes the brightness of the exposed metal and the wet paint
   together. See [light.glsl](src/light.glsl) for the light field.
3. [render.py](render.py) renders a shadow map, a half-resolution
   reflection, the direct view and the rain. [print.frag](src/print.frag)
   combines the image with depth and haze. [grade.frag](src/grade.frag)
   applies the final grade after all three exposures.

The 13 files under [src](src) are the film's original C++ headers and
shader sources. The gate, camera and Python driver form a standalone
example. The film, character model and soundtrack are unnecessary here.
