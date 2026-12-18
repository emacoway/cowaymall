# -*- coding: utf-8 -*-
"""
Sinh bộ ảnh minh họa SVG cho website (sản phẩm, cảnh sử dụng, banner, công nghệ, tin tức...).
Chạy:  python3 tools/gen-images.py
Ảnh thật có thể thay trong trang quản trị (tải lên Google Drive hoặc dán link).
"""
import os, math, random

ROOT = os.path.join(os.path.dirname(__file__), "..", "site", "assets", "img")
random.seed(7)
_uid = [0]

def uid(p="g"):
    _uid[0] += 1
    return f"{p}{_uid[0]}"

def save(rel, svg):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(svg)

def svg(w, h, body, defs=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<defs>{defs}</defs>{body}</svg>')

def lg(id, stops, x1=0, y1=0, x2=0, y2=1):
    parts = []
    for t in stops:
        o, c = t[0], t[1]
        op = f' stop-opacity="{t[2]}"' if len(t) > 2 else ""
        parts.append(f'<stop offset="{o}" stop-color="{c}"{op}/>')
    s = "".join(parts)
    return f'<linearGradient id="{id}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{s}</linearGradient>'

def rg(id, stops, cx=.5, cy=.5, r=.5):
    s = "".join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops)
    return f'<radialGradient id="{id}" cx="{cx}" cy="{cy}" r="{r}">{s}</radialGradient>'

def blur(id, sd):
    return f'<filter id="{id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="{sd}"/></filter>'

def shade(hexc, f):
    hexc = hexc.lstrip("#")
    r, g, b = int(hexc[0:2], 16), int(hexc[2:4], 16), int(hexc[4:6], 16)
    if f < 0:
        r, g, b = [int(c * (1 + f)) for c in (r, g, b)]
    else:
        r, g, b = [int(c + (255 - c) * f) for c in (r, g, b)]
    return f"#{r:02x}{g:02x}{b:02x}"

# =====================================================================
#  PRODUCT DRAWINGS — return (defs, body) drawn with bottom-center at (0,0)
# =====================================================================
def shadow(w, defs_list):
    f = uid("sh")
    defs_list.append(blur(f, 14))
    return f'<ellipse cx="0" cy="6" rx="{w*0.62}" ry="{max(14, w*0.07)}" fill="#0b1b33" opacity=".22" filter="url(#{f})"/>'

def box3d(W, H, d, front, side, top, r=18):
    """front face + side + top for a pseudo 3D box. returns svg"""
    x0, x1, y0 = -W / 2, W / 2, -H
    dx, dy = d, -d * 0.45
    side_p = f"M{x1-2},{y0+r} L{x1+dx},{y0+dy+r} L{x1+dx},{dy} L{x1-2},0 Z"
    top_p = f"M{x0+r},{y0} L{x0+r+dx},{y0+dy} L{x1+dx-r*0.2},{y0+dy} L{x1},{y0} Z"
    return (f'<path d="{side_p}" fill="url(#{side})"/>'
            f'<path d="{top_p}" fill="url(#{top})"/>'
            f'<rect x="{x0}" y="{y0}" width="{W}" height="{H}" rx="{r}" fill="url(#{front})"/>')

def draw_water(kind, body="#f4f5f7", accent="#c9ced6", panel="#1d2633", W=300, H=520, d=46, ice=False, dark_trim=None, label=""):
    D = []
    fr, sd, tp, ni, gl = uid("fr"), uid("sd"), uid("tp"), uid("ni"), uid("gl")
    D.append(lg(fr, [(0, shade(body, .35)), (.5, body), (1, shade(body, -.06))], 0, 0, 1, 0))
    D.append(lg(sd, [(0, shade(body, -.14)), (1, shade(body, -.26))], 0, 0, 1, 0))
    D.append(lg(tp, [(0, shade(body, .5)), (1, shade(body, .15))]))
    D.append(lg(ni, [(0, "#2a3442"), (1, "#566273")]))
    D.append(lg(gl, [(0, "#0c121b"), (1, panel)]))
    B = [shadow(W, D), box3d(W, H, d, fr, sd, tp)]
    x0 = -W / 2
    # accent / trim band
    if dark_trim:
        B.append(f'<rect x="{x0}" y="{-H}" width="{W}" height="{H*0.2}" rx="18" fill="{dark_trim}"/>')
        B.append(f'<rect x="{x0}" y="{-H*0.86}" width="{W}" height="{H*0.06}" fill="{dark_trim}"/>')
    B.append(f'<rect x="{x0+W*0.06}" y="{-H+8}" width="{W*0.88}" height="4" rx="2" fill="#ffffff" opacity=".7"/>')
    if kind in ("counter", "ice"):
        # display
        B.append(f'<rect x="{-W*0.36}" y="{-H*0.93}" width="{W*0.72}" height="{H*0.13}" rx="12" fill="url(#{gl})"/>')
        icons = [("#ff6b4a", 0), ("#ffb347", 1), ("#7fd1ff", 2), ("#3d8bff", 3)] + ([("#bdf0ff", 4)] if ice else [])
        n = len(icons)
        for c, i in icons:
            cx = -W * 0.28 + i * (W * 0.56 / (n - 1))
            B.append(f'<circle cx="{cx:.1f}" cy="{-H*0.865:.1f}" r="{W*0.032:.1f}" fill="none" stroke="{c}" stroke-width="3"/>'
                     f'<circle cx="{cx:.1f}" cy="{-H*0.865:.1f}" r="{W*0.012:.1f}" fill="{c}"/>')
        B.append(f'<rect x="{-W*0.12}" y="{-H*0.82}" width="{W*0.24}" height="5" rx="2.5" fill="#46e0ff" opacity=".9"/>')
        # niche
        nx, ny, nw, nh = -W * 0.3, -H * 0.72, W * 0.6, H * 0.6
        B.append(f'<rect x="{nx}" y="{ny}" width="{nw}" height="{nh}" rx="22" fill="url(#{ni})"/>')
        B.append(f'<rect x="{nx+6}" y="{ny+6}" width="{nw-12}" height="{nh*0.22}" rx="16" fill="#ffffff" opacity=".07"/>')
        nozzles = [0] if not ice else [-W * 0.1, W * 0.1]
        for nzx in nozzles:
            B.append(f'<rect x="{nzx-W*0.06}" y="{ny}" width="{W*0.12}" height="{H*0.09}" rx="10" fill="{shade(body,-.05)}"/>'
                     f'<rect x="{nzx-W*0.025}" y="{ny+H*0.085}" width="{W*0.05}" height="{H*0.03}" rx="6" fill="#9aa5b4"/>')
        # stream of water
        B.append(f'<rect x="{nozzles[0]-3}" y="{ny+H*0.12}" width="6" height="{nh*0.38}" rx="3" fill="#9fdcff" opacity=".75"/>')
        # cup
        cx, cy = nozzles[0], ny + nh - H * 0.06
        B.append(f'<path d="M{cx-W*0.09},{cy-H*0.14} L{cx+W*0.09},{cy-H*0.14} L{cx+W*0.075},{cy} L{cx-W*0.075},{cy} Z" fill="#e8f6ff" opacity=".55" stroke="#ffffff" stroke-opacity=".7" stroke-width="2"/>'
                 f'<path d="M{cx-W*0.085},{cy-H*0.08} L{cx+W*0.085},{cy-H*0.08} L{cx+W*0.075},{cy} L{cx-W*0.075},{cy} Z" fill="#6cc6ff" opacity=".55"/>')
        # drip tray
        B.append(f'<rect x="{nx+10}" y="{ny+nh-H*0.045}" width="{nw-20}" height="{H*0.05}" rx="8" fill="#c7ced8"/>')
        for i in range(9):
            B.append(f'<rect x="{nx+22+i*(nw-44)/8:.1f}" y="{ny+nh-H*0.035:.1f}" width="3" height="{H*0.028:.1f}" rx="1.5" fill="#97a2b0"/>')
        if ice:
            B.append(f'<g transform="translate({W*0.36},{-H*0.62})" fill="none" stroke="#7fd1ff" stroke-width="3" stroke-linecap="round">'
                     + "".join(f'<line x1="0" y1="0" x2="{12*math.cos(a)}" y2="{12*math.sin(a)}"/>' for a in [i * math.pi / 3 for i in range(6)]) + '</g>')
    elif kind == "compact":
        B.append(f'<circle cx="0" cy="{-H*0.86}" r="{W*0.14}" fill="url(#{gl})"/>'
                 f'<circle cx="0" cy="{-H*0.86}" r="{W*0.09}" fill="none" stroke="#46e0ff" stroke-width="3"/>'
                 f'<circle cx="0" cy="{-H*0.86}" r="{W*0.03}" fill="#46e0ff"/>')
        nx, ny, nw, nh = -W * 0.36, -H * 0.7, W * 0.72, H * 0.6
        B.append(f'<rect x="{nx}" y="{ny}" width="{nw}" height="{nh}" rx="20" fill="url(#{ni})"/>'
                 f'<rect x="{-W*0.1}" y="{ny}" width="{W*0.2}" height="{H*0.08}" rx="8" fill="#e9f6ff" opacity=".85"/>'
                 f'<rect x="-3" y="{ny+H*0.09}" width="6" height="{nh*0.42}" rx="3" fill="#9fdcff" opacity=".8"/>'
                 f'<rect x="{nx+8}" y="{ny+nh-H*0.05}" width="{nw-16}" height="{H*0.05}" rx="8" fill="#c7ced8"/>')
        B.append(f'<rect x="{x0}" y="{-H*0.08}" width="{W}" height="6" fill="{accent}" opacity=".8"/>')
    elif kind == "stand":
        uh = H * 0.42  # upper area height
        B.append(f'<rect x="{-W*0.34}" y="{-H*0.955}" width="{W*0.68}" height="{H*0.06}" rx="10" fill="url(#{gl})"/>')
        for i, c in enumerate(["#ff6b4a", "#7fd1ff", "#3d8bff"]):
            B.append(f'<circle cx="{-W*0.18+i*W*0.18:.1f}" cy="{-H*0.925:.1f}" r="{W*0.025:.1f}" fill="{c}"/>')
        nx, ny, nw, nh = -W * 0.33, -H * 0.87, W * 0.66, uh
        B.append(f'<rect x="{nx}" y="{ny}" width="{nw}" height="{nh}" rx="20" fill="url(#{ni})"/>'
                 f'<rect x="{-W*0.07}" y="{ny}" width="{W*0.14}" height="{H*0.04}" rx="8" fill="{shade(body,-.05)}"/>'
                 f'<rect x="-3" y="{ny+H*0.045}" width="6" height="{nh*0.5}" rx="3" fill="#9fdcff" opacity=".8"/>'
                 f'<rect x="{nx+8}" y="{ny+nh-H*0.025}" width="{nw-16}" height="{H*0.025}" rx="6" fill="#c7ced8"/>')
        # lower cabinet
        B.append(f'<rect x="{x0+W*0.08}" y="{-H*0.4}" width="{W*0.84}" height="{H*0.36}" rx="14" fill="none" stroke="{shade(body,-.12)}" stroke-width="3"/>'
                 f'<rect x="{W*0.28}" y="{-H*0.27}" width="6" height="{H*0.1}" rx="3" fill="{shade(body,-.2)}"/>')
        if dark_trim:
            B.append(f'<rect x="{x0}" y="{-H*0.035}" width="{W}" height="{H*0.035}" rx="6" fill="{dark_trim}"/>')
    if label:
        B.append(f'<text x="{-W*0.4}" y="{-H*0.03-6}" font-family="Arial,Helvetica,sans-serif" font-size="{max(10,W*0.045):.0f}" font-weight="700" letter-spacing="2" fill="{shade(body,-.35)}" opacity=".55">{label}</text>')
    return "".join(D), "".join(B)

