# Warhammer Storm 2.0

[Demoscene](https://github.com/labaznov?tab=repositories&q=topic%3Ademoscene) · [Motion](https://github.com/labaznov/warhammer-storm-motion) · [Materials](https://github.com/labaznov/warhammer-storm-materials) · [Contacts](https://github.com/labaznov/warhammer-storm-contacts) · [Characters](https://github.com/labaznov/warhammer-storm-characters) · [Environment](https://github.com/labaznov/warhammer-storm-environment)

## Version 2.0

Start with the [Storm 2.0 preview](storm2/README.md). Render a moving brass dial against a wet skyline using just this checkout. Add the Characters and Environment repositories to frame a squad crossing the causeway below a burning cathedral.

| Package | What to use |
| --- | --- |
| [Motion](https://github.com/labaznov/warhammer-storm-motion) | Fitted arm swing, wider stance and timed foot contact |
| [Materials](https://github.com/labaznov/warhammer-storm-materials) | Physical presets, skin scattering and woven fabric |
| [Contacts](https://github.com/labaznov/warhammer-storm-contacts) | Equipment mounts, cape pressure and contact recovery |
| [Characters](https://github.com/labaznov/warhammer-storm-characters) | Full-body geometry, equipment, moving cape and banner |
| [Environment](https://github.com/labaznov/warhammer-storm-environment) | Cathedral, clock, fractured stone and moving light |

The 2.0 renderer uses an independent camera and needs no movie assets. The two original examples remain available below. See [LICENSE](LICENSE) for the MIT licence covering original code.

## Original examples

A travelling light skims the armoured rim of a tide gate. In the rain,
the edges of the brass catch the light first. As the cloud passes, the
scratches in the cobalt paint fall into shadow with the rest of the plate.

## Choose a renderer

- **[Film materials on the GPU](material/README.md)** uses the C++ geometry
  helpers, wear generator and GLSL passes from *ASTRA...ASTARTES*.
  The [Python renderer](material/render.py) draws a rotating industrial
  gate. Replace one C++ function to see the finish on your own model.
- **[Single-file CPU study](main.cpp)** approximates the look in a separate
  implementation. It runs with a C++20 compiler and no graphics libraries.
  Use the steps below to try it.

Both examples cover six seconds at 24 fps. They use different geometry
and lighting cues, so the frame numbers below apply to the CPU study.

See the [complete film and its source](https://github.com/labaznov/astra-astartes) for the same GPU materials in motion.

## Render a CPU frame

The CPU renderer writes one binary PPM at 1024 × 576 per invocation.

From this directory on Linux or macOS, use a C++20 compiler.

```sh
c++ -O3 -std=c++20 main.cpp -o storm
./storm 46 cold.ppm
python3 -B test_main.py ./storm
```

In the Visual Studio 2022 x64 Native Tools command prompt on Windows,
use the following commands.

```bat
cl /std:c++20 /EHsc /O2 /W4 main.cpp /Fe:storm.exe
storm.exe 46 cold.ppm
python -B test_main.py ./storm.exe
```

The optional tests use the Python standard library. They check output
size, colour separation, the flash response, repeatability and bounds.
Use FFmpeg to convert a still if your viewer cannot open PPM.

```sh
ffmpeg -i cold.ppm cold.png
```

## Watch the sweep

For a silent 24 fps clip, run this in Bash with FFmpeg and libx264.
On Windows with Git Bash, the executable is `./storm.exe`.
Use an empty output folder. The raw sequence takes about 243 MiB.

```sh
mkdir -p frames
for n in {0..143}; do
    ./storm "$n" "frames/$n.ppm" || exit 1
done
ffmpeg -framerate 24 -start_number 0 -i frames/%d.ppm -c:v libx264 -crf 16 -pix_fmt yuv420p -movflags +faststart storm.mp4
```

## Transfer the look

1. **Give the light an edge to follow.** In `gate`, a rolled cross section
   forms the armour. Fourteen radial joints reveal a recessed seat. The
   continuous brass trim stands proud of the blue panels. Keep those
   layers at different depths when changing the shape.
2. **Attach scratches to the metal.** In `finish`, radius and angle are
   local material coordinates. One wear field uncovers dark primer
   before reaching reflective alloy. The same field cuts the relief.
   The engraving uses a finer angular repeat. Replace these coordinates
   with surface distance along and across a new object.
3. **Light the relief.** In `shade`, small offsets across the finish
   recover its slope. Divide the angular step by radius to sample equal
   physical distances. Project the slope into the tangent plane before
   bending the normal. Sample the gate again toward the light to dim
   sheltered grooves. This approximates occlusion at short range.
4. **Separate the weather.** In `picture`, a depth-dependent haze mixes
   the silhouette into the sky. Three moving rain layers cross the lens.
   The cold source travels sideways. The warm source falls off with
   distance and decays after frame 102.

For a first edit, change the blue tint in `finish` to green enamel.
Compare frames 46, 101 and 102. The scratches should remain fixed to
their plates while highlights travel across them. The dark primer should
still separate paint from exposed metal in the flash. The colour test
targets the original cobalt version.

The study adapts the object-space wear and stepped trim developed for
*Acid March*. Earlier technique studies included C++ 3D Styles #530,
#503 and #156. This example includes no footage, assets or characters
from the franchise and has no official affiliation.
