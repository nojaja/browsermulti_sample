"""提供された 4面図の正規化（表示倍率の除去・目標サイズへの縮尺・偶数サイズ化）（Python 版。normalize_4view.mjs と同じ出力）

取り込み処理は TOP の画素数をそのままゲーム内の大きさ（車両は 1px = 0.1m）とするため、
拡大表示のスクリーンショットや大きすぎる絵はここで 1 倍・目標サイズへ揃えてから使う。
使い方: python3 normalize_4view.py <入力画像> <出力 ID_4view.png> [--scale k] [--top-length L]
  --scale k       : 表示倍率（省略時は自動推定。k×k ブロックが単色になる最大の k）
  --top-length L  : TOP の全長（輪郭込みの高さ px）を L にする縮尺で、シート全体を最近傍縮小する
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_core as core  # noqa: E402


def main() -> int:
    args = sys.argv[1:]

    def opt(name):
        if name not in args:
            return None
        i = args.index(name)
        v = float(args[i + 1])
        del args[i:i + 2]
        return v

    scale = opt('--scale')
    top_length = opt('--top-length')
    if len(args) < 2:
        print(__doc__, file=sys.stderr)
        return 2
    sheet = core.remove_background(core.read_png(args[0]))

    def block_uniform(k):
        ok = total = 0
        for by in range(0, sheet.height - k + 1, k):
            for bx in range(0, sheet.width - k + 1, k):
                p0 = core.get_pixel(sheet, bx, by)
                if p0[3] == 0 and core.get_pixel(sheet, bx + k - 1, by + k - 1)[3] == 0:
                    continue
                total += 1
                same = True
                for y in range(by, by + k):
                    if not same:
                        break
                    for x in range(bx, bx + k):
                        p = core.get_pixel(sheet, x, y)
                        if max(abs(c - p0[i]) for i, c in enumerate(p)) > 8:
                            same = False
                            break
                if same:
                    ok += 1
        return total > 0 and ok / total > 0.97

    if not scale:
        scale = 1
        for k in range(16, 1, -1):
            if block_uniform(k):
                scale = k
                break
    scale = int(scale)

    def resample(src, w, h, center):
        out = core.create_canvas(w, h)
        for y in range(h):
            for x in range(w):
                sx = x * scale + scale // 2 if center else math.floor(((x + 0.5) * src.width) / w)
                sy = y * scale + scale // 2 if center else math.floor(((y + 0.5) * src.height) / h)
                core.set_pixel(out, x, y, core.get_pixel(src, sx, sy))
        return out

    if scale > 1:
        sheet = resample(sheet, sheet.width // scale, sheet.height // scale, True)
    if sheet.width % 2 or sheet.height % 2:
        even = core.create_canvas(sheet.width + sheet.width % 2, sheet.height + sheet.height % 2)
        # 右端・下端に 1px 足すと象限の境界がずれるため、各象限を新しいセルへ移し直す
        cw, ch = even.width / 2, even.height / 2
        ow, oh = sheet.width / 2, sheet.height / 2
        for y in range(sheet.height):
            for x in range(sheet.width):
                p = core.get_pixel(sheet, x, y)
                if p[3] == 0:
                    continue
                qx = 0 if x < ow else 1
                qy = 0 if y < oh else 1
                core.set_pixel(even, min(qx * cw + math.floor(x - qx * ow), (qx + 1) * cw - 1),
                               min(qy * ch + math.floor(y - qy * oh), (qy + 1) * ch - 1), p)
        sheet = even
    if top_length:
        top = core.measure_four_view_rects(sheet)['top']
        f = top_length / top['height']
        w = max(2, core.js_round((sheet.width * f) / 2) * 2)
        h = max(2, core.js_round((sheet.height * f) / 2) * 2)
        sheet = resample(sheet, w, h, False)
    core.write_png(args[1], sheet)
    r = core.measure_four_view_rects(sheet)
    print(f"表示倍率 {scale} → {sheet.width}x{sheet.height}  TOP {r['top']['width']}x{r['top']['height']}"
          f" / SIDE {r['side']['width']}x{r['side']['height']} / FRONT {r['front']['width']}x{r['front']['height']}"
          f" / BACK {r['back']['width']}x{r['back']['height']}")
    return 0


if __name__ == '__main__':
    sys.exit(main())