def draw_air(kind, body="#f4f5f7", accent="#3db5ff", W=300, H=560, d=40):
    D = []
    fr, sd, tp, gl, gr = uid("fr"), uid("sd"), uid("tp"), uid("gl"), uid("gr")
    D.append(lg(fr, [(0, shade(body, .4)), (.55, body), (1, shade(body, -.07))], 0, 0, 1, 0))
    D.append(lg(sd, [(0, shade(body, -.12)), (1, shade(body, -.24))], 0, 0, 1, 0))
    D.append(lg(tp, [(0, shade(body, .5)), (1, shade(body, .1))]))
    D.append(lg(gl, [(0, "#0c121b"), (1, "#243042")]))
    D.append(rg(gr, [(0, accent, .9), (.6, accent, .35), (1, accent, 0)]))
    B = [shadow(W, D), box3d(W, H, d, fr, sd, tp, r=26)]
    x0, x1 = -W / 2, W / 2
    # side vents (dots on side face)
    for r in range(int(H / 26)):
        for c in range(3):
            px = x1 + 8 + c * (d - 14) / 2.5
            py = -H + 40 + r * 24 - (px - x1) * 0.45
            if py < -20:
                B.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="2.6" fill="{shade(body,-.4)}" opacity=".5"/>')
    if kind == "slim":
        B.append(f'<circle cx="0" cy="{-H*0.86}" r="{W*0.13}" fill="url(#{gl})"/><circle cx="0" cy="{-H*0.86}" r="{W*0.1}" fill="none" stroke="{accent}" stroke-width="4"/>')
        for i in range(7):
            B.append(f'<rect x="{-W*0.36}" y="{-H*0.7+i*H*0.085:.1f}" width="{W*0.72}" height="3" rx="1.5" fill="{shade(body,-.1)}"/>')
        B.append(f'<rect x="{-W*0.2}" y="{-H*0.74}" width="{W*0.4}" height="5" rx="2.5" fill="url(#{gr})"/>')
    elif kind == "ring":
        B.append(f'<rect x="{-W*0.32}" y="{-H*0.95}" width="{W*0.64}" height="{H*0.07}" rx="12" fill="url(#{gl})"/>'
                 f'<rect x="{-W*0.2}" y="{-H*0.925}" width="{W*0.4}" height="5" rx="2.5" fill="{accent}"/>')
        cy = -H * 0.52
        for i, rr in enumerate([0.4, 0.32, 0.24, 0.16]):
            B.append(f'<circle cx="0" cy="{cy}" r="{W*rr}" fill="none" stroke="{shade(body,-.08-i*0.03)}" stroke-width="{6-i}"/>')
        B.append(f'<circle cx="0" cy="{cy}" r="{W*0.07}" fill="url(#{gr})"/>')
    elif kind == "display":
        B.append(f'<rect x="{-W*0.4}" y="{-H*0.94}" width="{W*0.8}" height="{H*0.2}" rx="22" fill="url(#{gl})"/>'
                 f'<circle cx="{-W*0.2}" cy="{-H*0.84}" r="{H*0.065}" fill="none" stroke="{accent}" stroke-width="5"/>'
                 f'<text x="{-W*0.2}" y="{-H*0.825}" text-anchor="middle" font-family="Arial,sans-serif" font-size="{H*0.05:.0f}" font-weight="700" fill="#ffffff">12</text>'
                 f'<rect x="{W*0.0}" y="{-H*0.88}" width="{W*0.3}" height="6" rx="3" fill="#5cf0b3"/>'
                 f'<rect x="{W*0.0}" y="{-H*0.84}" width="{W*0.22}" height="6" rx="3" fill="#ffffff" opacity=".4"/>'
                 f'<rect x="{W*0.0}" y="{-H*0.8}" width="{W*0.26}" height="6" rx="3" fill="#ffffff" opacity=".25"/>')
        for i in range(10):
            B.append(f'<rect x="{-W*0.4}" y="{-H*0.66+i*H*0.058:.1f}" width="{W*0.8}" height="4" rx="2" fill="{shade(body,-.09)}"/>')
    elif kind == "wide":
        B.append(f'<rect x="{-W*0.42}" y="{-H*0.94}" width="{W*0.84}" height="{H*0.09}" rx="14" fill="url(#{gl})"/>')
        for i, c in enumerate(["#3d8bff", "#5cf0b3", "#ffc94d", "#ff6b6b"]):
            B.append(f'<circle cx="{-W*0.3+i*W*0.08:.1f}" cy="{-H*0.895:.1f}" r="{H*0.018:.1f}" fill="{c}"/>')
        B.append(f'<rect x="{W*0.08}" y="{-H*0.905}" width="{W*0.26}" height="6" rx="3" fill="{accent}"/>')
        for r in range(9):
            for c in range(16):
                B.append(f'<circle cx="{-W*0.4+c*W*0.8/15:.1f}" cy="{-H*0.74+r*H*0.075:.1f}" r="3" fill="{shade(body,-.14)}"/>')
    elif kind == "giant":
        B.append(f'<rect x="{-W*0.38}" y="{-H*0.95}" width="{W*0.76}" height="{H*0.11}" rx="16" fill="url(#{gl})"/>'
                 f'<text x="{-W*0.22}" y="{-H*0.875}" font-family="Arial,sans-serif" font-size="{H*0.045:.0f}" font-weight="700" fill="#5cf0b3">PM2.5  08</text>'
                 f'<rect x="{W*0.12}" y="{-H*0.905}" width="{W*0.18}" height="6" rx="3" fill="{accent}"/>')
        for i in range(13):
            B.append(f'<rect x="{-W*0.42}" y="{-H*0.78+i*H*0.055:.1f}" width="{W*0.84}" height="{H*0.028:.1f}" rx="4" fill="{shade(body,-.1)}"/>')
        for wx in (-W * 0.34, W * 0.34):
            B.append(f'<circle cx="{wx}" cy="-2" r="{H*0.035}" fill="#2b3440"/><circle cx="{wx}" cy="-2" r="{H*0.015}" fill="#9aa5b4"/>')
    # air quality light bar at bottom front
    B.append(f'<rect x="{-W*0.15}" y="{-H*0.055}" width="{W*0.3}" height="5" rx="2.5" fill="url(#{gr})"/>')
    return "".join(D), "".join(B)

