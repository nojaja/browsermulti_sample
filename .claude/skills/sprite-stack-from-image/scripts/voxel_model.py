"""ボクセルモデル → ソース一式（ID_4view.png・ID_lights.png・ID.json）の同時書き出し（Python 版。voxel_model.mjs と同じ出力）

座標規約（ゲームの取り込み処理と同じ）:
  x: 0 = 物体の右側面 … W-1 = 左側面（上から見て前方を下にしたとき x=0 が画像の左）
  y: 0 = 後端 … L-1 = 前端（上面図で前方が下）
  z: 0 = 接地 … H-1 = 最上面
4面図は [[TOP, SIDE], [FRONT, BACK]]。SIDE は左側面を見た絵（前方が左）、BACK は後ろから見た絵。
各ビューの外側に 1px の暗色輪郭 (30,28,40) を付ける。取り込み時に輪郭は内側の色へ置き換えられ、
立体は各軸 +2px（輪郭ぶん）太る。
"""
from __future__ import annotations

import json
import math
import os

from sprite_core import create_canvas, get_pixel, set_pixel, write_png

OUTLINE = (30, 28, 40, 255)
LIGHT_COLORS = {
    'head': (255, 255, 0, 255),
    'tail': (255, 0, 0, 255),
    'sirenFlash': (0, 0, 255, 255),
    'sirenRotate': (255, 0, 255, 255),
}
# 灯の種類ごとにマスクを塗るビュー（前照灯・尾灯を上面に塗ると屋根の厚み推定が働くため塗らない）
LIGHT_VIEWS = {
    'head': ('front', 'side'),
    'tail': ('back', 'side'),
    'sirenFlash': ('top', 'front', 'back', 'side'),
    'sirenRotate': ('top', 'front', 'back', 'side'),
}


class Model:
    """ボクセルモデル。W=幅(x)、L=全長(y、前方 = L-1)、H=層数(z、接地 = 0)"""

    def __init__(self, W: int, L: int, H: int):
        self.W, self.L, self.H = W, L, H
        self._color = [None] * (W * L * H)
        self._light = [None] * (W * L * H)

    def _idx(self, x, y, z):
        return (z * self.L + y) * self.W + x

    def _inside(self, x, y, z):
        return 0 <= x < self.W and 0 <= y < self.L and 0 <= z < self.H

    def get(self, x, y, z):
        """色の取得（空は None）"""
        return self._color[self._idx(x, y, z)] if self._inside(x, y, z) else None

    def light_at(self, x, y, z):
        return self._light[self._idx(x, y, z)] if self._inside(x, y, z) else None

    def put(self, z, x, y, c):
        """1 ボクセル（c = None で削除）"""
        if not self._inside(x, y, z):
            return
        i = self._idx(x, y, z)
        self._color[i] = (int(c[0]), int(c[1]), int(c[2])) if c else None
        if not c:
            self._light[i] = None

    def rect(self, z, x0, x1, y0, y1, c):
        """層 z の矩形（両端含む）"""
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.put(z, x, y, c)

    def box(self, x0, x1, y0, y1, z0, z1, c):
        """直方体（両端含む）"""
        for z in range(z0, z1 + 1):
            self.rect(z, x0, x1, y0, y1, c)

    def body(self, z, y0, y1, c, x0=1, x1=None, round_=True):
        """層 z の車体断面（四隅を 1px 削って丸める）"""
        if x1 is None:
            x1 = self.W - 2
        self.rect(z, x0, x1, y0, y1, c)
        if round_:
            for x, y in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
                self.put(z, x, y, None)

    def light(self, kind, z, x, y, c=None):
        """灯の指定（c を渡すと色も塗る。既存ボクセルにだけ付く）。kind: head / tail / sirenFlash / sirenRotate"""
        if kind not in LIGHT_COLORS:
            raise ValueError(f'灯の種類が不正です: {kind}')
        if c:
            self.put(z, x, y, c)
        if self._inside(x, y, z) and self._color[self._idx(x, y, z)]:
            self._light[self._idx(x, y, z)] = kind

    def light_box(self, kind, x0, x1, y0, y1, z0, z1, c=None):
        for z in range(z0, z1 + 1):
            for y in range(y0, y1 + 1):
                for x in range(x0, x1 + 1):
                    self.light(kind, z, x, y, c)

    def has_lights(self):
        return any(self._light)


def create_model(W: int, L: int, H: int) -> Model:
    return Model(W, L, H)


def solid_extent(m: Model):
    """塗ったボクセルの外接寸法（幅・全長・層数）"""
    lo = [math.inf] * 3
    hi = [-1] * 3
    for z in range(m.H):
        for y in range(m.L):
            for x in range(m.W):
                if not m.get(x, y, z):
                    continue
                for i, v in enumerate((x, y, z)):
                    lo[i] = min(lo[i], v)
                    hi[i] = max(hi[i], v)
    if hi[0] < 0:
        return [0, 0, 0]
    return [hi[i] - lo[i] + 1 for i in range(3)]


def _view_size(m: Model, view):
    if view == 'top':
        return m.W, m.L
    if view == 'side':
        return m.L, m.H
    return m.W, m.H


