"""スプライト取り込みコア（Python 版。依存は Pillow のみ）

Tokyo Car Thief のアセットパイプライン scripts/lib/sprite_stack_pipeline.mjs・sprite_cook_slicer.mjs・
sprite_source.mjs の該当関数を、同じ結果になるよう 1 関数ずつ移植したもの（Node 版 sprite_core.mjs と同じ処理）。
JavaScript の Math.round（0.5 は +∞ 方向）・Math.trunc・numpy.rint 互換の丸めも合わせている。
移植元が変わったらリポジトリで verify_parity.mjs --python <python> を実行して食い違いを確認する。

キャンバスは Canvas(width, height, data: bytearray RGBA)。
"""
from __future__ import annotations

import math
from typing import Callable

from PIL import Image


# ---------------------------------------------------------------- 基本
def js_round(v: float) -> int:
    """JavaScript の Math.round"""
    return math.floor(v + 0.5)


def js_trunc(v: float) -> int:
    """JavaScript の Math.trunc"""
    return int(v)


class Canvas:
    __slots__ = ('width', 'height', 'data')

    def __init__(self, width: int, height: int, data: bytearray | None = None):
        self.width = width
        self.height = height
        self.data = data if data is not None else bytearray(width * height * 4)


def create_canvas(width: int, height: int) -> Canvas:
    return Canvas(width, height)


def set_pixel(c: Canvas, x, y, rgba) -> None:
    ix = math.floor(x)
    iy = math.floor(y)
    if ix < 0 or iy < 0 or ix >= c.width or iy >= c.height:
        return
    i = (iy * c.width + ix) * 4
    d = c.data
    d[i] = int(rgba[0]) & 255
    d[i + 1] = int(rgba[1]) & 255
    d[i + 2] = int(rgba[2]) & 255
    d[i + 3] = int(rgba[3]) & 255


def get_pixel(c: Canvas, x, y) -> list:
    ix = math.floor(x)
    iy = math.floor(y)
    if ix < 0 or iy < 0 or ix >= c.width or iy >= c.height:
        return [0, 0, 0, 0]
    i = (iy * c.width + ix) * 4
    d = c.data
    return [d[i], d[i + 1], d[i + 2], d[i + 3]]


def fill_rect(c: Canvas, x, y, w, h, rgba) -> None:
    x0 = max(0, math.floor(x))
    y0 = max(0, math.floor(y))
    x1 = min(c.width, math.floor(x + w))
    y1 = min(c.height, math.floor(y + h))
    for py in range(y0, y1):
        for px in range(x0, x1):
            set_pixel(c, px, py, rgba)


def copy_canvas(c: Canvas) -> Canvas:
    return Canvas(c.width, c.height, bytearray(c.data))


def read_png(path: str) -> Canvas:
    """画像の読み込み（PNG 以外も Pillow が読める形式なら可）"""
    im = Image.open(path).convert('RGBA')
    return Canvas(im.width, im.height, bytearray(im.tobytes()))


def write_png(path: str, c: Canvas) -> None:
    import os
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    Image.frombytes('RGBA', (c.width, c.height), bytes(c.data)).save(path)


# ---------------------------------------------------------------- sprite_stack_pipeline.mjs（抜粋）
def measure_opaque_bounds(c: Canvas, region=None):
    if region is None:
        region = {'x': 0, 'y': 0, 'width': c.width, 'height': c.height}
    min_x = min_y = math.inf
    max_x = max_y = -1
    for y in range(region['y'], region['y'] + region['height']):
        for x in range(region['x'], region['x'] + region['width']):
            if get_pixel(c, x, y)[3] < 128:
                continue
            min_x = min(min_x, x)
            min_y = min(min_y, y)
            max_x = max(max_x, x)
            max_y = max(max_y, y)
    if max_x < 0:
        return None
    return {'x': min_x, 'y': min_y, 'width': max_x - min_x + 1, 'height': max_y - min_y + 1}


def crop_canvas(c: Canvas, rect) -> Canvas:
    out = create_canvas(rect['width'], rect['height'])
    for y in range(rect['height']):
        for x in range(rect['width']):
            set_pixel(out, x, y, get_pixel(c, rect['x'] + x, rect['y'] + y))
    return out