# product catalog for images
P = {
 "villaem-3-chp-7320l-g": dict(t="water", kind="counter", body="#a3a8ae", W=300, H=510, label="VILLAEM 3"),
 "villaem-3-chp-7320l-w": dict(t="water", kind="counter", body="#f5f6f8", W=300, H=510, label="VILLAEM 3"),
 "ais-chpi-7520l-w": dict(t="water", kind="ice", body="#f5f6f8", W=270, H=520, ice=True, label="AIS"),
 "ais-chpi-7520l-g": dict(t="water", kind="ice", body="#8d939a", W=270, H=520, ice=True, label="AIS"),
 "ombak-chp-7310r": dict(t="water", kind="counter", body="#f3f4f6", W=330, H=505, dark_trim="#1f2630", label="OMBAK"),
 "core-chp-671r": dict(t="water", kind="stand", body="#f3f4f6", W=280, H=900, label="CORE"),
 "harry-chp-590r": dict(t="water", kind="stand", body="#f3f4f6", W=210, H=880, dark_trim="#20262f", label="HARRY"),
 "villaem-2-chp-18ar": dict(t="water", kind="counter", body="#eceef1", W=330, H=500, label="VILLAEM 2"),
 "neo-plus-chp-264l": dict(t="water", kind="counter", body="#f6f7f9", W=255, H=490, label="NEO PLUS"),
 "cinnamon-p-6320r": dict(t="water", kind="compact", body="#f8f4ef", W=200, H=420, accent="#c08a5a", label="CINNAMON"),
 "classic-ap-1018f": dict(t="air", kind="slim", body="#f5f6f8", W=330, H=560, accent="#3db5ff"),
 "storm-ap-1516d": dict(t="air", kind="ring", body="#f4f5f7", W=330, H=610, accent="#4fd1c5"),
 "tornado-ap-1520c": dict(t="air", kind="display", body="#f5f6f8", W=400, H=580, accent="#5cf0b3"),
 "platform-600-ap-2318d": dict(t="air", kind="wide", body="#f5f6f8", W=500, H=600, accent="#3db5ff"),
 "giant-ap-3018b": dict(t="air", kind="giant", body="#e1e4e8", W=440, H=700, accent="#5cf0b3"),
}

def product_group(pid, scale=1.0):
    c = P[pid]
    if c["t"] == "water":
        d, b = draw_water(c["kind"], body=c["body"], W=c["W"], H=c["H"], ice=c.get("ice", False), dark_trim=c.get("dark_trim"), accent=c.get("accent", "#c9ced6"), label=c.get("label", ""))
    else:
        d, b = draw_air(c["kind"], body=c["body"], accent=c["accent"], W=c["W"], H=c["H"])
    return d, b, c

def fit_scale(c, box_h, box_w):
    return min(box_h / (c["H"] + 60), box_w / (c["W"] + 120))

# ---------- main (product on clean background)
def gen_main(pid):
    d, b, c = product_group(pid)
    s = fit_scale(c, 640, 600)
    bg = uid("bg")
    defs = d + rg(bg, [(0, "#ffffff", 1), (1, "#eef2f7", 1)], .5, .45, .7)
    body = (f'<rect width="800" height="800" fill="url(#{bg})"/>'
            f'<circle cx="400" cy="400" r="300" fill="#e3edf8" opacity=".55"/>'
            f'<g transform="translate(400,{740}) scale({s:.3f})">{b}</g>')
    save(f"products/{pid}/main.svg", svg(800, 800, body, defs))

# ---------- scenes
def kitchen(pid, b, c, s):
    tile = uid("tile"); wall = uid("wall"); ctr = uid("ctr"); win = uid("win")
    defs = (f'<pattern id="{tile}" width="60" height="30" patternUnits="userSpaceOnUse"><rect width="60" height="30" fill="#f7f4ef"/><path d="M0 0H60M0 30H60M30 0V30" stroke="#e4ddd2" stroke-width="2"/></pattern>'
            + lg(wall, [(0, "#efe8de"), (1, "#f8f4ee")]) + lg(ctr, [(0, "#d9cbb7"), (1, "#c2b096")]) + lg(win, [(0, "#d8eefc"), (1, "#f4fbff")]))
    stand = c["kind"] == "stand"
    floor_y = 760
    base_y = floor_y if stand else 520
    px = 470 if not stand else 560
    body = (f'<rect width="800" height="800" fill="url(#{wall})"/>'
            f'<rect x="60" y="80" width="260" height="220" rx="10" fill="url(#{win})" stroke="#ffffff" stroke-width="10"/>'
            f'<path d="M190 80V300M60 190H320" stroke="#ffffff" stroke-width="8"/>'
            f'<rect x="0" y="330" width="800" height="190" fill="url(#{tile})"/>'
            f'<rect x="0" y="520" width="{800 if not stand else 440}" height="26" fill="url(#{ctr})"/>'
            f'<rect x="0" y="546" width="{800 if not stand else 440}" height="214" fill="#e9e2d6"/>'
            + "".join(f'<rect x="{20+i*140}" y="566" width="120" height="176" rx="8" fill="#f3eee6" stroke="#dcd2c3" stroke-width="2"/><rect x="{70+i*140}" y="580" width="20" height="5" rx="2.5" fill="#bfae95"/>' for i in range(3 if stand else 6))
            + f'<rect x="0" y="760" width="800" height="40" fill="#d9cfbf"/>'
            + f'<g transform="translate(120,520)"><path d="M-26 0 L-20 -60 L20 -60 L26 0Z" fill="#d1c1a8"/><path d="M0 -60 C-40 -110 -50 -150 -10 -170 C-5 -130 5 -110 0 -60Z M0 -60 C30 -120 60 -140 70 -120 C40 -100 20 -80 0 -60Z M0 -60 C-50 -90 -80 -80 -85 -60 C-50 -70 -30 -65 0 -60Z" fill="#6aa86b"/></g>'
            + f'<g transform="translate(250,520)"><rect x="-18" y="-70" width="36" height="70" rx="6" fill="#ffffff" opacity=".7" stroke="#d6e6f2" stroke-width="2"/><rect x="-16" y="-40" width="32" height="38" rx="4" fill="#a8dcff" opacity=".6"/></g>'
            + f'<g transform="translate({px},{base_y}) scale({s:.3f})">{b}</g>')
    return defs, body