def _first_hit(m: Model, view, u, v):
    W, L, H = m.W, m.L, m.H
    if view == 'top':
        for z in range(H - 1, -1, -1):
            if m.get(u, v, z):
                return (u, v, z)
        return None
    z = H - 1 - v
    if view == 'side':
        y = L - 1 - u
        for x in range(W - 1, -1, -1):
            if m.get(x, y, z):
                return (x, y, z)
        return None
    if view == 'front':
        for y in range(L - 1, -1, -1):
            if m.get(u, y, z):
                return (u, y, z)
        return None
    x = W - 1 - u  # back: 後ろから見た絵（左右反転）
    for y in range(L):
        if m.get(x, y, z):
            return (x, y, z)
    return None


def render_sources(m: Model, margin: int = 2, outline: bool = True):
    """4面図と灯火マスクの作成"""
    pad = 1 if outline else 0
    cell = max(m.W, m.L, m.H) + pad * 2 + margin * 2
    size = cell * 2
    sheet = create_canvas(size, size)
    mask = create_canvas(size, size)
    layout = {'top': (0, 0), 'side': (1, 0), 'front': (0, 1), 'back': (1, 1)}
    for view, (col, row) in layout.items():
        vw, vh = _view_size(m, view)
        ox = col * cell + (cell - vw) // 2
        oy = row * cell + (cell - vh) // 2
        solid = bytearray(vw * vh)
        for v in range(vh):
            for u in range(vw):
                hit = _first_hit(m, view, u, v)
                if not hit:
                    continue
                solid[v * vw + u] = 1
                set_pixel(sheet, ox + u, oy + v, (*m.get(*hit), 255))
                kind = m.light_at(*hit)
                if kind and view in LIGHT_VIEWS[kind]:
                    set_pixel(mask, ox + u, oy + v, LIGHT_COLORS[kind])
        if not outline:
            continue

        def on(a, b):
            return 0 <= a < vw and 0 <= b < vh and solid[b * vw + a]

        for v in range(-1, vh + 1):
            for u in range(-1, vw + 1):
                if on(u, v):
                    continue
                if on(u - 1, v) or on(u + 1, v) or on(u, v - 1) or on(u, v + 1):
                    set_pixel(sheet, ox + u, oy + v, OUTLINE)
    return sheet, mask


def _fmt(n):
    return int(n) if float(n).is_integer() else n


def export_sources(m: Model, out_dir: str, id_: str, json_obj=None, outline: bool = True, margin: int = 2):
    """ソース一式の書き出し（ID_4view.png、灯の指定があれば ID_lights.png、json_obj を渡せば ID.json）"""
    sheet, mask = render_sources(m, margin, outline)
    files = []
    p = os.path.join(out_dir, f'{id_}_4view.png')
    write_png(p, sheet)
    files.append(p)
    if m.has_lights():
        p = os.path.join(out_dir, f'{id_}_lights.png')
        write_png(p, mask)
        files.append(p)
    if json_obj is not None:
        os.makedirs(out_dir, exist_ok=True)
        p = os.path.join(out_dir, f'{id_}.json')
        with open(p, 'w', encoding='utf-8', newline='\n') as f:
            f.write(json.dumps(json_obj, ensure_ascii=False, indent=2) + '\n')
        files.append(p)
    pad = 2 if outline else 0
    w, l, h = [n + pad for n in solid_extent(m)]
    print(f'model {m.W}x{m.L}x{m.H}（塗った範囲 {w - pad}x{l - pad}x{h - pad}）→ ゲーム内外形 {w}x{l}x{h}px'
          f'（車両は 1px = 0.1m で {_fmt(w / 10)}×{_fmt(l / 10)}×{_fmt(h / 10)}m）')
    for f in files:
        print(f'  wrote {f}')
    return files


def model_from_slice_sheet(sheet, slice_w: int, trim: bool = True) -> Model:
    """スライスシート（横一列、左端 = z=0）からモデルを作る。半透明（α<128）は空とみなす"""
    if sheet.width % slice_w != 0:
        raise ValueError(f'シート幅 {sheet.width} がスライス幅 {slice_w} で割り切れません')
    H = sheet.width // slice_w
    L = sheet.height

    def opaque(x, y, z):
        return get_pixel(sheet, z * slice_w + x, y)[3] >= 128

    x0, x1, y0, y1, z0, z1 = 0, slice_w - 1, 0, L - 1, 0, H - 1
    if trim:
        x0 = y0 = z0 = math.inf
        x1 = y1 = z1 = -1
        for z in range(H):
            for y in range(L):
                for x in range(slice_w):
                    if not opaque(x, y, z):
                        continue
                    x0, x1, y0, y1, z0, z1 = min(x0, x), max(x1, x), min(y0, y), max(y1, y), min(z0, z), max(z1, z)
        if x1 < 0:
            raise ValueError('スライスシートに不透明画素がありません')
    m = Model(x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1)
    for z in range(z0, z1 + 1):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if opaque(x, y, z):
                    m.put(z - z0, x - x0, y - y0, get_pixel(sheet, z * slice_w + x, y))
    return m
