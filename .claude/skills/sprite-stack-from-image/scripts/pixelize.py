"""参考画像のピクセルアート化とパレット抽出（モデリング時の色・比率の下見用。Python 版。pixelize.mjs と同じ処理）

使い方: python3 pixelize.py <入力画像> <出力プレフィックス> [--width 96] [--colors 16]
  背景除去はゲームの取り込みと同じ remove_background（透過済みなら二値化、単色背景なら外周から塗りつぶし）。
  Pillow が読める形式（PNG・JPEG など）を受け付ける。出力: PREFIX_pixelart.png / PREFIX_pixelart_x8.png、色一覧（出現数順）を表示。
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_core as core  # noqa: E402


def main() -> int:
    args = sys.argv[1:]

    def opt(name, default):
        if name not in args:
            return default
        i = args.index(name)
        v = int(args[i + 1])
        del args[i:i + 2]
        return v

    width = opt('--width', 96)
    n_colors = opt('--colors', 16)
    if len(args) < 2:
        print(__doc__, file=sys.stderr)
        return 2
    src = core.remove_background(core.read_png(args[0]))
    prefix = args[1]
    height = max(1, core.js_round((src.height * width) / src.width))

    # BOX 縮小（不透明画素の平均色、不透明率 50% 超を不透明とする）
    small = core.create_canvas(width, height)
    for y in range(height):
        for x in range(width):
            sx0 = math.floor((x * src.width) / width)
            sx1 = max(math.floor(((x + 1) * src.width) / width), sx0 + 1)
            sy0 = math.floor((y * src.height) / height)
            sy1 = max(math.floor(((y + 1) * src.height) / height), sy0 + 1)
            s = [0, 0, 0]
            n = total = 0
            for yy in range(sy0, sy1):
                for xx in range(sx0, sx1):
                    total += 1
                    p = core.get_pixel(src, xx, yy)
                    if p[3] < 128:
                        continue
                    n += 1
                    for c in range(3):
                        s[c] += p[c]
            if n * 2 > total:
                core.set_pixel(small, x, y, [core.js_round(v / n) for v in s] + [255])

    # メディアンカット減色（ディザなし）
    pixels = []
    for y in range(height):
        for x in range(width):
            p = core.get_pixel(small, x, y)
            if p[3] > 0:
                pixels.append(p[:3])
    boxes = [pixels]
    while len(boxes) < n_colors:
        best, best_range, best_ch = -1, 0, 0
        for i, b in enumerate(boxes):
            if len(b) < 2:
                continue
            for c in range(3):
                vs = [p[c] for p in b]
                rng = max(vs) - min(vs)
                if rng > best_range:
                    best, best_range, best_ch = i, rng, c
        if best < 0:
            break
        b = sorted(boxes[best], key=lambda p: p[best_ch])
        mid = len(b) >> 1
        boxes[best:best + 1] = [b[:mid], b[mid:]]
    palette = [[core.js_round(sum(p[c] for p in b) / len(b)) for c in range(3)] for b in boxes if b]

    def nearest(p):
        return min(range(len(palette)), key=lambda i: sum((palette[i][c] - p[c]) ** 2 for c in range(3)))

    count: dict = {}
    for y in range(height):
        for x in range(width):
            p = core.get_pixel(small, x, y)
            if p[3] == 0:
                continue
            i = nearest(p)
            core.set_pixel(small, x, y, palette[i] + [255])
            count[i] = count.get(i, 0) + 1
    core.write_png(f'{prefix}_pixelart.png', small)
    core.write_png(f'{prefix}_pixelart_x8.png', core.upscale(small, 8, (255, 255, 255, 255)))
    print(f'{width}x{height}px, {len(palette)} 色')
    for i, n in sorted(count.items(), key=lambda t: -t[1]):
        print(f"  [{', '.join(map(str, palette[i]))}] {n}")
    return 0


if __name__ == '__main__':
    sys.exit(main())