def living(pid, b, c, s):
    wall, floor_, sofa = uid("wall"), uid("fl"), uid("sofa")
    defs = lg(wall, [(0, "#e9eef3"), (1, "#f6f8fa")]) + lg(floor_, [(0, "#cfb08b"), (1, "#b8946b")]) + lg(sofa, [(0, "#8fa3b8"), (1, "#71879e")])
    body = (f'<rect width="800" height="800" fill="url(#{wall})"/>'
            f'<rect x="420" y="70" width="300" height="360" rx="8" fill="#dff1fd" stroke="#ffffff" stroke-width="12"/>'
            f'<path d="M570 70V430" stroke="#ffffff" stroke-width="8"/>'
            f'<path d="M400 60 Q430 250 405 450 L440 450 Q455 250 430 60Z M740 60 Q710 250 735 450 L700 450 Q685 250 710 60Z" fill="#f0e6da"/>'
            f'<rect x="0" y="600" width="800" height="200" fill="url(#{floor_})"/>'
            + "".join(f'<path d="M{x} 600 L{x-60} 800" stroke="#a7845e" stroke-width="2" opacity=".5"/>' for x in range(80, 900, 110))
            + f'<g><rect x="380" y="480" width="400" height="130" rx="30" fill="url(#{sofa})"/><rect x="400" y="430" width="360" height="90" rx="30" fill="#9db0c3"/><rect x="370" y="470" width="50" height="140" rx="22" fill="#7d93aa"/><rect x="740" y="470" width="50" height="140" rx="22" fill="#7d93aa"/></g>'
            + f'<g transform="translate(330,600)"><path d="M-30 0 L-22 -70 L22 -70 L30 0Z" fill="#e6dccf"/><path d="M0 -70 C-50 -140 -40 -200 0 -230 C20 -180 30 -140 0 -70Z M0 -70 C40 -150 90 -170 100 -140 C60 -120 30 -100 0 -70Z M0 -70 C-60 -110 -100 -100 -110 -80 C-70 -85 -40 -80 0 -70Z" fill="#5f9f6e"/></g>'
            + "".join(f'<path d="M{170+i*24} {360-i*30} q60 -40 120 0 t120 0" fill="none" stroke="#7cc8ff" stroke-width="5" stroke-linecap="round" opacity="{0.45-i*0.1:.2f}"/>' for i in range(3))
            + f'<g transform="translate(180,{690}) scale({s:.3f})">{b}</g>')
    return defs, body

def gen_scene(pid):
    d, b, c = product_group(pid)
    if c["t"] == "water":
        s = (420 / (c["H"] + 40)) if c["kind"] != "stand" else (560 / (c["H"] + 40))
        defs, body = kitchen(pid, b, c, s)
    else:
        s = 470 / (c["H"] + 40)
        defs, body = living(pid, b, c, s)
    save(f"products/{pid}/scene.svg", svg(800, 800, body, d + defs))

# ---------- detail closeup (control panel)
def gen_detail(pid):
    c = P[pid]
    g1, g2, gl = uid("g"), uid("g"), uid("g")
    body_c = c["body"]
    defs = lg(g1, [(0, shade(body_c, .3)), (1, shade(body_c, -.08))]) + lg(gl, [(0, "#0b1119"), (1, "#1f2937")]) + rg(g2, [(0, "#46e0ff", .5), (1, "#46e0ff", 0)])
    B = [f'<rect width="800" height="800" fill="url(#{g1})"/>',
         f'<rect x="70" y="200" width="660" height="400" rx="48" fill="url(#{gl})"/>',
         f'<circle cx="400" cy="400" r="260" fill="url(#{g2})" opacity=".35"/>']
    if c["t"] == "water":
        items = [("#ff6b4a", "95°"), ("#ffb347", "60°"), ("#7fd1ff", "25°"), ("#3d8bff", "6°")]
        if c.get("ice"):
            items[-1] = ("#bdf0ff", "ICE")
        for i, (col, txt) in enumerate(items):
            x = 175 + i * 150
            B.append(f'<circle cx="{x}" cy="340" r="52" fill="none" stroke="{col}" stroke-width="6"/>'
                     f'<text x="{x}" y="354" text-anchor="middle" font-family="Arial,sans-serif" font-size="38" font-weight="700" fill="#ffffff">{txt}</text>')
        for i, txt in enumerate(["120", "250", "500", "1000", "∞"]):
            x = 160 + i * 120
            B.append(f'<rect x="{x-48}" y="450" width="96" height="56" rx="28" fill="{"#46e0ff" if i==2 else "#ffffff"}" opacity="{1 if i==2 else .12}"/>'
                     f'<text x="{x}" y="487" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" font-weight="700" fill="{"#0b1119" if i==2 else "#ffffff"}">{txt}</text>')
        B.append('<text x="400" y="560" text-anchor="middle" font-family="Arial,sans-serif" font-size="20" letter-spacing="6" fill="#8fa3b8">ml</text>')
    else:
        B.append('<circle cx="250" cy="400" r="120" fill="none" stroke="#2b3644" stroke-width="18"/>'
                 '<path d="M250 280 A120 120 0 1 1 140 450" fill="none" stroke="#5cf0b3" stroke-width="18" stroke-linecap="round"/>'
                 '<text x="250" y="390" text-anchor="middle" font-family="Arial,sans-serif" font-size="80" font-weight="700" fill="#ffffff">08</text>'
                 '<text x="250" y="440" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" letter-spacing="4" fill="#8fa3b8">PM2.5 µg/m³</text>')
        for i, (col, lab) in enumerate([("#3d8bff", "AUTO"), ("#5cf0b3", "SLEEP"), ("#ffc94d", "TURBO"), ("#8fa3b8", "TIMER")]):
            y = 290 + i * 66
            B.append(f'<rect x="440" y="{y}" width="220" height="50" rx="25" fill="{col}" opacity="{.95 if i==0 else .18}"/>'
                     f'<text x="550" y="{y+33}" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" font-weight="700" letter-spacing="3" fill="{"#0b1119" if i==0 else "#ffffff"}">{lab}</text>')
    save(f"products/{pid}/detail.svg", svg(800, 800, "".join(B), defs))