FOUR_VIEW_LAYOUT = [
    {'name': 'top', 'col': 0, 'row': 0},
    {'name': 'side', 'col': 1, 'row': 0},
    {'name': 'front', 'col': 0, 'row': 1},
    {'name': 'back', 'col': 1, 'row': 1},
]


def measure_four_view_rects(sheet: Canvas) -> dict:
    if sheet.width % 2 != 0 or sheet.height % 2 != 0:
        raise ValueError(f'4面図シートの幅・高さは偶数である必要があります: {sheet.width}x{sheet.height}')
    cw = sheet.width // 2
    ch = sheet.height // 2
    rects = {}
    for q in FOUR_VIEW_LAYOUT:
        b = measure_opaque_bounds(sheet, {'x': q['col'] * cw, 'y': q['row'] * ch, 'width': cw, 'height': ch})
        if b is None:
            raise ValueError(f"4面図シートの {q['name']} 象限に不透明ピクセルがありません")
        rects[q['name']] = b
    return rects


def split_four_view_sheet(sheet: Canvas) -> dict:
    rects = measure_four_view_rects(sheet)
    return {q['name']: crop_canvas(sheet, rects[q['name']]) for q in FOUR_VIEW_LAYOUT}


def resize_nearest(c: Canvas, width: int, height: int) -> Canvas:
    out = create_canvas(width, height)
    for y in range(height):
        sy = math.floor(((y + 0.5) * c.height) / height)
        for x in range(width):
            set_pixel(out, x, y, get_pixel(c, math.floor(((x + 0.5) * c.width) / width), sy))
    return out


def fit_views_to_top(views: dict) -> dict:
    W = views['top'].width
    L = views['top'].height
    H = max(1, js_round((views['side'].height * L) / views['side'].width))
    return {
        'top': views['top'],
        'side': resize_nearest(views['side'], L, H),
        'front': resize_nearest(views['front'], W, H),
        'back': resize_nearest(views['back'], W, H),
    }


def bake_ui_icon_from_slices(sheet: Canvas, slice_w: int, slice_h: int, slice_count: int, out_size: int = 32, angle_rad: float = -math.pi / 5) -> Canvas:
    raw = create_canvas(out_size, out_size)
    cx = out_size / 2
    cy = out_size / 2 + math.floor(slice_count * 0.35)
    squash = 0.75
    spacing = 1.0
    max_dim = max(slice_w, slice_h)
    scale = (out_size - 8) / max_dim if max_dim > out_size - 6 else 1.0
    cos_a = math.cos(angle_rad)
    sin_a = math.sin(angle_rad)
    for z in range(slice_count):
        ox = z * slice_w
        lift_y = js_round(z * spacing * scale)
        for dy in range(out_size):
            for dx in range(out_size):
                sx = dx - cx
                sy = (dy - (cy - lift_y)) / squash
                lx = (sx * cos_a + sy * sin_a) / scale + slice_w / 2
                ly = (-sx * sin_a + sy * cos_a) / scale + slice_h / 2
                ix = math.floor(lx)
                iy = math.floor(ly)
                if 0 <= ix < slice_w and 0 <= iy < slice_h:
                    px = get_pixel(sheet, ox + ix, iy)
                    if px[3] >= 128:
                        set_pixel(raw, dx, dy, px)
    outlined = copy_canvas(raw)
    col = [9, 9, 11, 255]
    for y in range(out_size):
        for x in range(out_size):
            if get_pixel(raw, x, y)[3] >= 128:
                continue
            for ddx, ddy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if get_pixel(raw, x + ddx, y + ddy)[3] >= 128:
                    set_pixel(outlined, x, y, col)
                    break
    return outlined


# ---------------------------------------------------------------- sprite_cook_slicer.mjs
SHADOW_RGBA = [186, 198, 212, 255]
OUTLINE_RGBA = [24, 28, 36, 255]


def rint(v: float) -> int:
    """偶数丸め (numpy.rint 互換)"""
    f = math.floor(v)
    d = v - f
    if d > 0.5:
        return f + 1
    if d < 0.5:
        return f
    return f if f % 2 == 0 else f + 1


