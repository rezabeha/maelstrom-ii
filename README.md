# Maelstrom II · In Stereo

[Play the public demo](https://maelstrom-depth.rezabeha.chatgpt.site) · [Download the offline edition](https://maelstrom-depth.rezabeha.chatgpt.site/Maelstrom-II.zip)

The demo runs in a browser. Its main language is **JavaScript**. The graphics shaders use **GLSL ES 3.00** through WebGL 2. HTML and CSS define the player. The music, font and movie tools are optional.

## Run the editable version

Clone this repository or extract the source archive. Open a terminal in the directory containing this README. The files in `dist` are the editable, unminified browser source. The first command below builds the ZIP for the player’s offline download link. You can skip it for playback. The second command serves the editable version.

On Windows with the Python launcher, run

```powershell
py -3 source/pack.py
py -3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

On macOS or Linux, run

```sh
python3 source/pack.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local player](http://127.0.0.1:8000/). Edit the source, save and refresh. Press Ctrl+C in the terminal to stop the server.

For playback without a server, download the offline edition above or build it locally. Extract `dist/Maelstrom-II.zip` and open its self-contained `Maelstrom-II.html`. That copy reflects the last packaging run. To try immersive VR on a headset, open the public HTTPS link in a WebXR browser and use **Enter VR**.

## Where to edit

| File | What to look for |
| --- | --- |
| `dist/vectors.js` | The 3D stage. Start with `cells` and `matrix()` for the spinning lattice, `sinus()` for the letter paths, and `morph()` and `bloom()` for the vector balls. |
| `dist/gl.js` | WebGL 2 rendering, instanced geometry, GLSL vertex and fragment shaders, highlights and reflections. |
| `dist/software.js` | Canvas 2D renderer for browsers without WebGL 2. |
| `dist/demo.js` | Clock, Web Audio playback, input, scene selection, stereo views and WebXR. |
| `dist/sprites.js` | Nine individual letter shapes, chrome palette, shading and sparkle positions. |
| `dist/charset.js` | Scroll text in `passages`, glyph outlines, 4×4 character tiles and cycling palettes. |
| `dist/index.html`, `dist/style.css` | Player layout, controls, title and responsive design. |
| `dist/art/`, `dist/mark.svg`, `dist/lumen.woff` | Background art, icon and pixel typeface. |
| `dist/second-orbit.mp3` | The ready-to-play, 90-second stereo soundtrack. |
| `source/` | Python scripts to generate the font, produce the score and build the offline edition, plus the C++ synthesizer. |
| `movie/` | Optional Node.js, Python and Bash tools to export full side-by-side video. |

### Follow one frame

In `dist/demo.js`, `timeline()` selects a 30-second section. `Stage.arrange()` in `dist/vectors.js` writes a center and three local axes for each object. In Cube Matrix, the index breaks down into column, row and layer. The parent rotation moves the 1,000 centers together. A second rotation gives each cube its individual spin.

Both eyes use the same frame data. `Stage.camera()` offsets the projection horizontally according to depth. Objects at Z = 0 stay aligned. `Stage.baseline()` controls the separation for screen viewing. A headset supplies its own eye matrices through WebXR.

### Controls

Press **1** for Cube Matrix, **2** for Sprite Sinus or **3** for Vector Bloom. **Space** pauses or resumes. **D** opens the stereo menu. **F** switches fullscreen and **M** toggles sound. The left and right arrow keys change scenes.

Select **Side by side** for left-eye-first stereo, **Cross-eyed** for reversed views or **Anaglyph** for red-left and cyan-right glasses. Adjust **Depth** to taste.

## Rebuild the offline player

From the project root, run `python3 source/pack.py` or `py -3 source/pack.py` on Windows. The script uses the Python standard library to create or replace `dist/Maelstrom-II.zip`. Run it after changing the code, music, font or artwork.

## Optional production tools

The following commands assume a Linux environment such as Ubuntu or WSL with Python 3, g++ and FFmpeg. Only the movie exporter needs Node.js, npm, Pillow and the Mesa EGL and OpenGL ES 3 libraries. Use a Python virtual environment for the Python packages.

### Music and font

```sh
python3 -m pip install numpy scipy fonttools
python3 source/score.py
python3 source/lettering.py
```

The score is **Second Orbit**, 48 bars at 128 BPM in F-sharp minor. Edit the chord sequence, patterns and melody in `source/score.py`. Edit oscillator waveforms, envelopes and filters in `source/osc.cpp`. `score.py` compiles the library automatically. It uses separate private temporary directories for the library and WAV master and removes each after use. If your temporary filesystem disallows loading shared libraries, set `TMPDIR` to a private directory on a filesystem that allows it. The score script replaces `dist/second-orbit.mp3`, and the font script replaces `dist/lumen.woff`.

### Stereo movie

The exporter uses the same scene code and shaders as the browser. Its default audio input is the packaged MP3. To use a freshly generated WAV master, set `MAELSTROM_AUDIO` to its absolute path.

```sh
python3 -m pip install pillow
cd movie
npm install
bash render.sh --sample
bash render.sh
```

The sample is a silent three-second test with one second from each scene. The full movie is a 90-second, 2560×720 H.264 MP4 at 60 fps with stereo AAC, chapter markers and the left eye first. Each eye gets 1280×720 pixels. Allow about 1 GB for temporary scene data plus space for the output. The script leaves existing videos intact. Rename an earlier output before rendering again. If the graphics driver lacks multisampling, try `MSAA=0 bash render.sh`.

## License

The [MIT License](LICENSE) covers the software and its documentation. Keep the copyright and permission notices with copies or substantial portions of the software.

The soundtrack, musical score (including `source/score.py`), artwork and fonts are excluded, even when embedded in code or packaged in the offline player. You need separate permission to reuse those materials unless another right applies.

## Release details

The browser source and assets in `dist` are based on Maelstrom II revision `a4f29e9cae6747b37f80f009b78ffd8e59f48ea8`. The movie exporter has been adapted for this source distribution with relative paths and a sample mode. The generated offline ZIP, temporary frames, hosting configuration and rendered movie are excluded from Git.