# ---------- filter illustration
def gen_filter(pid):
    c = P[pid]
    bg = uid("bg")
    defs = lg(bg, [(0, "#f2f7fd"), (1, "#e3eefa")])
    B = [f'<rect width="800" height="800" fill="url(#{bg})"/>']
    if c["t"] == "water":
        n = 3 if pid.startswith(("villaem-3", "ais")) else (5 if pid.startswith("core") else 4)
        cols = ["#d9c7a6", "#3a4352", "#2f7fd1", "#7c8a9a", "#7fcf9a"]
        w = 560 / n
        for i in range(n):
            x = 120 + i * w + w / 2
            cg = uid("cy")
            defs += lg(cg, [(0, shade(cols[i], -.15)), (.35, shade(cols[i], .35)), (1, shade(cols[i], -.25))], 0, 0, 1, 0)
            B.append(f'<rect x="{x-w*0.3}" y="250" width="{w*0.6}" height="340" rx="{w*0.3}" fill="url(#{cg})"/>'
                     f'<rect x="{x-w*0.32}" y="230" width="{w*0.64}" height="40" rx="12" fill="#ffffff" stroke="#cfd8e3" stroke-width="2"/>'
                     f'<circle cx="{x}" cy="650" r="26" fill="#0066cc"/><text x="{x}" y="659" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" font-weight="700" fill="#ffffff">{i+1}</text>')
            if i < n - 1:
                B.append(f'<path d="M{x+w*0.34} 420 L{x+w*0.66} 420" stroke="#46b4ff" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 14"/>')
        for i in range(14):
            B.append(f'<circle cx="{60+random.random()*40}" cy="{260+i*24}" r="{4+random.random()*5:.1f}" fill="#9a8a6a" opacity=".55"/>')
        B.append('<path d="M700 380 q20 30 0 60 q-20 -30 0 -60Z" fill="#46b4ff"/><path d="M730 410 q14 22 0 44 q-14 -22 0 -44Z" fill="#7fd1ff"/>')
    else:
        layers = [("#c9ced6", "mesh"), ("#e9eef4", "dots"), ("#2f3640", "carbon"), ("#ffffff", "pleat")]
        if pid.startswith("tornado"):
            layers = [("#c9ced6", "mesh"), ("#e9eef4", "dots"), ("#ffffff", "pleat"), ("#a78bfa", "dots"), ("#d6b46a", "mesh"), ("#2f3640", "carbon")]
        n = len(layers)
        for i, (col, pat) in enumerate(layers):
            x = 170 + i * (460 / (n - 1)) - 60
            pts = f"{x},{230} {x+120},{170} {x+120},{550} {x},{610}"
            B.append(f'<polygon points="{pts}" fill="{col}" stroke="#9aa7b6" stroke-width="2" opacity=".96"/>')
            if pat == "pleat":
                for k in range(12):
                    yy = 236 + k * 31
                    B.append(f'<path d="M{x+4} {yy} L{x+116} {yy-58}" stroke="#d3dae3" stroke-width="3"/>')
            elif pat == "dots":
                for k in range(40):
                    B.append(f'<circle cx="{x+10+random.random()*100:.0f}" cy="{240+random.random()*300+ (0):.0f}" r="2" fill="#9aa7b6"/>')
            elif pat == "carbon":
                for k in range(60):
                    B.append(f'<circle cx="{x+10+random.random()*100:.0f}" cy="{230+random.random()*330:.0f}" r="{2+random.random()*3:.1f}" fill="#4b5563"/>')
            else:
                for k in range(10):
                    B.append(f'<path d="M{x+k*12} {230-k*6} L{x+k*12} {610-k*6}" stroke="#aab4c0" stroke-width="1.5"/>')
        for i in range(3):
            y = 330 + i * 70
            B.append(f'<path d="M40 {y} C200 {y-30} 500 {y+30} 760 {y}" fill="none" stroke="#46b4ff" stroke-width="5" stroke-linecap="round" stroke-dasharray="14 12" opacity=".8"/>')
        for i in range(18):
            B.append(f'<circle cx="{40+random.random()*90:.0f}" cy="{260+random.random()*300:.0f}" r="{3+random.random()*5:.1f}" fill="#9a8a6a" opacity=".55"/>')
    save(f"products/{pid}/filter.svg", svg(800, 800, "".join(B), defs))

# =====================================================================
#  BANNERS, BACKGROUNDS
# =====================================================================
def blobs(w, h, cols, n=6, op=.5):
    out = []
    for i in range(n):
        out.append(f'<circle cx="{random.randint(0,w)}" cy="{random.randint(0,h)}" r="{random.randint(int(h*0.15),int(h*0.55))}" fill="{random.choice(cols)}" opacity="{op}"/>')
    return "".join(out)

def hero(name, bg1, bg2, pids, cols, dark=False, extra=""):
    W, H = 1600, 640
    g, bl = uid("bg"), uid("bl")
    defs = lg(g, [(0, bg1), (1, bg2)], 0, 0, 1, 1) + blur(bl, 50)
    B = [f'<rect width="{W}" height="{H}" fill="url(#{g})"/>', f'<g filter="url(#{bl})">{blobs(W, H, cols, 7, .45)}</g>', extra]
    # products on right side
    n = len(pids)
    for i, pid in enumerate(pids):
        d, b, c = product_group(pid)
        defs += d
        maxh = 520 if n == 1 else 470 - (i % 2) * 40
        s = maxh / (c["H"] + 40)
        x = 1120 + (i - (n - 1) / 2) * 250
        B.append(f'<ellipse cx="{x}" cy="600" rx="{c["W"]*s*0.9}" ry="22" fill="{"#000" if dark else "#0b1b33"}" opacity=".12"/>')
        B.append(f'<g transform="translate({x:.0f},590) scale({s:.3f})">{b}</g>')
    save(f"banners/{name}.svg", svg(W, H, "".join(B), defs))

def bubbles(w, h, col, n=30):
    return "".join(f'<circle cx="{random.randint(0,w)}" cy="{random.randint(0,h)}" r="{random.randint(4,26)}" fill="none" stroke="{col}" stroke-width="2" opacity="{random.uniform(.15,.5):.2f}"/>' for _ in range(n))

def gen_banners():
    hero("hero-villaem3", "#eaf3fd", "#d3e6fb", ["villaem-3-chp-7320l-w", "villaem-3-chp-7320l-g"], ["#ffffff", "#bcd9fa", "#e5f0ff"], extra=bubbles(1600, 640, "#5aa9f0", 25))
    hero("hero-ais", "#0d2340", "#1b3f6b", ["ais-chpi-7520l-g", "ais-chpi-7520l-w"], ["#2a6bb3", "#3fa0e8", "#123a66"], dark=True,
         extra="".join(f'<rect x="{random.randint(700,1550)}" y="{random.randint(20,600)}" width="{s}" height="{s}" rx="{s*0.2:.0f}" fill="#bfe9ff" opacity="{random.uniform(.12,.35):.2f}" transform="rotate({random.randint(0,45)})"/>' for s in [random.randint(14, 40) for _ in range(26)]))
    hero("hero-air", "#e9f7f1", "#d5efe6", ["classic-ap-1018f", "storm-ap-1516d", "platform-600-ap-2318d"], ["#ffffff", "#bfe8d6", "#e4f6ee"],
         extra="".join(f'<path d="M{600+i*60} {120+i*90} q120 -60 240 0 t240 0" fill="none" stroke="#5cc9a7" stroke-width="6" stroke-linecap="round" opacity=".35"/>' for i in range(5)))
    # service banner: cody illustration
    W, H = 1600, 640
    g = uid("bg")
    defs = lg(g, [(0, "#fff6ec"), (1, "#ffe6cf")], 0, 0, 1, 1)
    d, b, c = product_group("villaem-3-chp-7320l-w")
    defs += d
    person = cody_figure(1260, 600, 1.25)
    B = [f'<rect width="{W}" height="{H}" fill="url(#{g})"/>', blobs(W, H, ["#ffd2a8", "#fff0e0"], 6, .5),
         f'<path d="M820 600 L820 330 L1000 190 L1180 330 L1180 600Z" fill="#ffffff" opacity=".7"/><path d="M800 340 L1000 175 L1200 340" fill="none" stroke="#ff9a5a" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>',
         f'<path d="M1000 300 c-20 -30 -70 -20 -60 20 c8 28 60 60 60 60 s52 -32 60 -60 c10 -40 -40 -50 -60 -20z" fill="#ff6b4a"/>',
         f'<g transform="translate(1000,600) scale({380/(c["H"]+40):.3f})">{b}</g>', person]
    save("banners/hero-service.svg", svg(W, H, "".join(B), defs))
    # category images
    for name, pids, c1, c2 in [("cat-water", ["villaem-3-chp-7320l-w", "ais-chpi-7520l-g"], "#e6f1fc", "#cfe3f9"), ("cat-air", ["storm-ap-1516d", "tornado-ap-1520c"], "#e8f6f0", "#d2eee3")]:
        W, H = 800, 500
        g = uid("bg"); defs = lg(g, [(0, c1), (1, c2)], 0, 0, 1, 1); B = [f'<rect width="{W}" height="{H}" fill="url(#{g})"/>', blobs(W, H, ["#ffffff"], 4, .5)]
        for i, pid in enumerate(pids):
            d, b, c = product_group(pid); defs += d
            s = 360 / (c["H"] + 40)
            B.append(f'<g transform="translate({300+i*230},460) scale({s:.3f})">{b}</g>')
        save(f"banners/{name}.svg", svg(W, H, "".join(B), defs))
    # abstract backgrounds
    W, H = 1600, 800
    g = uid("bg"); bl = uid("bl")
    save("banners/special-bg.svg", svg(W, H, f'<rect width="{W}" height="{H}" fill="url(#{g})"/><g filter="url(#{bl})">{blobs(W,H,["#1f5fa8","#2b86d6","#0d2a4f"],8,.6)}</g>' + "".join(f'<rect x="{random.randint(0,W)}" y="{random.randint(0,H)}" width="{s}" height="{s}" rx="6" fill="#bfe9ff" opacity="{random.uniform(.05,.18):.2f}" transform="rotate({random.randint(0,45)} 800 400)"/>' for s in [random.randint(16, 50) for _ in range(40)]),
        lg(g, [(0, "#0b1f3a"), (1, "#123d6e")], 0, 0, 1, 1) + blur(bl, 60)))
    g = uid("bg"); bl = uid("bl")
    save("banners/stats-bg.svg", svg(W, H, f'<rect width="{W}" height="{H}" fill="url(#{g})"/><g filter="url(#{bl})">{blobs(W,H,["#1366c2","#0a3d78","#2aa3e8"],7,.55)}</g>' + "".join(f'<path d="M0 {500+i*40} C400 {420+i*40} 1200 {620+i*40} 1600 {520+i*40}" fill="none" stroke="#5ab8ff" stroke-width="2" opacity="{.25-i*.03:.2f}"/>' for i in range(7)),
        lg(g, [(0, "#071a33"), (1, "#0d3260")], 0, 0, 1, 1) + blur(bl, 70)))
    g = uid("bg"); bl = uid("bl")
    save("banners/consult-bg.svg", svg(W, H, f'<rect width="{W}" height="{H}" fill="url(#{g})"/><g filter="url(#{bl})">{blobs(W,H,["#ffffff","#bcdcfb","#d9ecff"],8,.7)}</g>' + bubbles(W, H, "#6fb3f2", 30),
        lg(g, [(0, "#e7f1fc"), (1, "#d6e8fb")], 0, 0, 1, 1) + blur(bl, 50)))