def opaque(c: Canvas, x, y) -> bool:
    return get_pixel(c, x, y)[3] > 0


def remove_background(c: Canvas, tol: int = 28) -> Canvas:
    w, h = c.width, c.height
    out = copy_canvas(c)
    transparent = sum(1 for i in range(3, len(c.data), 4) if c.data[i] < 128)
    if transparent / (w * h) > 0.05:
        for i in range(3, len(out.data), 4):
            out.data[i] = 255 if out.data[i] >= 128 else 0
        return out
    corners = [get_pixel(c, 0, 0), get_pixel(c, w - 1, 0), get_pixel(c, 0, h - 1), get_pixel(c, w - 1, h - 1)]
    bg = []
    for ch in range(3):
        v = sorted(p[ch] for p in corners)
        bg.append((v[1] + v[2]) / 2)

    def close(x, y):
        p = get_pixel(c, x, y)
        return max(abs(p[0] - bg[0]), abs(p[1] - bg[1]), abs(p[2] - bg[2])) <= tol

    mask = bytearray(w * h)
    queue = []

    def push(x, y):
        if x < 0 or y < 0 or x >= w or y >= h or mask[y * w + x] or not close(x, y):
            return
        mask[y * w + x] = 1
        queue.append((x, y))

    for x in range(w):
        push(x, 0)
        push(x, h - 1)
    for y in range(h):
        push(0, y)
        push(w - 1, y)
    i = 0
    while i < len(queue):
        x, y = queue[i]
        i += 1
        push(x + 1, y)
        push(x - 1, y)
        push(x, y + 1)
        push(x, y - 1)
    for i in range(w * h):
        out.data[i * 4 + 3] = 0 if mask[i] else 255
    return out


DIRS8 = [(0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, 1), (1, -1), (-1, -1)]


def strip_dark_outline(view: Canvas, dark: int = 70) -> Canvas:
    if dark <= 0:
        return view
    w, h = view.width, view.height
    line = bytearray(w * h)
    for y in range(h):
        for x in range(w):
            if not opaque(view, x, y):
                continue
            edge = any(not opaque(view, x + dx, y + dy) for dx, dy in DIRS8)
            p = get_pixel(view, x, y)
            if edge and (p[0] + p[1] + p[2]) / 3 < dark:
                line[y * w + x] = 1
    out = copy_canvas(view)
    for y in range(h):
        for x in range(w):
            if not line[y * w + x]:
                continue
            for dx, dy in DIRS8:
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and opaque(view, nx, ny) and not line[ny * w + nx]:
                    set_pixel(out, x, y, get_pixel(view, nx, ny))
                    break
    return out


def edge_row(view: Canvas, row: int, length: int):
    first = last = -1
    for x in range(view.width):
        if opaque(view, x, row):
            if first < 0:
                first = x
            last = x
    if first < 0:
        return None
    return [get_pixel(view, min(max(i, first), last), row)[:3] for i in range(length)]


def mirror_x(view: Canvas) -> Canvas:
    out = create_canvas(view.width, view.height)
    for y in range(view.height):
        for x in range(view.width):
            set_pixel(out, x, y, get_pixel(view, view.width - 1 - x, y))
    return out


def face_distances(occ, L, W):
    face = bytearray(L * W)
    depth = [0] * (L * W)
    for y in range(L):
        for x in range(W):
            if not occ[y * W + x]:
                continue
            left = 1
            while x - left >= 0 and occ[y * W + x - left]:
                left += 1
            right = 1
            while x + right < W and occ[y * W + x + right]:
                right += 1
            back = 1
            while y - back >= 0 and occ[(y - back) * W + x]:
                back += 1
            front = 1
            while y + front < L and occ[(y + front) * W + x]:
                front += 1
            d = [left, right, back, front]
            f = 0
            for i in range(1, 4):
                if d[i] < d[f]:
                    f = i
            face[y * W + x] = f
            depth[y * W + x] = d[f]
    return face, depth


