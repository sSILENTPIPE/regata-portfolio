"""Bakes the two maps the field is made of.

    bay.png      R = height, G = light reaching each cell from l'Avançada, B = same from Formentor
    island.png   height of all of Mallorca, 0.15 M a cell
    bay.json     size, edges and highest value of both

    pip install numpy pillow && python3 bake.py [tile folder]

Relief: AWS Terrain Tiles (terrarium), zoom 12 and 10, which use EU-DEM here.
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
def relief(z, x0, x1, y0, y1):
    os.makedirs(TILES, exist_ok=True)
    grid = np.zeros(((y1 - y0 + 1) * S, (x1 - x0 + 1) * S), np.float32)
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            path = os.path.join(TILES, f"t_{z}_{x}_{y}.png")
            if not os.path.exists(path):
                urllib.request.urlretrieve(URL.format(z, x, y), path)
            a = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
            grid[(y - y0) * S:(y - y0 + 1) * S, (x - x0) * S:(x - x0 + 1) * S] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return grid

grid = relief(Z, X0, X1, Y0, Y1)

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
bay = dict(w=small.shape[1], h=small.shape[0], west=lon(x0), east=lon(x1), north=lat(y0), south=lat(y1), hmax=HMAX, cell=MPP * 2)

# --- the island: a plain grid of latitude and longitude, softened, since single valleys are noise at this size
WEST, EAST, NORTH, SOUTH, CELL, TOP = 2.30, 3.50, 39.985, 39.245, 0.15, 1450
Z, X0, X1, Y0, Y1 = 10, 518, 521, 387, 390
grid = relief(Z, X0, X1, Y0, Y1)
H = round((NORTH - SOUTH) * 60 / CELL)
W = round((EAST - WEST) * 60 * math.cos(math.radians((NORTH + SOUTH) / 2)) / CELL)
row = np.array([py(NORTH - (i + 0.5) / H * (NORTH - SOUTH)) for i in range(H)])
col = np.array([px(WEST + (i + 0.5) / W * (EAST - WEST)) for i in range(W)])
at = lambda dy, dx: grid[np.clip((row + dy).astype(int), 0, grid.shape[0] - 1)][:, np.clip((col + dx).astype(int), 0, grid.shape[1] - 1)]
h = np.mean([at(dy, dx) for dy in (-0.8, 0, 0.8) for dx in (-0.8, 0, 0.8)], axis=0)
land = Image.fromarray((h > 0.8).astype(np.uint8) * 255).filter(ImageFilter.MedianFilter(3))
ImageDraw.floodfill(land, (2, 2), 128)
land = np.asarray(land) != 128

def blur(a, sigma=1.5):
    r = int(3 * sigma)
    g = np.exp(-np.arange(-r, r + 1) ** 2 / 2 / sigma**2)
    for axis in (0, 1):
        a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, mode="edge"), g / g.sum(), "valid"), axis, a)
    return a

h = blur(np.clip(h, 0, None) * land) / np.maximum(blur(land.astype(np.float32)), 0.05)
Image.fromarray(np.where(land, 1 + np.sqrt(np.clip(h, 0, TOP) / TOP) * 254, 0).astype(np.uint8)).save("island.png", optimize=True)
bay["island"] = dict(w=W, h=H, west=WEST, east=EAST, north=NORTH, south=SOUTH, hmax=TOP)
json.dump(bay, open("bay.json", "w"))