def cody_figure(x, y, s=1.0):
    return (f'<g transform="translate({x},{y}) scale({s})">'
            '<ellipse cx="0" cy="0" rx="90" ry="14" fill="#000" opacity=".1"/>'
            '<rect x="-40" y="-170" width="32" height="170" rx="14" fill="#2c3e57"/><rect x="8" y="-170" width="32" height="170" rx="14" fill="#2c3e57"/>'
            '<path d="M-62 -330 Q0 -360 62 -330 L56 -160 L-56 -160Z" fill="#0066cc"/>'
            '<rect x="-48" y="-300" width="96" height="10" rx="5" fill="#ffffff" opacity=".6"/>'
            '<path d="M-62 -320 L-96 -210 L-78 -202 L-50 -290Z" fill="#0066cc"/><path d="M62 -320 L110 -230 L94 -220 L52 -290Z" fill="#0066cc"/>'
            '<circle cx="-86" cy="-200" r="14" fill="#f1c9a5"/><circle cx="104" cy="-222" r="14" fill="#f1c9a5"/>'
            '<rect x="80" y="-226" width="90" height="62" rx="10" fill="#ff8a3d"/><rect x="110" y="-238" width="30" height="16" rx="6" fill="none" stroke="#d9661f" stroke-width="6"/>'
            '<circle cx="0" cy="-390" r="48" fill="#f1c9a5"/><path d="M-50 -400 Q-46 -450 0 -452 Q46 -450 50 -400 Q20 -420 -50 -400Z" fill="#2b2b2b"/>'
            '<path d="M-54 -405 Q0 -470 54 -405 L60 -398 L-60 -398Z" fill="#0066cc"/>'
            '<circle cx="-16" cy="-388" r="5" fill="#2b2b2b"/><circle cx="16" cy="-388" r="5" fill="#2b2b2b"/><path d="M-14 -366 Q0 -354 14 -366" stroke="#c0704a" stroke-width="4" fill="none" stroke-linecap="round"/>'
            '</g>')

# =====================================================================
#  TECH, NEWS, PROMO, BENEFIT, BRAND
# =====================================================================
def card_bg(c1, c2, w=800, h=600):
    g = uid("bg")
    return lg(g, [(0, c1), (1, c2)], 0, 0, 1, 1), f'<rect width="{w}" height="{h}" fill="url(#{g})"/>'