def carve_slices(views: dict, shade: float = 0.2) -> dict:
    top = views['top']
    W, L = top.width, top.height
    side = views['side']
    H = side.height
    front = views['front']
    back = mirror_x(views['back'])

    occ = []
    for z in range(H):
        r = H - 1 - z
        o = bytearray(L * W)
        for y in range(L):
            if not opaque(side, L - 1 - y, r):
                continue
            for x in range(W):
                if opaque(top, x, y) and (opaque(front, x, r) or opaque(back, x, r)):
                    o[y * W + x] = 1
        occ.append(o)

    sheet = create_canvas(W * H, L)
    covered = bytearray(L * W)
    for z in range(H - 1, -1, -1):
        r = H - 1 - z
        o = occ[z]
        above = bytes(covered)
        for i in range(len(o)):
            covered[i] |= o[i]
        if not any(o):
            continue
        face, depth = face_distances(o, L, W)
        side_row = edge_row(side, r, L)
        if side_row is not None:
            side_row.reverse()
        back_row = edge_row(back, r, W)
        front_row = edge_row(front, r, W)
        factor = 1 - shade * (1 - z / max(H - 1, 1)) - shade * 0.4
        for y in range(L):
            for x in range(W):
                i = y * W + x
                if not o[i]:
                    continue
                near_above = False
                for dy in range(-2, 3):
                    if near_above:
                        break
                    for dx in range(-2, 3):
                        ny, nx = y + dy, x + dx
                        if 0 <= ny < L and 0 <= nx < W and above[ny * W + nx]:
                            near_above = True
                            break
                steep = (not above[i]) and depth[i] <= 2 and near_above
                if not above[i] and not steep:
                    rgb = get_pixel(top, x, y)[:3]
                elif above[i] and depth[i] > 2 and z + 1 < H and get_pixel(sheet, (z + 1) * W + x, y)[3] > 0:
                    rgb = get_pixel(sheet, (z + 1) * W + x, y)[:3]
                else:
                    f = face[i]
                    if f < 2 and side_row:
                        rgb = side_row[y]
                    elif f == 2 and back_row:
                        rgb = back_row[x]
                    elif f == 3 and front_row:
                        rgb = front_row[x]
                    else:
                        rgb = get_pixel(top, x, y)[:3]
                if shade and (above[i] or steep) and depth[i] <= 2:
                    rgb = [min(255, max(0, js_trunc(c * factor))) for c in rgb]
                set_pixel(sheet, z * W + x, y, [rgb[0], rgb[1], rgb[2], 255])
    return {'sheet': sheet, 'sliceW': W, 'sliceH': L, 'sliceCount': H}


def slice_mask(slices: dict, z: int) -> bytearray:
    sheet, w, h = slices['sheet'], slices['sliceW'], slices['sliceH']
    m = bytearray(w * h)
    for y in range(h):
        for x in range(w):
            m[y * w + x] = 1 if get_pixel(sheet, z * w + x, y)[3] > 0 else 0
    return m


def has_thin_part(m, w, h) -> bool:
    block = bytearray(w * h)
    for y in range(h - 1):
        for x in range(w - 1):
            if m[y * w + x] and m[y * w + x + 1] and m[(y + 1) * w + x] and m[(y + 1) * w + x + 1]:
                block[y * w + x] = block[y * w + x + 1] = block[(y + 1) * w + x] = block[(y + 1) * w + x + 1] = 1
    seen = bytearray(w * h)
    for start in range(w * h):
        if not m[start] or seen[start]:
            continue
        stack = [start]
        seen[start] = 1
        solid = False
        while stack:
            i = stack.pop()
            if block[i]:
                solid = True
            x = i % w
            y = (i - x) // w
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                j = ny * w + nx
                if 0 <= nx < w and 0 <= ny < h and m[j] and not seen[j]:
                    seen[j] = 1
                    stack.append(j)
        if not solid:
            return True
    return False


def find_thin_runs(slices: dict, min_run: int = 3) -> list:
    thin = [has_thin_part(slice_mask(slices, z), slices['sliceW'], slices['sliceH']) for z in range(slices['sliceCount'])]
    runs = []
    start = -1
    thin.append(False)
    for z, t in enumerate(thin):
        if t and start < 0:
            start = z
        elif not t and start >= 0:
            if z - start >= min_run:
                runs.append([start, z - 1])
            start = -1
    return runs


