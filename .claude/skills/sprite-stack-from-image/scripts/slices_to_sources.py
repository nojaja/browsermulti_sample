"""完成品スライスシート → ソース（ID_4view.png・ID_lights.png）（Python 版。slices_to_sources.mjs と同じ出力）

使い方: python3 slices_to_sources.py <スライスシート.png> <sliceW> <出力ディレクトリ> <id> [--scale k] [--flip] [--lights lights.json] [--no-outline]
  --scale k        : 表示倍率 k のスクリーンショットを 1 倍へ戻す（k×k ブロックの中心色を採る）
  --flip           : 180° 回転（前方が y=0 側のシートを前方 = 下へ揃える）
  --no-outline     : 輪郭を付けない（外形を元のスライスと同じにする。ただし外周の暗い画素 (RGB 平均<70) は取り込み時に内側の色へ置き換わる）
  --lights <json>  : 灯の指定 [{"kind": "head", "box": [x0, x1, y0, y1, z0, z1]}, ...]（回転・切り詰め後のモデル座標、両端含む）
書き出し後は check_source で確認し、ID.json は別途作る（vehicles は spec 必須）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_core as core  # noqa: E402
from voxel_model import create_model, export_sources, model_from_slice_sheet  # noqa: E402


def main() -> int:
    args = sys.argv[1:]

    def opt(name, flag=False):
        if name not in args:
            return None
        i = args.index(name)
        if flag:
            del args[i]
            return True
        v = args[i + 1]
        del args[i:i + 2]
        return v

    scale = int(opt('--scale') or 1)
    flip = bool(opt('--flip', True))
    lights_file = opt('--lights')
    outline = not opt('--no-outline', True)
    if len(args) < 4:
        print(__doc__, file=sys.stderr)
        return 2
    sheet_path, slice_w, out_dir, id_ = args[0], int(args[1]), args[2], args[3]
    sheet = core.read_png(sheet_path)
    if scale > 1:
        small = core.create_canvas(sheet.width // scale, sheet.height // scale)
        c = scale // 2
        for y in range(small.height):
            for x in range(small.width):
                core.set_pixel(small, x, y, core.get_pixel(sheet, x * scale + c, y * scale + c))
        sheet = small
    m = model_from_slice_sheet(sheet, slice_w)
    if flip:
        # 上から見て 180° 回転（前後と左右を両方入れ替える。片方だけだと鏡像になる）
        f = create_model(m.W, m.L, m.H)
        for z in range(m.H):
            for y in range(m.L):
                for x in range(m.W):
                    f.put(z, m.W - 1 - x, m.L - 1 - y, m.get(x, y, z))
        m = f
    if lights_file:
        with open(lights_file, encoding='utf-8') as fp:
            for item in json.load(fp):
                m.light_box(item['kind'], *item['box'])
    export_sources(m, os.path.abspath(out_dir), id_, outline=outline)
    return 0


if __name__ == '__main__':
    sys.exit(main())