def gen_tech():
    W, H = 800, 600
    T = {}
    # RO
    d, bg = card_bg("#e8f3fe", "#cfe5fb")
    body = bg + "".join(f'<path d="M80 {200+i*36} C240 {180+i*36} 560 {220+i*36} 720 {200+i*36}" fill="none" stroke="{["#7aa7d6","#3f7fc4","#1f5fa8","#3f7fc4","#7aa7d6"][i]}" stroke-width="10" stroke-linecap="round" opacity=".85"/>' for i in range(5))
    body += "".join(f'<circle cx="{random.randint(90,700)}" cy="{random.randint(60,170)}" r="{random.randint(6,14)}" fill="{random.choice(["#b08a5a","#7b8794","#d16b6b","#8a9a5b"])}" opacity=".8"/>' for _ in range(22))
    body += "".join(f'<circle cx="{random.randint(90,700)}" cy="{random.randint(410,560)}" r="{random.randint(5,9)}" fill="#3fb3ff" opacity=".85"/>' for _ in range(26))
    T["ro"] = (d, body)
    # UV
    d, bg = card_bg("#1b1440", "#2d1f66"); gg = uid("uv"); d += rg(gg, [(0, "#b28cff", .9), (1, "#7b4dff", 0)])
    body = bg + f'<circle cx="400" cy="330" r="240" fill="url(#{gg})"/>' + '<rect x="330" y="90" width="140" height="150" rx="30" fill="#e7e9ee"/><rect x="380" y="230" width="40" height="40" rx="10" fill="#c3c8d0"/>'
    body += "".join(f'<line x1="400" y1="300" x2="{400+math.cos(a)*230:.0f}" y2="{300+math.sin(a)*230:.0f}" stroke="#c9b3ff" stroke-width="4" stroke-dasharray="10 14" opacity=".7"/>' for a in [math.pi*(0.15+i*0.0875) for i in range(9)])
    T["uv"] = (d, body)
    # antibac
    d, bg = card_bg("#e9f8f3", "#cdeee2")
    body = bg + '<rect x="250" y="160" width="300" height="340" rx="40" fill="#ffffff" stroke="#9fd8c2" stroke-width="6"/><rect x="262" y="300" width="276" height="188" rx="30" fill="#9fdcff" opacity=".55"/>'
    body += '<path d="M400 210 L470 240 L470 310 C470 360 435 390 400 405 C365 390 330 360 330 310 L330 240Z" fill="#20b07a"/><path d="M370 305 L393 328 L435 282" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>'
    T["antibac"] = (d, body)
    # eco
    d, bg = card_bg("#eef8e9", "#d6efcb")
    body = bg + '<path d="M260 430 C220 260 360 140 560 150 C560 340 430 460 260 430Z" fill="#5fb85a"/><path d="M270 420 C340 330 420 260 520 190" stroke="#e8f7e2" stroke-width="10" fill="none" stroke-linecap="round"/>'
    body += '<path d="M600 120 a70 70 0 1 0 60 110 a56 56 0 1 1 -60 -110z" fill="#ffd86b"/>'
    T["eco"] = (d, body)
    # lock
    d, bg = card_bg("#fff1ea", "#ffdccb")
    body = bg + '<rect x="290" y="250" width="220" height="190" rx="30" fill="#ff6b4a"/><path d="M330 250 V200 a70 70 0 0 1 140 0 V250" fill="none" stroke="#ff6b4a" stroke-width="26"/><circle cx="400" cy="330" r="22" fill="#fff"/><rect x="392" y="340" width="16" height="50" rx="8" fill="#fff"/>'
    T["lock"] = (d, body)
    # nsf (generic certification badge, no logo)
    d, bg = card_bg("#eaf2fc", "#d2e2f6")
    star = " ".join(f"{400+math.cos(i*math.pi/12)*(170 if i%2==0 else 150):.0f},{300+math.sin(i*math.pi/12)*(170 if i%2==0 else 150):.0f}" for i in range(24))
    body = bg + f'<polygon points="{star}" fill="#1f5fa8"/><circle cx="400" cy="300" r="120" fill="#ffffff"/><path d="M340 300 L385 345 L465 255" fill="none" stroke="#1f5fa8" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>'
    T["nsf"] = (d, body)
    # ice
    d, bg = card_bg("#e8f7ff", "#c9ebff")
    body = bg + "".join(f'<g transform="translate({x},{y}) rotate({r})"><rect x="-55" y="-55" width="110" height="110" rx="22" fill="#ffffff" opacity=".9" stroke="#a6dcff" stroke-width="4"/><rect x="-35" y="-40" width="30" height="60" rx="10" fill="#e6f6ff"/></g>' for x, y, r in [(310, 330, -12), (470, 300, 10), (400, 420, 4), (540, 430, -8)])
    T["ice"] = (d, body)
    # cody
    d, bg = card_bg("#fff5ea", "#ffe4c9")
    body = bg + '<path d="M450 520 L450 300 L600 190 L750 300 L750 520Z" fill="#ffffff" opacity=".8"/><path d="M430 310 L600 175 L770 310" fill="none" stroke="#ff9a5a" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>' + cody_figure(280, 560, 1.0)
    T["cody"] = (d, body)
    # hepa
    d, bg = card_bg("#eef4fb", "#d8e5f4")
    body = bg + '<rect x="200" y="130" width="400" height="340" rx="24" fill="#ffffff" stroke="#c4d3e4" stroke-width="6"/>' + "".join(f'<path d="M{220+i*30} 150 L{235+i*30} 450 L{250+i*30} 150" fill="none" stroke="#c9d6e6" stroke-width="5"/>' for i in range(12))
    body += "".join(f'<circle cx="{random.randint(60,180)}" cy="{random.randint(140,460)}" r="{random.randint(4,10)}" fill="#a08c6a" opacity=".6"/>' for _ in range(16))
    body += "".join(f'<circle cx="{random.randint(630,760)}" cy="{random.randint(150,450)}" r="6" fill="#5ab8ff" opacity=".7"/>' for _ in range(10))
    T["hepa"] = (d, body)
    # sensor
    d, bg = card_bg("#ecf9f5", "#d3f0e6")
    body = bg + '<circle cx="400" cy="320" r="40" fill="#20b07a"/>' + "".join(f'<path d="M{400-r} 320 A{r} {r} 0 0 1 {400+r} 320" fill="none" stroke="#20b07a" stroke-width="8" opacity="{1-i*0.25:.2f}" stroke-linecap="round"/>' for i, r in enumerate([90, 150, 210]))
    body += "".join(f'<circle cx="{random.randint(120,680)}" cy="{random.randint(380,540)}" r="{random.randint(4,9)}" fill="#8b7a5a" opacity=".5"/>' for _ in range(20))
    T["sensor"] = (d, body)
    # airflow
    d, bg = card_bg("#eaf6ff", "#d2eafd")
    body = bg + "".join(f'<path d="M{120} {180+i*70} C300 {120+i*70} 500 {240+i*70} 690 {170+i*70}" fill="none" stroke="#3fa8f0" stroke-width="10" stroke-linecap="round" opacity="{0.9-i*0.15:.2f}"/><path d="M{690} {170+i*70} l-26 -14 m26 14 l-22 20" stroke="#3fa8f0" stroke-width="10" stroke-linecap="round" opacity="{0.9-i*0.15:.2f}"/>' for i in range(5))
    T["airflow"] = (d, body)
    # dc motor
    d, bg = card_bg("#eef1f6", "#d9dfe9")
    body = bg + '<circle cx="400" cy="300" r="170" fill="#ffffff" stroke="#c2ccda" stroke-width="8"/>' + "".join(f'<path d="M400 300 C{400+math.cos(a)*60:.0f} {300+math.sin(a)*60:.0f} {400+math.cos(a+0.6)*150:.0f} {300+math.sin(a+0.6)*150:.0f} {400+math.cos(a+0.2)*150:.0f} {300+math.sin(a+0.2)*150:.0f}Z" fill="#3f7fc4" opacity=".85"/>' for a in [i * 2 * math.pi / 5 for i in range(5)]) + '<circle cx="400" cy="300" r="30" fill="#1f2937"/>'
    T["dc"] = (d, body)
    # plasma
    d, bg = card_bg("#140f33", "#271a5c"); gg = uid("pl"); d += rg(gg, [(0, "#7cf3ff", .9), (1, "#7cf3ff", 0)])
    body = bg + f'<circle cx="400" cy="300" r="200" fill="url(#{gg})" opacity=".6"/>' + "".join(f'<circle cx="{random.randint(150,650)}" cy="{random.randint(80,520)}" r="{random.randint(3,8)}" fill="{random.choice(["#7cf3ff","#c6a8ff","#ffffff"])}" opacity="{random.uniform(.4,.95):.2f}"/>' for _ in range(60))
    body += '<text x="400" y="320" text-anchor="middle" font-family="Arial,sans-serif" font-size="64" font-weight="700" fill="#ffffff" opacity=".9">− ion</text>'
    T["plasma"] = (d, body)
    for k, (d, body) in T.items():
        save(f"tech/{k}.svg", svg(W, H, body, d))

def gen_news():
    W, H = 1200, 675
    specs = [
        ("n1", "#e6f2fd", "#cfe3f9", "ro"), ("n2", "#e9f7f1", "#d1eee2", "air"), ("n3", "#fff4e8", "#ffe2c4", "rent"),
        ("n4", "#eef2f8", "#d9e2ef", "filter"), ("n5", "#f0f0f3", "#dcdde3", "dust"), ("n6", "#fff1ea", "#ffdccb", "cody"),
    ]
    for name, c1, c2, kind in specs:
        g = uid("bg"); bl = uid("bl")
        defs = lg(g, [(0, c1), (1, c2)], 0, 0, 1, 1) + blur(bl, 40)
        B = [f'<rect width="{W}" height="{H}" fill="url(#{g})"/>', f'<g filter="url(#{bl})">{blobs(W, H, ["#ffffff"], 5, .6)}</g>']
        if kind == "ro":
            d, b, c = product_group("neo-plus-chp-264l"); defs += d
            B.append(f'<g transform="translate(820,620) scale({500/(c["H"]+40):.3f})">{b}</g>')
            B.append("".join(f'<path d="M120 {200+i*60} C300 {170+i*60} 460 {230+i*60} 600 {200+i*60}" fill="none" stroke="#3f7fc4" stroke-width="12" stroke-linecap="round" opacity="{.9-i*.15:.2f}"/>' for i in range(5)))
        elif kind == "air":
            for i, pid in enumerate(["classic-ap-1018f", "storm-ap-1516d", "platform-600-ap-2318d", "giant-ap-3018b"]):
                d, b, c = product_group(pid); defs += d
                s = (300 + i * 50) / (c["H"] + 40)
                B.append(f'<g transform="translate({220+i*260},620) scale({s:.3f})">{b}</g>')
        elif kind == "rent":
            B.append('<rect x="150" y="150" width="380" height="400" rx="30" fill="#ffffff"/>' + "".join(f'<rect x="{190+(i%7)*48}" y="{240+(i//7)*56}" width="36" height="40" rx="8" fill="{"#ff9a5a" if i in (3,10,17) else "#f3e6da"}"/>' for i in range(35)) + '<rect x="150" y="150" width="380" height="70" rx="30" fill="#ff8a3d"/>')
            d, b, c = product_group("villaem-3-chp-7320l-w"); defs += d
            B.append(f'<g transform="translate(860,620) scale({480/(c["H"]+40):.3f})">{b}</g>')
        elif kind == "filter":
            for i, col in enumerate(["#d9c7a6", "#3a4352", "#2f7fd1", "#7c8a9a", "#7fcf9a"]):
                cg = uid("cy"); defs += lg(cg, [(0, shade(col, -.15)), (.35, shade(col, .35)), (1, shade(col, -.25))], 0, 0, 1, 0)
                B.append(f'<rect x="{220+i*160}" y="160" width="100" height="380" rx="50" fill="url(#{cg})"/><rect x="{212+i*160}" y="140" width="116" height="40" rx="12" fill="#ffffff"/>')
        elif kind == "dust":
            B.append("".join(f'<circle cx="{random.randint(0,W)}" cy="{random.randint(0,H)}" r="{random.randint(3,14)}" fill="#8a7d68" opacity="{random.uniform(.15,.5):.2f}"/>' for _ in range(120)))
            d, b, c = product_group("tornado-ap-1520c"); defs += d
            B.append(f'<circle cx="760" cy="380" r="250" fill="#ffffff" opacity=".7"/><g transform="translate(760,620) scale({460/(c["H"]+40):.3f})">{b}</g>')
        elif kind == "cody":
            B.append('<path d="M640 600 L640 330 L820 190 L1000 330 L1000 600Z" fill="#ffffff" opacity=".85"/><path d="M620 340 L820 175 L1020 340" fill="none" stroke="#ff9a5a" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>')
            B.append(cody_figure(420, 630, 1.15))
        save(f"news/{name}.svg", svg(W, H, "".join(B), defs))