def _blit_rotated(target: Canvas, sample: Callable, cx, base_y, squash, ca, sa, w, h) -> None:
    hw = (w - 1) * 0.5
    hh = (h - 1) * 0.5
    for yy in range(target.height):
        dy = (yy - base_y) / squash
        for xx in range(target.width):
            dx = xx - cx
            sx = rint(dx * ca + dy * sa + hw)
            sy = rint(-dx * sa + dy * ca + hh)
            if sx < 0 or sy < 0 or sx >= w or sy >= h:
                continue
            px = sample(sx, sy)
            if px:
                set_pixel(target, xx, yy, px)


def render_stack_image(slices: dict, angle_deg: float, squash: float = 0.75, spacing: float = 1, shadow: bool = True, outline: bool = True) -> Canvas:
    w, h, n, sheet = slices['sliceW'], slices['sliceH'], slices['sliceCount'], slices['sheet']
    diag = math.ceil(math.hypot(w, h)) + 8
    lift_max = math.ceil((n - 1) * spacing)
    cw = diag + 12
    ch = math.ceil(diag * squash) + lift_max + 16
    cx = math.floor(cw / 2)
    base_y = ch - math.ceil((diag * squash) / 2) - 6
    rad = (angle_deg * math.pi) / 180
    ca, sa = math.cos(rad), math.sin(rad)
    canvas = create_canvas(cw, ch)
    if shadow:
        foot = bytearray(w * h)
        for z in range(n):
            m = slice_mask(slices, z)
            for i in range(len(m)):
                foot[i] |= m[i]
        _blit_rotated(canvas, lambda x, y: SHADOW_RGBA if foot[y * w + x] else None, cx + 2, base_y + 3, squash, ca, sa, w, h)
    body = create_canvas(cw, ch)
    for z in range(n):
        lift = js_round(z * spacing)

        def sample(x, y, z=z):
            p = get_pixel(sheet, z * w + x, y)
            return p if p[3] > 0 else None

        _blit_rotated(body, sample, cx, base_y - lift, squash, ca, sa, w, h)
    if outline:
        for y in range(ch):
            for x in range(cw):
                if opaque(body, x, y):
                    continue
                if opaque(body, x - 1, y) or opaque(body, x + 1, y) or opaque(body, x, y - 1) or opaque(body, x, y + 1):
                    set_pixel(canvas, x, y, OUTLINE_RGBA)
    for y in range(ch):
        for x in range(cw):
            p = get_pixel(body, x, y)
            if p[3] > 0:
                set_pixel(canvas, x, y, p)
    return canvas


# ---------------------------------------------------------------- sprite_source.mjs（抜粋）
SLICERS = ['legacy', 'cook']


def _is_positive(v) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) and v > 0


def _is_int(v) -> bool:
    if isinstance(v, bool):
        return False
    return isinstance(v, int) or (isinstance(v, float) and v.is_integer())


def resolve_frame(frame):
    if frame is None:
        return None
    sw, sh, sc = frame.get('sliceW'), frame.get('sliceH'), frame.get('sliceCount')
    zo = frame.get('zOffset')
    zo = 0 if zo is None else zo
    if not all(_is_int(v) and v > 0 for v in (sw, sh, sc)) or not _is_int(zo) or zo < 0:
        raise ValueError(f'sprite.frame が不正です: {frame}')
    return {'sliceW': int(sw), 'sliceH': int(sh), 'sliceCount': int(sc), 'zOffset': int(zo)}


def resolve_display(display):
    if display is None:
        return None
    allowed = ['widthMeters', 'lengthMeters', 'heightMeters']
    if len(display) == 0 or any(k not in allowed or not _is_positive(v) for k, v in display.items()):
        raise ValueError(f'display が不正です（widthMeters / lengthMeters / heightMeters に正の数を指定）: {display}')
    return dict(display)


