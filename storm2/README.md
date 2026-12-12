# Storm 2.0 · Offscreen renderer

This is a small C++20 and Python host for the second-generation GLSL materials. It renders a PNG without footage or external textures. The sample host renders a mechanical dial. The optional combined host places five armoured figures on a wet street. Use its front camera for the banner and lamp or its reverse camera for the cathedral, cloak and ignition.

## Build the standalone host

Use Python 3.13, the Python packages in [requirements.txt](requirements.txt) and a desktop OpenGL 4.3 driver. Run in this directory. The host needs enough GPU memory for the scene, maps and mirror pass. The combined city alone occupies about 193 MiB of packed vertex data.

```bat
python -m pip install -r requirements.txt
mkdir build
cl /nologo /std:c++20 /EHsc /O2 /fp:fast /LD /Fo:build\sample.obj example.cpp /link /OUT:build\sample.dll /IMPLIB:build\sample.lib
python -B render.py 7.61 build/dial.png --width 1280
```

With a Linux OpenGL context replace the compiler command with `c++ -std=c++20 -O2 -fPIC -shared example.cpp -o build/sample.so`. The tested platform is Windows x64 with MSVC.

## Add the optional scene

Clone both 2.0 model checkouts into a common parent. The following commands place them alongside the theme checkout. Run from `warhammer-storm/storm2` in a Visual Studio Developer Command Prompt.

```bat
git clone --branch storm-2 https://github.com/labaznov/warhammer-storm-characters.git ../../warhammer-storm-characters
git clone --branch storm-2 https://github.com/labaznov/warhammer-storm-environment.git ../../warhammer-storm-environment
cl /nologo /std:c++20 /EHsc /O2 /fp:fast /LD /DSTORM_KITS /I../.. /Fo:build\kits.obj example.cpp /link /OUT:build\kits.dll /IMPLIB:build\kits.lib
python -B render.py 4.125 build/front.png --host kits
python -B render.py 13.79 build/rear.png --host reverse
python -B test_render.py -v
```

For Linux use `c++ -std=c++20 -O2 -fPIC -shared -DSTORM_KITS -I../.. example.cpp -o build/kits.so`. Adjust the include directory if your kits live elsewhere. Only the two kits are needed. Both bundle their header dependencies. Build both hosts before running the five tests.

## Adapt the scene

Edit [example.cpp](example.cpp). `terrain()` builds a static cache. `stage(seconds, state, reverse)` builds the new dynamic draw list. The accepted time range is 0–18 seconds. The renderer takes one time sample per picture. Use a width divisible by 32, at least 256. The output is 16:9. The demo has no audio or edit list.

- The packed vertex uses 13 floats for position, normal, linear colour, material coordinates and material ID. Use the same actor stamp on all triangles of an actor.
- The six vectors at offsets 0 through 15 in the 48-float state block are the eye, right, up, look, lamp and hip. Slots 18–21 are the vertical half-angle tangent, lighting mode, focus distance and flash level. Slot 42 gives the opaque vertex count. Remaining triangles receive additive blending.
- [render.py](render.py) expands the shared GLSL fragments before compilation. It draws the shadow map, mirror, lit geometry, ground, rain, atmospheric pass and final grade. The texture slots are noise 0, reflections 1, colour 2, depth 3, shadow 4, wear 5, volume noise 6 and HDR plate 7.
- [light.glsl](src/light.glsl) carries time-dependent charge and ignition curves. Match the clock pivot at (0, 15, 53) metres when adapting the environment. The flame positions and lighting curves are authored for this street. Fire and smoke are procedural. The solver uses approximate garment contacts.

The earlier [gate renderer](../material/README.md) remains available. The [MIT licence](../LICENSE) covers original code. This is an independent fan study.