def gen_promo():
    W, H = 1200, 600
    items = [("p1", "#0b2545", "#1a4a80", "villaem-3-chp-7320l-g", "#ffd166"), ("p2", "#ff8a3d", "#ffb067", None, "#ffffff"), ("p3", "#0f6b5a", "#22a586", "storm-ap-1516d", "#d9fff3")]
    for name, c1, c2, pid, acc in items:
        g, bl = uid("bg"), uid("bl")
        defs = lg(g, [(0, c1), (1, c2)], 0, 0, 1, 1) + blur(bl, 40)
        B = [f'<rect width="{W}" height="{H}" fill="url(#{g})"/>', f'<g filter="url(#{bl})">{blobs(W, H, ["#ffffff"], 4, .18)}</g>']
        B.append("".join(f'<circle cx="{random.randint(0,600)}" cy="{random.randint(0,H)}" r="{random.randint(3,9)}" fill="{acc}" opacity="{random.uniform(.2,.6):.2f}"/>' for _ in range(30)))
        if pid:
            d, b, c = product_group(pid); defs += d
            B.append(f'<circle cx="860" cy="320" r="230" fill="#ffffff" opacity=".12"/><g transform="translate(860,560) scale({430/(c["H"]+40):.3f})">{b}</g>')
        else:
            B.append(cody_figure(860, 580, 1.0))
        save(f"promo/{name}.svg", svg(W, H, "".join(B), defs))

def gen_benefit():
    W, H = 600, 420
    def base(c1, c2):
        g = uid("bg")
        return lg(g, [(0, c1), (1, c2)], 0, 0, 1, 1), f'<rect width="{W}" height="{H}" fill="url(#{g})"/>'
    d, b = base("#e6f1fd", "#cde2fa")
    b += "".join(f'<ellipse cx="300" cy="{300-i*26}" rx="110" ry="26" fill="#ffc94d" stroke="#e0a82e" stroke-width="4"/>' for i in range(5))
    b += '<path d="M470 120 V260 M430 220 L470 262 L510 220" stroke="#0066cc" stroke-width="20" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    save("benefit/b1.svg", svg(W, H, b, d))
    d, b = base("#fff1e6", "#ffdcc4")
    b += '<rect x="190" y="190" width="220" height="160" rx="14" fill="#ff6b4a"/><rect x="170" y="150" width="260" height="60" rx="12" fill="#ff8a6b"/><rect x="285" y="150" width="30" height="200" fill="#ffd166"/>'
    b += '<path d="M300 150 C250 80 200 120 240 150Z M300 150 C350 80 400 120 360 150Z" fill="#ffd166"/><path d="M480 110 V200 M435 155 H525" stroke="#0066cc" stroke-width="20" stroke-linecap="round"/>'
    save("benefit/b2.svg", svg(W, H, b, d))
    d, b = base("#eaf8f2", "#cfeedf")
    b += '<circle cx="290" cy="230" r="120" fill="#ffd166"/><circle cx="250" cy="200" r="12" fill="#3b2f1a"/><circle cx="330" cy="200" r="12" fill="#3b2f1a"/><path d="M235 260 Q290 310 345 260" stroke="#3b2f1a" stroke-width="12" fill="none" stroke-linecap="round"/>'
    b += '<path d="M480 280 V140 M440 180 L480 138 L520 180" stroke="#0066cc" stroke-width="20" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    save("benefit/b3.svg", svg(W, H, b, d))

def gen_brand():
    # favicon / mark: water drop + leaf ring
    mark = ('<path d="M32 6 C32 6 12 28 12 40 a20 20 0 0 0 40 0 C52 28 32 6 32 6Z" fill="#0066cc"/>'
            '<path d="M24 40 a8 8 0 0 0 8 8" stroke="#ffffff" stroke-width="4" fill="none" stroke-linecap="round"/>')
    save("brand/favicon.svg", svg(64, 64, mark))
    save("brand/mark.svg", svg(64, 64, mark))
    # consultant avatar
    g = uid("bg")
    body = (f'<rect width="240" height="240" rx="120" fill="url(#{g})"/>'
            '<path d="M40 240 C50 170 190 170 200 240Z" fill="#0066cc"/><path d="M100 180 L120 205 L140 180Z" fill="#ffffff"/>'
            '<circle cx="120" cy="112" r="46" fill="#f1c9a5"/><path d="M72 108 Q74 56 120 56 Q166 56 168 108 Q150 80 120 84 Q90 84 72 108Z" fill="#2b2b2b"/>'
            '<path d="M70 112 a50 50 0 0 1 100 0" fill="none" stroke="#1f2937" stroke-width="7"/><rect x="62" y="104" width="16" height="28" rx="7" fill="#1f2937"/><path d="M78 130 Q86 160 112 158" fill="none" stroke="#1f2937" stroke-width="5"/>'
            '<circle cx="104" cy="114" r="5" fill="#2b2b2b"/><circle cx="136" cy="114" r="5" fill="#2b2b2b"/><path d="M106 134 Q120 144 134 134" stroke="#c0704a" stroke-width="4" fill="none" stroke-linecap="round"/>')
    save("brand/consultant.svg", svg(240, 240, body, lg(g, [(0, "#e6f1fd"), (1, "#cfe3f9")])))
    # OG home
    W, H = 1200, 630
    g, bl = uid("bg"), uid("bl")
    defs = lg(g, [(0, "#eaf3fd"), (1, "#cfe3f9")], 0, 0, 1, 1) + blur(bl, 40)
    B = [f'<rect width="{W}" height="{H}" fill="url(#{g})"/>', f'<g filter="url(#{bl})">{blobs(W, H, ["#ffffff"], 5, .6)}</g>']
    for i, pid in enumerate(["villaem-3-chp-7320l-w", "ais-chpi-7520l-g", "storm-ap-1516d"]):
        d, b, c = product_group(pid); defs += d
        B.append(f'<g transform="translate({700+i*190},590) scale({400/(c["H"]+40):.3f})">{b}</g>')
    B.append('<g transform="translate(70,150) scale(1.6)">' + mark + '</g>')
    B.append('<text x="70" y="330" font-family="DejaVu Sans,Arial,sans-serif" font-size="64" font-weight="700" fill="#0b2545">Coway Mall</text>'
             '<text x="72" y="390" font-family="DejaVu Sans,Arial,sans-serif" font-size="30" fill="#33507a">Máy lọc nước &amp; không khí</text>'
             '<text x="72" y="432" font-family="DejaVu Sans,Arial,sans-serif" font-size="30" fill="#33507a">chính hãng Hàn Quốc</text>')
    save("og/home.svg", svg(W, H, "".join(B), defs))
    # OG per product
    for pid in P:
        d, b, c = product_group(pid)
        g, bl = uid("bg"), uid("bl")
        defs = d + lg(g, [(0, "#f4f8fd"), (1, "#dce9f8")], 0, 0, 1, 1) + blur(bl, 40)
        B = [f'<rect width="{W}" height="{H}" fill="url(#{g})"/>', f'<g filter="url(#{bl})">{blobs(W, H, ["#ffffff"], 4, .7)}</g>',
             f'<g transform="translate(600,600) scale({540/(c["H"]+40):.3f})">{b}</g>']
        save(f"og/{pid}.svg", svg(W, H, "".join(B), defs))

if __name__ == "__main__":
    for pid in P:
        gen_main(pid); gen_scene(pid); gen_detail(pid); gen_filter(pid)
    gen_banners(); gen_tech(); gen_news(); gen_promo(); gen_benefit(); gen_brand()
    n = sum(len(f) for _, _, f in os.walk(ROOT))
    print("generated", n, "files")