def resolve_sprite_config(category: str, json_obj) -> dict:
    sprite = (json_obj or {}).get('sprite') or {}
    slicer = sprite.get('slicer')
    if slicer is None:
        slicer = 'cook'
    if slicer not in SLICERS:
        raise ValueError(f"sprite.slicer は {' / '.join(SLICERS)} のいずれかです: {slicer}")
    return {
        'category': category,
        'slicer': slicer,
        'shade': 0.2 if sprite.get('shade') is None else sprite.get('shade'),
        'frame': resolve_frame(sprite.get('frame')),
        'generateDamaged': bool(sprite.get('generateDamaged')),
        'bakeUiIcon': bool(sprite.get('bakeUiIcon')),
        'hasOutline': bool(sprite.get('hasOutline')),
        'display': resolve_display((json_obj or {}).get('display')),
        'credit': (json_obj or {}).get('credit'),
    }


def place_slices_in_frame(slices: dict, frame: dict) -> dict:
    if slices['sliceW'] > frame['sliceW'] or slices['sliceH'] > frame['sliceH'] or slices['sliceCount'] + frame['zOffset'] > frame['sliceCount']:
        raise ValueError(
            f"立体 {slices['sliceW']}x{slices['sliceH']}x{slices['sliceCount']} が描画枠 frame "
            f"{frame['sliceW']}x{frame['sliceH']}x{frame['sliceCount']} (zOffset {frame['zOffset']}) に収まりません")
    pad_x = (frame['sliceW'] - slices['sliceW']) // 2
    pad_y = (frame['sliceH'] - slices['sliceH']) // 2
    out = create_canvas(frame['sliceW'] * frame['sliceCount'], frame['sliceH'])
    for z in range(slices['sliceCount']):
        for y in range(slices['sliceH']):
            for x in range(slices['sliceW']):
                px = get_pixel(slices['sheet'], z * slices['sliceW'] + x, y)
                if px[3] > 0:
                    set_pixel(out, (z + frame['zOffset']) * frame['sliceW'] + pad_x + x, pad_y + y, px)
    return {'sheet': out, 'sliceW': frame['sliceW'], 'sliceH': frame['sliceH'], 'sliceCount': frame['sliceCount']}


def carve_raw_slices(sheet: Canvas, config: dict):
    if config['slicer'] == 'legacy':
        # legacy は blueprint から書き出したソース専用（スキルでは扱わない。リポジトリの npm run assets:generate で取り込む）
        raise ValueError('sprite.slicer "legacy" はスキルでは扱いません（新規ソースは cook）')
    opaque_sheet = remove_background(sheet)
    rects = measure_four_view_rects(opaque_sheet)
    views = fit_views_to_top(split_four_view_sheet(opaque_sheet))
    clean = {k: strip_dark_outline(v) for k, v in views.items()}
    return carve_slices(clean, shade=config['shade']), rects, views, True


def build_slices_from_sheet(sheet: Canvas, config: dict) -> dict:
    slices = carve_raw_slices(sheet, config)[0]
    return place_slices_in_frame(slices, config['frame']) if config['frame'] else slices


LIGHT_HI = 200
LIGHT_LO = 80
DEFAULT_LIGHT_SIDES = [0.2, 0.8]
DEFAULT_LIGHT_HEIGHT = 0.35
DEFAULT_SIREN_WIDTH = 0.35
DEFAULT_SIREN_LENGTH = 0.1
DEFAULT_SIREN_LAYERS = 2


def classify_light_color(rgba):
    r, g, b, a = rgba
    if a < 128:
        return None
    if r >= LIGHT_HI and g >= LIGHT_HI and b <= LIGHT_LO:
        return 'head'
    if r >= LIGHT_HI and g <= LIGHT_LO and b <= LIGHT_LO:
        return 'tail'
    if b >= LIGHT_HI and r <= LIGHT_LO and g <= LIGHT_LO:
        return 'sirenFlash'
    if r >= LIGHT_HI and b >= LIGHT_HI and g <= LIGHT_LO:
        return 'sirenRotate'
    return None


def _voxel_box(x, y, z, top=False):
    return {'x0': x, 'x1': x + 1, 'y0': y, 'y1': y + 1, 'z0': z, 'z1': z + 1, 'top': top}


