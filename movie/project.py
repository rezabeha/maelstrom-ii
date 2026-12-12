"""Draw the frames from pictures.cjs in an offscreen OpenGL ES 3 context.

Run via render.sh. The stream sent to FFmpeg is bottom-up RGBA, 2560 by 720.
The two eyes share instance data. Each eye uses its own off-axis projection.
"""
import ctypes as C
import json
import os
from pathlib import Path
import struct
import sys
from PIL import Image

os.environ["EGL_PLATFORM"] = "surfaceless"
meta = json.loads(Path("scene.json").read_text())
W, H, bar, tw, th = (meta[k] for k in ("W", "H", "bar", "sw", "sh"))
samples = int(os.getenv("MSAA", "4"))
I, P, S, F = C.c_int, C.c_void_p, C.c_char_p, C.c_float
egl = C.CDLL("libEGL.so.1")
gles = C.CDLL("libGLESv2.so.2")


def proc(lib, name, result, *args):
    fn = getattr(lib, name)
    fn.argtypes = args
    fn.restype = result
    return fn


def ints(*values):
    return (I * len(values))(*values)


def floats(values):
    return (F * len(values))(*values)


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


# Select a pbuffer-capable ES3 config. Draw into explicit framebuffers to
# keep the antialiasing sample count independent of the default surface.
display = proc(egl, "eglGetDisplay", P, P)(None)
require(proc(egl, "eglInitialize", I, P, P, P)(display, None, None), "EGL initialization failed")
config, count = P(), I()
attributes = ints(0x3033, 1, 0x3040, 0x40, 0x3024, 8, 0x3023, 8, 0x3022, 8,
                  0x3021, 8, 0x3025, 24, 0x3031, 0, 0x3038)
choose = proc(egl, "eglChooseConfig", I, P, P, P, I, P)
require(choose(display, attributes, C.byref(config), 1, C.byref(count)) and count.value,
        "No matching EGL configuration")
surface = proc(egl, "eglCreatePbufferSurface", P, P, P, P)(
    display, config, ints(0x3057, 2 * W, 0x3056, H, 0x3038))
context = proc(egl, "eglCreateContext", P, P, P, P, P)(
    display, config, None, ints(0x3098, 3, 0x3038))
require(proc(egl, "eglMakeCurrent", I, P, P, P, P)(display, surface, surface, context),
        "Failed to activate OpenGL ES 3")


def bind(name, signature="", result=None):
    types = {"i": I, "p": P, "s": S, "f": F}
    globals()[name] = proc(gles, "gl" + name, result, *(types[c] for c in signature))


# The input to BufferData uses GLsizeiptr, which is pointer-sized.
for decl in (
    "CreateShader i i", "ShaderSource iipp", "CompileShader i", "GetShaderiv iip",
    "GetShaderInfoLog iipp", "LinkProgram i", "AttachShader ii", "GetProgramiv iip",
    "GetProgramInfoLog iipp", "UseProgram i", "GetUniformLocation is i",
    "Uniform1i ii", "Uniform1f if", "UniformMatrix4fv iiip", "GenVertexArrays ip",
    "BindVertexArray i", "GenBuffers ip", "BindBuffer ii", "VertexAttribPointer iiiiip",
    "VertexAttribDivisor ii", "EnableVertexAttribArray i", "GenTextures ip",
    "BindTexture ii", "ActiveTexture i", "TexParameteri iii", "TexImage2D iiiiiiiip",
    "TexSubImage2D iiiiiiiip", "GenerateMipmap i", "DrawArraysInstanced iiii", "Enable i",
    "Disable i", "BlendFunc ii", "Viewport iiii", "Clear i", "ReadPixels iiiiiip",
    "GenFramebuffers ip", "BindFramebuffer ii", "GenRenderbuffers ip", "BindRenderbuffer ii",
    "RenderbufferStorageMultisample iiiii", "FramebufferRenderbuffer iiii",
    "CheckFramebufferStatus i i", "BlitFramebuffer iiiiiiiiii",
):
    name, sig, *res = decl.split()
    bind(name, sig, I if res else None)
bind("CreateProgram", "", I)
bind("GetError", "", I)
BufferData = proc(gles, "glBufferData", None, I, C.c_ssize_t, P, I)


def check():
    error = GetError()
    if error:
        raise RuntimeError(f"GL error {error:#x}")


def create(generator):
    obj = I()
    generator(1, C.byref(obj))
    return obj.value


def framebuffer(n):
    fb = create(GenFramebuffers)
    BindFramebuffer(36160, fb)
    for attachment, fmt in ((36064, 32856), (36096, 33190)):
        rb = create(GenRenderbuffers)
        BindRenderbuffer(36161, rb)
        RenderbufferStorageMultisample(36161, n, fmt, W * 2, H)
        FramebufferRenderbuffer(36160, attachment, 36161, rb)
    require(CheckFramebufferStatus(36160) == 36053, "Incomplete framebuffer. Try MSAA=0.")
    return fb


def validate(obj, mode, getter, logger, name):
    ok = I()
    getter(obj, mode, C.byref(ok))
    if not ok.value:
        log = C.create_string_buffer(4096)
        logger(obj, 4096, None, log)
        raise RuntimeError(name + " " + log.value.decode())


def shader(name, kind):
    obj = CreateShader(kind)
    code = S(Path(name + ".glsl").read_bytes())
    ShaderSource(obj, 1, C.byref(code), None)
    CompileShader(obj)
    validate(obj, 0x8B81, GetShaderiv, GetShaderInfoLog, name)
    return obj


