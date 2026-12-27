# BevelSheet Lite v1.0.2 (Free Browser 2D Sprite Normal Map Generator)

*Formerly SpriteForge.*

Bake pixel-exact 2D normal maps from transparent PNG sprites right in your browser with a live draggable 2D point-light preview. Zero dependencies, zero uploads, zero watermarks, MIT licensed.

![BevelSheet 2D Point-Light Normal Map Demo](./docs/light-demo.gif)

*Animation from the full BevelSheet Kit. Lite has the same draggable light for single sprites.*

## Live Browser Demo
Open directly in your browser (tested in Google Chrome and Microsoft Edge on Windows):
- **GitHub Pages:** https://buiphucminhtam.github.io/bevelsheet-lite/
- **itch.io:** https://megado.itch.io/bevelsheet-lite

Or clone this repository (`https://github.com/buiphucminhtam/bevelsheet-lite`) and double-click `index.html` to run offline via `file://`.

## What BevelSheet Lite Does (Free)
- Generates 2D tangent-space normal maps using a 2-pass Chamfer distance bevel + Rec.709 luminance blend + 3x3 Sobel gradients.
- Supports **OpenGL (+Y Up)** for Godot / Unity / Three.js / WebGL and **DirectX (-Y)** for Unreal.
- Real-time interactive 2D point-light preview (click and drag on the canvas).
- Pixel-exact PNG export with no watermarks and MIT open-source license.
- Built-in unit tests (`node --test tests/lite.test.mjs`, verified 3/3 pass on Node v24.11.1).

## Need Multi-Frame Sprite Sheets, Aligned PBR Atlases, or a Batch CLI?
If your workflow needs more than single-sprite normal maps, the full offline **BevelSheet Kit** adds:
- Per-frame cell-isolated Normal, Height, and Specular baking on multi-frame sprite sheets
- Synchronized Diffuse + Normal + Specular texture atlas packing with matching UVs and border extrusion
- Godot 4 `.tres`, Phaser / PixiJS JSON, Unity JSON, and CSS sprite exports *(Phaser 3.90 and 4.2.1 tested live; Godot and Unity import not yet tested)*
- Sprite sheet slicer, empty-frame & edge-bleed inspector, and zero-dependency Node.js CLI

- **Payhip (instant download):** https://payhip.com/b/1l78o ($4.99)

## AI Disclosure
Source code, tests, and documentation were developed with AI coding assistance and verified locally via automated tests and browser checks before publishing.