def _surface_voxels(solid, dims, name, u, v, back_mirrored):
    W, L, H = dims['W'], dims['L'], dims['H']
    if name == 'top':
        for z in range(H - 1, -1, -1):
            if solid(u, v, z):
                return [_voxel_box(u, v, z, True)]
        return []
    z = H - 1 - v
    if name == 'front':
        for y in range(L - 1, -1, -1):
            if solid(u, y, z):
                return [_voxel_box(u, y, z)]
        return []
    if name == 'back':
        x = W - 1 - u if back_mirrored else u
        for y in range(L):
            if solid(x, y, z):
                return [_voxel_box(x, y, z)]
        return []
    y = L - 1 - u
    out = []
    for x in range(W - 1, -1, -1):
        if solid(x, y, z):
            out.append(_voxel_box(x, y, z))
            break
    for x in range(W):
        if solid(x, y, z):
            out.append(_voxel_box(x, y, z))
            break
    return out


def _cluster_boxes(boxes):
    parent = list(range(len(boxes)))

    def find(i):
        r = i
        while parent[r] != r:
            r = parent[r]
        return r

    def touching(a, b):
        return all(a[k + '0'] <= b[k + '1'] and b[k + '0'] <= a[k + '1'] for k in ('x', 'y', 'z'))

    for i in range(len(boxes)):
        for j in range(i + 1, len(boxes)):
            if touching(boxes[i], boxes[j]):
                parent[find(j)] = find(i)
    groups: dict = {}
    for i, b in enumerate(boxes):
        groups.setdefault(find(i), []).append(b)
    return list(groups.values())


def _column_top(solid, x, y, H):
    for z in range(H - 1, -1, -1):
        if solid(x, y, z):
            return z
    return -1


