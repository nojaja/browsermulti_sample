"""テンプレート: 車両のボクセルモデル → ソース一式（郵便軽バンの例。model_template_vehicle.mjs と同じ出力）

コピーして ID_model.py とし、パレット・モデル・JSON を物体ごとに書き換える。ヘルパーと書き出し部は変更しない。
  python3 ID_model.py <出力ディレクトリ>
コピー先がこのスクリプトと別のディレクトリなら SKILL_SCRIPTS にこのディレクトリのパスを入れる。
塗った範囲 24x41x15 + 輪郭 → ゲーム内外形 26x43x17px（2.6×4.3×1.7m）
"""
import os
import sys

SKILL_SCRIPTS = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SKILL_SCRIPTS)
from voxel_model import create_model, export_sources  # noqa: E402

ID = 'postvan'
m = create_model(24, 43, 15)  # W, L, H。x=0 が右側面、y=42 が前端、z=0 が接地
put, rect, body = m.put, m.rect, m.body

# ===== パレット =====
RED, RED_D, RED_DD, RED_L, RED_LL = (225, 0, 10), (199, 2, 9), (104, 34, 37), (234, 60, 64), (243, 104, 99)
BLK, GLS, GLS_L, WHT, PWH, CAB = (42, 31, 34), (142, 108, 110), (182, 149, 148), (225, 214, 212), (255, 255, 254), (70, 50, 54)
LAMP, TAIL = (250, 240, 200), (230, 40, 40)

# ===== モデル（前方 = y=42 側） =====
for z in range(2, 10):
    body(z, 1, 41, RED_D if z < 5 else RED)
rect(1, 4, 19, 4, 38, BLK)  # 車体下面
for z in (2, 3):  # バンパー
    rect(z, 2, 21, 41, 41, RED_DD)
    rect(z, 2, 21, 1, 1, RED_DD)
for z in (5, 6):  # グリル
    rect(z, 7, 16, 41, 41, BLK if z == 5 else RED_DD)
rect(4, 8, 15, 41, 41, BLK)
for z in (7, 8):  # ヘッドライト（色を塗りつつ灯として登録）
    m.light_box('head', 2, 5, 41, 41, z, z, LAMP)
    m.light_box('head', 18, 21, 41, 41, z, z, LAMP)
    put(z, 1, 40, WHT)
    put(z, 22, 40, WHT)
put(8, 7, 41, PWH)
put(7, 7, 41, PWH)  # 前面エンブレム
body(9, 1, 40, RED)
rect(9, 3, 20, 39, 40, RED_L)  # ボンネット上面
rect(9, 0, 0, 35, 36, BLK)
rect(9, 23, 23, 35, 36, BLK)  # ミラー
for x in (1, 22):  # 側面ロゴ・ドア
    for y in (17, 18, 19, 20, 21):
        put(8, x, y, PWH)
    for z in (5, 6, 7):
        put(z, x, 19, PWH)
    for y in (18, 19, 20):
        put(7, x, y, PWH)
    for y in (24, 25, 26, 27, 28):
        put(6, x, y, WHT)
    put(6, x, 30, BLK)
    put(6, x, 22, BLK)
    for z in range(3, 10):
        if m.get(x, 25, z):
            put(z, x, 25, RED_D)
for z in (5, 6, 7):  # テールランプ
    m.light('tail', z, 2, 1, TAIL)
    m.light('tail', z, 21, 1, TAIL)
rect(4, 9, 14, 1, 1, WHT)  # ナンバー
front = {10: 38, 11: 36, 12: 34}  # 窓の層（2px ずつ後退）
for z, fy in front.items():
    body(z, 1, fy, RED)
    rect(z, 2, 21, 2, fy - 1, CAB)
    rect(z, 3, 20, fy, fy, GLS if z < 12 else GLS_L)
    put(z, 2, fy, BLK)
    put(z, 21, fy, BLK)
    rect(z, 5, 18, 1, 1, GLS)
    for x in (1, 22):
        for a, b in ((3, 11), (14, 23), (27, fy - 2)):
            for y in range(a, b + 1):
                put(z, x, y, GLS_L if z == 12 else GLS)
body(13, 1, 32, RED)
body(14, 2, 31, RED_L)  # 屋根（短め）
for x in (4, 8, 12, 15, 19):
    rect(14, x, x, 4, 29, RED_LL)
# 回転灯の例（緊急車両のみ。屋根の上に載せ、灯として登録する）
# m.light_box('sirenFlash', 8, 15, 16, 18, 14, 14, (40, 80, 255))  ← 層が足りなければ create_model の H を増やす


def wheel(y0):  # ホイール（最後に上書き）
    for xs in ((1, 2, 3), (20, 21, 22)):
        for z in range(5):
            ya, yb = (y0 + 1, y0 + 3) if z in (0, 4) else (y0, y0 + 4)
            for x in xs:
                for y in range(ya, yb + 1):
                    put(z, x, y, BLK)
        xo = xs[0] if xs[0] < 12 else xs[-1]
        for z in (1, 2, 3):
            for y in range(y0 + 1, y0 + 4):
                put(z, xo, y, WHT)
        put(2, xo, y0 + 2, GLS)


for y0 in (6, 31):
    wheel(y0)

# ===== JSON（assets_src/カテゴリ/ID/ID.json） =====
JSON = {
    'sprite': {'slicer': 'cook', 'generateDamaged': True, 'bakeUiIcon': True},
    'credit': {'author': 'Project Team', 'license': 'Original', 'attributionRequired': False},
    'spec': {
        'name': '郵便配達バン',
        'maxSpeed': 31,
        'accel': 24,
        'turnRate': 2.2,
        'maxHp': 360,
        'massRatio': 1.8,
        'rearEndStability': 2.6,
        'brakeFriction': 1.6,
        'handbrakeSlide': 0.4,
        'skidThreshold': 0.6,
        'antiStrength': 0.8,
        'colorHex': '#dc2626',
        'widthMeters': 2.6,  # = ゲーム内外形 px ÷ 10（書き出し時のログで確認）
        'lengthMeters': 4.3,
        'heightMeters': 1.7,
        'specialAction': 'none',
    },
}

# ===== 書き出し（変更しない） =====
out_dir = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else f'out/{ID}')
export_sources(m, out_dir, ID, JSON)
