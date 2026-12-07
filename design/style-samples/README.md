# Style samples

`pixel-vs-voxel.html` renders the mug, coffee and banana three ways: the
original flat low-poly look, (A) low poly with pixel textures drawn at low
resolution, and (B) voxels. `pixel-vs-voxel.png` is a capture of it.

Decision (2026-12-07): Javier chose A for the room. B is kept here as a
reference for later, for example for individual objects.

To view it, put `three.module.js` and `three.core.js` (from
`node_modules/three/build/`) and `OrbitControls.js` (from
`node_modules/three/examples/jsm/controls/`) in a `lib/` folder next to the
HTML file, then serve the folder (`python3 -m http.server`).