def _light_bounds(boxes, solid, dims):
    def span(lst, k):
        return min(b[k + '0'] for b in lst), max(b[k + '1'] for b in lst)

    x0, x1 = span(boxes, 'x')
    y0, y1 = span(boxes, 'y')
    z0, z1 = span(boxes, 'z')
    tops = [b for b in boxes if b['top']]
    if tops:
        tx0, tx1 = span(tops, 'x')
        ty0, ty1 = span(tops, 'y')
        z_top = max(b['z0'] for b in tops)
        ring = []
        for y in range(ty0 - 1, ty1 + 1):
            for x in range(tx0 - 1, tx1 + 1):
                inside = tx0 <= x < tx1 and ty0 <= y < ty1
                if inside or x < 0 or y < 0 or x >= dims['W'] or y >= dims['L']:
                    continue
                z = _column_top(solid, x, y, dims['H'])
                if z >= 0:
                    ring.append(z)
        ring.sort()
        roof = ring[len(ring) // 2] if ring else z_top
        z0 = min(z0, roof + 1 if roof < z_top else z_top)
    return {'x0': x0, 'x1': x1, 'y0': y0, 'y1': y1, 'z0': z0, 'z1': z1}


def _num(v: float):
    """JSON 出力を JavaScript と揃える（整数値は整数、-0 は 0）"""
    v = js_round(v * 1e6) / 1e6 + 0
    return int(v) if v == int(v) else v


def build_vehicle_lights(sheet: Canvas, config: dict, mask: Canvas | None) -> dict:
    if mask is not None and (mask.width != sheet.width or mask.height != sheet.height):
        raise ValueError(f'灯火マスク (lights) の画像サイズ {mask.width}x{mask.height} が 4面図 {sheet.width}x{sheet.height} と違います')
    slices, rects, views, back_mirrored = carve_raw_slices(sheet, config)
    W, L, H = slices['sliceW'], slices['sliceH'], slices['sliceCount']
    ssheet = slices['sheet']

    def solid(x, y, z):
        return 0 <= x < W and 0 <= y < L and 0 <= z < H and get_pixel(ssheet, z * W + x, y)[3] > 0

    dims = {'W': W, 'L': L, 'H': H}
    voxels = {'head': [], 'tail': [], 'sirenFlash': [], 'sirenRotate': []}
    for name in (['top', 'side', 'front', 'back'] if mask is not None else []):
        rect = rects[name]
        target = views[name]
        for y in range(rect['height']):
            for x in range(rect['width']):
                kind = classify_light_color(get_pixel(mask, rect['x'] + x, rect['y'] + y))
                if not kind:
                    continue
                u = math.floor(((x + 0.5) * target.width) / rect['width'])
                v = math.floor(((y + 0.5) * target.height) / rect['height'])
                voxels[kind].extend(_surface_voxels(solid, dims, name, u, v, back_mirrored))
    row = H - 1 - js_round(DEFAULT_LIGHT_HEIGHT * (H - 1))

    def lamp(view):
        out = []
        for f in DEFAULT_LIGHT_SIDES:
            c = js_round(f * (W - 1))
            for u in range(max(0, c - 1), min(W - 1, c + 1) + 1):
                for v in range(row - 1, row + 1):
                    out.extend(_surface_voxels(solid, dims, view, u, v, False))
        return out

    if not voxels['head']:
        voxels['head'] = lamp('front')
    if not voxels['tail']:
        voxels['tail'] = lamp('back')

    def bounds(kind):
        return [_light_bounds(g, solid, dims) for g in _cluster_boxes(voxels[kind])]

    sirens = [{**b, 'pattern': 'flash'} for b in bounds('sirenFlash')] + [{**b, 'pattern': 'rotate'} for b in bounds('sirenRotate')]
    if not sirens:
        dw = max(1, js_round(W * DEFAULT_SIREN_WIDTH))
        dl = max(1, js_round(L * DEFAULT_SIREN_LENGTH))
        x0 = js_round((W - dw) / 2)
        y0 = js_round((L - dl) / 2)
        roof = -1
        for y in range(y0, y0 + dl):
            for x in range(x0, x0 + dw):
                roof = max(roof, _column_top(solid, x, y, H))
        sirens.append({'x0': x0, 'x1': x0 + dw, 'y0': y0, 'y1': y0 + dl, 'z0': roof + 1, 'z1': roof + 1 + DEFAULT_SIREN_LAYERS, 'pattern': 'flash'})

    frame = config['frame'] or {'sliceW': W, 'sliceH': L, 'sliceCount': H, 'zOffset': 0}
    pad_x = (frame['sliceW'] - W) // 2
    pad_y = (frame['sliceH'] - L) // 2

    def to_anchor(b):
        a = {
            'forward': _num(((b['y0'] + b['y1']) / 2 + pad_y) / frame['sliceH'] - 0.5),
            'right': _num(0.5 - ((b['x0'] + b['x1']) / 2 + pad_x) / frame['sliceW']),
            'up': _num(((b['z0'] + b['z1']) / 2 + frame['zOffset']) / frame['sliceCount']),
            'length': _num((b['y1'] - b['y0']) / frame['sliceH']),
            'width': _num((b['x1'] - b['x0']) / frame['sliceW']),
            'height': _num((b['z1'] - b['z0']) / frame['sliceCount']),
        }
        if b.get('pattern'):
            a['pattern'] = b['pattern']
        return a

    def order(lst):
        return sorted(lst, key=lambda b: (b['x0'], b['y0'], b['z0']))

    return {
        'head': [to_anchor(b) for b in order(bounds('head'))],
        'tail': [to_anchor(b) for b in order(bounds('tail'))],
        'siren': [to_anchor(b) for b in order(sirens)],
    }


# ---------------------------------------------------------------- 確認画像用の小物
def upscale(c: Canvas, k: int, bg=None) -> Canvas:
    out = create_canvas(c.width * k, c.height * k)
    for y in range(out.height):
        for x in range(out.width):
            p = get_pixel(c, x // k, y // k)
            if p[3] > 0:
                set_pixel(out, x, y, p)
            elif bg:
                set_pixel(out, x, y, bg)
    return out


def hstack(images: list, bg=(255, 255, 255, 255)) -> Canvas:
    w = sum(im.width for im in images)
    h = max(im.height for im in images)
    out = create_canvas(w, h)
    fill_rect(out, 0, 0, w, h, bg)
    ox = 0
    for im in images:
        for y in range(im.height):
            for x in range(im.width):
                p = get_pixel(im, x, y)
                if p[3] > 0:
                    set_pixel(out, ox + x, y, p)
        ox += im.width
    return out
