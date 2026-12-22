"""Bakes bay.png: R = height, G = light reaching each cell from l'Avançada, B = same from Formentor.

    pip install numpy pillow && python3 bake.py [tile folder]

Relief: AWS Terrain Tiles (terrarium), zoom 12, which use EU-DEM here.
Produced using Copernicus data and information funded by the European Union - EU-DEM layers.
"""
import json, math, os, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

Z, X0, X1, Y0, Y1, S = 12, 2081, 2085, 1550, 1554, 256
TILES = sys.argv[1] if len(sys.argv) > 1 else "tiles"
URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{}/{}/{}.png"
LIGHTS = {"avancada": (39.89972, 3.11056, 29, 3.4), "formentor": (39.96096, 3.211849, 210, 5.2)}  # lat, lon, height m, falloff M
CROP = (230, 1254, 150, 858)  # in 29.3 m cells
MPP, LIFT = 29.32, 2.0

# --- relief
os.makedirs(TILES, exist_ok=True)
grid = np.zeros(((Y1 - Y0 + 1) * S, (X1 - X0 + 1) * S), np.float32)
for x in range(X0, X1 + 1):
    for y in range(Y0, Y1 + 1):
        path = os.path.join(TILES, f"t_{Z}_{x}_{y}.png")
        if not os.path.exists(path):
            urllib.request.urlretrieve(URL.format(Z, x, y), path)
        a = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
        grid[(y - Y0) * S:(y - Y0 + 1) * S, (x - X0) * S:(x - X0 + 1) * S] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

def px(lon): return ((lon + 180) / 360 * 2**Z - X0) * S
def py(lat): r = math.radians(lat); return ((1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2**Z - Y0) * S
def lon(x): return (X0 + x / S) / 2**Z * 360 - 180
def lat(y): return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (Y0 + y / S) / 2**Z))))

x0, x1, y0, y1 = CROP
h = grid[y0:y1, x0:x1].copy()

# --- sea: flood from open water, so lagoons and marsh stay land
land = Image.fromarray((h > 0.7).astype(np.uint8) * 255).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MedianFilter(5))
W, H = land.size
for p in [(W - 3, 3), (W - 3, H // 2), (3, 3), (int(px(3.12)) - x0, int(py(39.885)) - y0), (int(px(3.17)) - x0, int(py(39.83)) - y0)]:
    if land.getpixel(p) == 0:
        ImageDraw.floodfill(land, p, 128)
sea = np.asarray(land) == 128
hs = np.where(sea, 0, np.maximum(h, 0.6))

# --- light: line of sight over the relief, then slope and distance
gy, gx = np.gradient(hs * LIFT / MPP)
nz = 1 / np.sqrt(gx * gx + gy * gy + 1)
nx, ny = -gx * nz, -gy * nz
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

def light(la, lo, top, reach, steps=420):
    dx, dy = px(lo) - x0 - xx, py(la) - y0 - yy
    d = np.hypot(dx, dy) + 1e-3
    eye = hs + 3
    clear = np.full(hs.shape, 1e9, np.float32)
    for i in range(1, steps):
        t = i / steps
        sx = np.clip(xx + dx * t, 0, W - 1).astype(np.int32)
        sy = np.clip(yy + dy * t, 0, H - 1).astype(np.int32)
        ray = eye + (top - eye) * t
        far = (1 - t) * d > 3  # ignore the light's own rock
        clear = np.minimum(clear, np.where(far, (ray - hs[sy, sx]) / (np.minimum(t, 1 - t) * d * MPP + 30), 1e9))
    vis = np.clip(clear / 0.012 + 0.35, 0, 1)
    vis = np.asarray(Image.fromarray((vis * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2))).astype(np.float32) / 255
    ex, ey, ez = dx * MPP, dy * MPP, (top - hs) * LIFT
    slope = np.clip((nx * ex + ny * ey + nz * ez) / np.sqrt(ex * ex + ey * ey + ez * ez), 0, 1)
    flat = np.where(sea, 0.34, 0.10)
    return vis * (flat + (1 - flat) * np.where(sea, 0.0, slope**0.8)) / (1 + (d * MPP / 1852 / reach) ** 1.6)

# --- encode at half size: square roots keep the low values
HMAX = 580
root = lambda v: np.clip(np.sqrt(np.clip(v, 0, 1)) * 255, 0, 255)
out = np.dstack([np.where(sea, 0, 1 + np.sqrt(np.clip(hs / HMAX, 0, 1)) * 254)] + [root(light(*LIGHTS[k])) for k in ("avancada", "formentor")])
out = out[:H // 2 * 2, :W // 2 * 2].reshape(H // 2, 2, W // 2, 2, 3)
r = np.where((out[..., 0] == 0).mean((1, 3)) > 0.5, 0, np.maximum(1, out[..., 0].mean((1, 3))))
small = np.dstack([r, out[..., 1].mean((1, 3)), out[..., 2].mean((1, 3))]).round().astype(np.uint8)
Image.fromarray(small).save("bay.png", optimize=True)
json.dump(dict(w=small.shape[1], h=small.shape[0], west=lon(x0), east=lon(x1), north=lat(y0), south=lat(y1), hmax=HMAX, cell=MPP * 2), open("bay.json", "w"))
