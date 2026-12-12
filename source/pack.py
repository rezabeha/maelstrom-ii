"""Generate a single, self-contained HTML edition for disk or local playback."""
import json,base64,re,zipfile
from pathlib import Path
d=Path('dist')
def url(file,kind):
    return 'data:'+kind+';base64,'+base64.b64encode((d/file).read_bytes()).decode('ascii')
html=(d/'index.html').read_text()
html=re.sub('<link rel="preload".*?>\n','',html)
html=html.replace('href="mark.svg"', 'href="'+url('mark.svg','image/svg+xml')+'"')
html=re.sub('<a class="download".*?</a>', '',html)
style=(d/'style.css').read_text().replace('url(lumen.woff)','url('+url('lumen.woff','font/woff')+')')
style=style.replace('url(art/vesper.png)','none').replace('url(art/vesper-tall.png)','none')
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+style+'</style>')
bitmaps={f.stem:url(f.relative_to(d),'image/png') for f in sorted((d/'art').glob('*.png'))}
assert len(bitmaps)==4
for script in ['sprites','charset','vectors','gl','software','demo']:
    js=(d/(script+'.js')).read_text()
    if script=='demo':
        js=js.replace("const audioFile='second-orbit.mp3';", "const audioFile='"+url('second-orbit.mp3','audio/mpeg')+"';")
        js=js.replace("img.src='art/'+name+'.png';",'img.src=BITMAPS[name];')
        js=js.replace('function art(name){','const BITMAPS='+json.dumps(bitmaps)+';\nfunction art(name){')
        a,b=js.index('const compressed='),js.index('function makeAudio')
        js=js[:a]+"const compressed=Promise.resolve(Uint8Array.from(atob(audioFile.split(',')[1]),c=>c.charCodeAt(0)).buffer);\n"+js[b:]
    html=html.replace('<script src="'+script+'.js"></script>', '<script>\n'+js+'\n</script>')
assert 'src="' not in html and 'url(art' not in html and 'fetch(' not in html and 'src=BITMAPS' in html
with zipfile.ZipFile(d/'Maelstrom-II.zip','w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as out:
    out.write('LICENSE', 'LICENSE')
    out.writestr('Maelstrom-II.html',html)
    out.writestr('Readme.txt',"""M A E L S T R O M   I I     /     I N   S T E R E O

See LICENSE for software terms and asset exclusions.

Extract Maelstrom-II.html and open it in a modern browser. All scenes,
graphics, fonts, music and renderer source are inside that one file.

Select the glasses icon on the control bar or press D. Choosing any 3D mode
on the title screen starts the show. You can also switch during playback.
Depth adjusts the separation between the two virtual cameras.

Side by side     Parallel stereo, left eye on the left.
Cross-eyed       Reversed stereo, right eye on the left.
Anaglyph         Red lens over your left eye and cyan over your right.
Standard         A single full-color view.

For a headset, launch the hosted version in a WebXR browser and choose
Enter VR. The headset supplies its own eye spacing and projection matrices.
Use the right or left trigger to change scenes and the grip to pause or
resume. Use the headset menu to exit the immersive session.

The 90-second show loops with a second set of scroll texts.
Select any scene by name or number. Swipe sideways to change scenes.

   1   Cube Matrix      0:00    Ten layers of 100 individually spinning cubes
   2   Sprite Sinus     0:30    Nine chrome letters in three dimensions
   3   Vector Bloom     1:00    234 vector balls weaving five shapes

Space pauses or plays. Left and right change scenes. M mutes the sound.
F toggles fullscreen. Tap the picture in fullscreen for the controls.

Music
Second Orbit / 128 BPM / F sharp minor / 48 bars

The optional Synth folder contains the score and instrument code.
To render the music on Linux, open the Synth folder in a terminal.
With g++, FFmpeg, Python 3, NumPy and SciPy installed, run

    mkdir -p dist
    python3 source/score.py

The script builds its library and WAV master in private temporary
directories and removes them after use. It saves dist/second-orbit.mp3.
""")
    for file in ('score.py','osc.cpp'):
        out.write(Path('source')/file,'Synth/source/'+file)
with zipfile.ZipFile(d/'Maelstrom-II.zip') as z:
    assert z.testzip() is None
    print(z.namelist(),len(html), (d/'Maelstrom-II.zip').stat().st_size)
