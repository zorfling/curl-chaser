"""Rasterise the Curl Chaser app icon to PNG with no dependencies.
usage: icon.py OUT.png SIZE [maskable]
Design (unit square, y down): golden-hour sky, a barrelling wave drawn as a thick teal ring
open to the bottom-right with a foam lip, and the sun glowing at the end of the tube.
maskable: content scaled into the 80% safe zone, background stays full-bleed."""
import sys, math, zlib, struct

out, size = sys.argv[1], int(sys.argv[2])
mask = len(sys.argv) > 3 and sys.argv[3] == 'maskable'
SS = 3  # supersampling per axis

def hexc(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
def mix(a, b, t): return tuple(a[i] + (b[i]-a[i])*t for i in range(3))
def ss(e0, e1, x):
    t = max(0.0, min(1.0, (x-e0)/(e1-e0))); return t*t*(3-2*t)

SKY = [(0.0, hexc('#2e2458')), (0.38, hexc('#8a3f7c')), (0.6, hexc('#e8687a')), (0.74, hexc('#f5ad80')), (1.0, hexc('#f5ad80'))]
def sky(y):
    for (y0, c0), (y1, c1) in zip(SKY, SKY[1:]):
        if y <= y1: return mix(c0, c1, (y-y0)/(y1-y0))
    return SKY[-1][1]

DEEP, MID, LIGHT, FOAM, SUN, SEA = hexc('#0b4f6c'), hexc('#0e7d8c'), hexc('#3cc7b8'), hexc('#effcf6'), hexc('#fff0c4'), hexc('#0b4f6c')
CX, CY, RO, RI = 0.43, 0.56, 0.35, 0.20      # tube centre, outer/inner radius
GAP0, GAP1 = -95.0, -18.0                    # open sector (degrees, y up): where you look into the tube
SUNC, SUNR = (0.52, 0.63), 0.085

def shade(u, v):
    # content transform for maskable icons
    if mask: u, v = 0.5 + (u-0.5)/0.8, 0.5 + (v-0.5)/0.8
    col = sky(v)
    # sun glow + disc at the end of the tube
    d = math.hypot(u-SUNC[0], v-SUNC[1])
    col = mix(col, hexc('#ffd9a0'), 0.55*(1-ss(SUNR, SUNR*3.2, d)))
    col = mix(col, SUN, 1-ss(SUNR-0.006, SUNR+0.006, d))
    # the curl: thick ring, missing the bottom-right sector, with rounded lip tip
    dx, dy = u-CX, CY-v
    r = math.hypot(dx, dy); ang = math.degrees(math.atan2(dy, dx))
    inring = RI <= r <= RO and not (GAP0 < ang < GAP1)
    tip = (CX + (RO+RI)/2*math.cos(math.radians(GAP1)), CY - (RO+RI)/2*math.sin(math.radians(GAP1)))
    if math.hypot(u-tip[0], v-tip[1]) <= (RO-RI)/2: inring = True
    if inring:
        k = (r-RI)/(RO-RI)  # 0 inner face .. 1 back of the wave
        wc = mix(LIGHT, MID, ss(0.0, 0.55, k)); wc = mix(wc, DEEP, ss(0.55, 1.0, k))
        # foam along the lip: outer edge over the top and down the throwing lip (smooth in angle, no wrap seams)
        top = 1-ss(55, 115, angdist(ang, 55))
        wc = mix(wc, FOAM, top * ss(0.78, 0.95, k))
        # sunlit inner face near the opening
        wc = mix(wc, hexc('#8fe8d4'), 0.5*(1-ss(0.0, 0.3, k))*(1-ss(40, 150, angdist(ang, -56))))
        col = wc
    # sea drawn last: the wave rises out of it
    col = mix(col, SEA, ss(0.795, 0.805, v))
    return col

def angdist(a, b): return abs((a-b+180) % 360 - 180)

N = size*SS
rows = []
acc = [[0.0]*(size*3) for _ in range(size)]
for py in range(N):
    v = (py+0.5)/N; row = acc[py//SS]
    for px in range(N):
        c = shade((px+0.5)/N, v); o = (px//SS)*3
        row[o] += c[0]; row[o+1] += c[1]; row[o+2] += c[2]
raw = bytearray()
for row in acc:
    raw.append(0); raw.extend(max(0, min(255, round(x/(SS*SS)))) for x in row)
def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t+d) & 0xffffffff)
png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(bytes(raw), 9)) + chunk(b'IEND', b'')
open(out, 'wb').write(png); print(out, size, 'maskable' if mask else '')