resolved = framebuffer(0)
target = framebuffer(samples)
vertex = shader("vs", 0x8B31)
programs = {}
for name in meta["names"]:
    program = CreateProgram()
    AttachShader(program, vertex)
    AttachShader(program, shader(name, 0x8B30))
    LinkProgram(program)
    validate(program, 0x8B82, GetProgramiv, GetProgramInfoLog, name)
    UseProgram(program)
    uniforms = ("camera", "layer", "filter3D", "tex", "lightMap", "ramp", "exposure")
    u = {k: GetUniformLocation(program, k.encode()) for k in uniforms}
    for unit, key in enumerate(("tex", "lightMap", "ramp")):
        Uniform1i(u[key], unit)
    Uniform1f(u["filter3D"], 0.0)
    programs[name] = program, u

buf = create(GenBuffers)
ARRAY = 0x8892


def model(points):
    vao = create(GenVertexArrays)
    BindVertexArray(vao)
    BindBuffer(ARRAY, create(GenBuffers))
    BufferData(ARRAY, len(points) * 4, floats(points), 0x88E4)
    for i in range(3):
        EnableVertexAttribArray(i)
        VertexAttribPointer(i, 2 if i == 2 else 3, 0x1406, 0, 32, 12 * i)
    BindBuffer(ARRAY, buf)
    for i in range(4):
        EnableVertexAttribArray(3 + i)
        VertexAttribPointer(3 + i, 4, 0x1406, 0, 64, 16 * i)
        VertexAttribDivisor(3 + i, 1)
    return vao


def texture(name, channel=0):
    tex = create(GenTextures)
    ActiveTexture(33984 + channel)
    BindTexture(3553, tex)
    for a, b in [(10241, 9987 if name else 9728), (10240, 9729 if name else 9728),
                 (10242, 33071), (10243, 33071)]:
        TexParameteri(3553, a, b)
    if name:
        image = Image.open(name + ".png").convert("RGBA")
        TexImage2D(3553, 0, 6408, *image.size, 0, 6408, 5121, image.tobytes())
        GenerateMipmap(3553)
    else:
        TexImage2D(3553, 0, 6408, tw, th, 0, 6408, 5121, None)
    return tex


quad, cube = model(meta["quad"]), model(meta["cube"])
skies = [texture(f"sky{i}") for i in range(3)]
pages = [texture(f"map{i}", i) for i in range(3)]
crawl = texture(None)
planes = list(map(floats, meta["planes"]))
cameras = list(map(floats, meta["camera"]))
ticker = floats(meta["crawl"])
pixels = C.create_string_buffer(W * 2 * H * 4)
check()


def draw(name, data, n, camera, exposure, depth=False, cull=False, layers=(0,)):
    if n < 1:
        return
    pr, uniforms = programs[name]
    UseProgram(pr)
    UniformMatrix4fv(uniforms["camera"], 1, 0, camera)
    Uniform1f(uniforms["exposure"], exposure)
    BindVertexArray(cube if name == "cube" else quad)
    BindBuffer(ARRAY, buf)
    BufferData(ARRAY, n * 64, data, 0x88E0)
    (Enable if cull else Disable)(2884)
    (Enable if depth else Disable)(2929)
    if name in ("image", "cube", "crawl"):
        Disable(3042)
    else:
        Enable(3042)
        BlendFunc(1, 1) if name == "flare" else BlendFunc(770, 771)
    for layer in layers:
        Uniform1f(uniforms["layer"], layer)
        DrawArraysInstanced(4, 0, 36 if name == "cube" else 6, n)


def frame(stream):
    def read_exact(size):
        data = stream.read(size)
        require(len(data) == size, "Truncated scene data")
        return data

    scene, n, sky, glints, exposure = struct.unpack("<5f", read_exact(20))
    scene, n, sky, glints = map(int, (scene, n, sky, glints))
    objects = read_exact(64 * n)
    sparks = read_exact(64 * sky)
    near = read_exact(64 * (glints - sky))
    text = read_exact(tw * th * 4)
    ActiveTexture(33984)
    BindTexture(3553, crawl)
    TexSubImage2D(3553, 0, 0, 0, tw, th, 6408, 5121, text)
    BindFramebuffer(36160, target)
    Clear(16384 | 256)
    for eye, camera in enumerate(cameras):
        Viewport(eye * W, bar, W, H - bar)
        BindTexture(3553, skies[scene])
        draw("image", planes[scene], 1, camera, exposure)
        draw("flare", sparks, sky, camera, exposure)
        if scene == 0:
            draw("cube", objects, n, camera, exposure, True, True)
        elif scene == 2:
            draw("ball", objects, n, camera, exposure)
        else:
            BindTexture(3553, pages[0])
            draw("chrome", objects, n, camera, exposure, True, False, (-1, -0.5, 0))
        draw("flare", near, glints - sky, camera, exposure, scene != 2)
        Viewport(eye * W, 0, W, bar)
        BindTexture(3553, crawl)
        draw("crawl", ticker, 1, camera, 1)
    if samples:
        BindFramebuffer(36009, resolved)
        BlitFramebuffer(0, 0, W * 2, H, 0, 0, W * 2, H, 16384, 9728)
        BindFramebuffer(36160, resolved)
    ReadPixels(0, 0, W * 2, H, 6408, 5121, pixels)
    check()
    sys.stdout.buffer.write(pixels)


with open("takes.bin", "rb") as stream:
    for _ in range(meta["frames"] * 3):
        frame(stream)
