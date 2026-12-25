"""ソース（ID_4view.png・ID_lights.png・ID.json）の検証とプレビュー出力（Python 版。check_source.mjs と同じ処理・同じ出力）

使い方:
  python3 check_source.py <ソースディレクトリ> [出力ディレクトリ] [--category vehicles]
  ソースディレクトリ = .../<category>/<id>/（id はディレクトリ名。category は親ディレクトリ名、--category で上書き）
  出力ディレクトリの既定は ./_sprite_check/<id>（ソースディレクトリには書かない）
"""
from __future__ import annotations

import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_core as core  # noqa: E402

CATEGORIES = ['vehicles', 'characters', 'props', 'items']
VEHICLE_SPEC_KEYS = [
    'name', 'maxSpeed', 'accel', 'turnRate', 'maxHp', 'massRatio', 'rearEndStability', 'brakeFriction',
    'handbrakeSlide', 'skidThreshold', 'antiStrength', 'colorHex', 'widthMeters', 'lengthMeters', 'heightMeters', 'specialAction',
]
SPECIAL_ACTIONS = ['none', 'siren', 'siren_heal', 'water_cannon', 'armored', 'rail', 'cannon', 'turret']
METERS_PER_PX = 0.1  # src/engine/SpriteStackMesh.ts の STACK_METERS_PER_PX
WHITE = (255, 255, 255, 255)


def js_num(v):
    """JavaScript の数値表示（整数値は小数点なし）"""
    return str(int(v)) if isinstance(v, float) and v.is_integer() else str(v)


def main() -> int:
    args = sys.argv[1:]
    category_arg = None
    if '--category' in args:
        i = args.index('--category')
        category_arg = args[i + 1]
        del args[i:i + 2]
    if not args:
        print('使い方: check_source.py <ソースディレクトリ> [出力ディレクトリ] [--category vehicles|characters|props|items]', file=sys.stderr)
        return 2
    src_dir = os.path.abspath(args[0])
    id_ = os.path.basename(src_dir)
    category = category_arg or os.path.basename(os.path.dirname(src_dir))
    out_dir = os.path.abspath(args[1] if len(args) > 1 else os.path.join('_sprite_check', id_))
    warnings: list = []
    errors: list = []

    if category not in CATEGORIES:
        errors.append(f"カテゴリ {category} はスプライトの対象外です（{' / '.join(CATEGORIES)}）。--category で指定できます")
    sheet_path = os.path.join(src_dir, f'{id_}_4view.png')
    if not os.path.exists(sheet_path):
        print(f'4面図がありません: {sheet_path}', file=sys.stderr)
        return 1
    json_path = os.path.join(src_dir, f'{id_}.json')
    data = None
    if os.path.exists(json_path):
        with open(json_path, encoding='utf-8') as f:
            data = json.load(f)
    lights_path = os.path.join(src_dir, f'{id_}_lights.png')
    mask = core.read_png(lights_path) if os.path.exists(lights_path) else None
    sheet = core.read_png(sheet_path)
    os.makedirs(out_dir, exist_ok=True)

    def write(name, canvas):
        core.write_png(os.path.join(out_dir, name), canvas)

    # 1) 設定（ビルドと同じ検証）
    try:
        config = core.resolve_sprite_config(category, data)
    except ValueError as e:
        print(f'設定エラー: {e}', file=sys.stderr)
        return 1
    if data is None:
        warnings.append(f'{id_}.json がありません（vehicles では必須。他は既定値で取り込まれ、クレジットは Project Team / Original になる）')

    # 2) 4面図の画素
    semi = 0
    colors = set()
    d = sheet.data
    for i in range(0, len(d), 4):
        a = d[i + 3]
        if 0 < a < 255:
            semi += 1
        if a >= 128:
            colors.add((d[i], d[i + 1], d[i + 2]))
    if semi > 0:
        warnings.append(f'半透明の画素が {semi} 個あります（α は 0 か 255 に。α<128 は背景扱いで捨てられる）')
    if sheet.width % 2 or sheet.height % 2:
        errors.append(f'4面図の幅・高さは偶数にしてください: {sheet.width}x{sheet.height}')

    # 3) スライス生成（ビルドと同じ）
    try:
        rects = core.measure_four_view_rects(core.remove_background(sheet) if config['slicer'] == 'cook' else sheet)
        slices = core.build_slices_from_sheet(sheet, config)
    except ValueError as e:
        print(f'取り込みエラー: {e}', file=sys.stderr)
        return 1
    sw, sh, sc = slices['sliceW'], slices['sliceH'], slices['sliceCount']
    r = rects
    fit_h = max(1, core.js_round((r['side']['height'] * r['top']['height']) / r['side']['width']))
    if config['slicer'] == 'cook':
        if r['side']['width'] != r['top']['height']:
            warnings.append(f"SIDE の幅 {r['side']['width']} ≠ TOP の高さ {r['top']['height']}（取り込み時に SIDE を最近傍で伸縮する）")
        for v in ('front', 'back'):
            if r[v]['width'] != r['top']['width']:
                warnings.append(f"{v.upper()} の幅 {r[v]['width']} ≠ TOP の幅 {r['top']['width']}（最近傍で伸縮される）")
            if r[v]['height'] != fit_h:
                warnings.append(f"{v.upper()} の高さ {r[v]['height']} ≠ 層数 {fit_h}（最近傍で伸縮される）")
    write(f'{id_}_slices.png', slices['sheet'])
    write(f'{id_}_slices_x6.png', core.upscale(slices['sheet'], 6, WHITE))
    write(f'{id_}_4view_x8.png', core.upscale(sheet, 8, WHITE))

    # 4) プレビュー（真上見下ろし squash 1.0 = ゲーム画面中央 / squash 0.75 = UI アイコン相当）
    angles = [0, 45, 90, 135, 180, 225, 270, 315]

    def strip(squash, k):
        return core.hstack([core.upscale(core.render_stack_image(slices, a, squash=squash, spacing=1), k, WHITE) for a in angles])

    write(f'{id_}_render_topdown.png', strip(1, 4))
    write(f'{id_}_render_squash075.png', strip(0.75, 4))
    write(f'{id_}_render_40.png', core.upscale(core.render_stack_image(slices, 40, squash=0.75, spacing=1), 5, WHITE))
    if config['bakeUiIcon']:
        write(f'{id_}_icon_x4.png', core.upscale(core.bake_ui_icon_from_slices(slices['sheet'], sw, sh, sc, 32), 4, WHITE))
    thin = core.find_thin_runs(slices)
    if thin:
        warnings.append(f"1px 幅の細い部品が {', '.join(f'z{a}-{b}' for a, b in thin)} にあります（回転でちらつく。2px 以上に太らせる）")

    # 5) 灯火（車両のみ）
    lights = None
    if category == 'vehicles':
        if mask is not None:
            if mask.width != sheet.width or mask.height != sheet.height:
                errors.append(f'灯火マスクの画像サイズ {mask.width}x{mask.height} が 4面図 {sheet.width}x{sheet.height} と違います')
            else:
                counts = {'head': 0, 'tail': 0, 'sirenFlash': 0, 'sirenRotate': 0}
                ignored = off_body = 0
                overlay = core.create_canvas(sheet.width, sheet.height)
                for y in range(sheet.height):
                    for x in range(sheet.width):
                        base = core.get_pixel(sheet, x, y)
                        if base[3] >= 128:
                            core.set_pixel(overlay, x, y, [core.js_round(c * 0.45 + 140) for c in base[:3]] + [255])
                        p = core.get_pixel(mask, x, y)
                        if p[3] < 128:
                            continue
                        kind = core.classify_light_color(p)
                        if (p[1] >= core.LIGHT_HI and p[0] <= core.LIGHT_LO
                                and (p[2] <= core.LIGHT_LO or p[2] >= core.LIGHT_HI)):
                            core.set_pixel(overlay, x, y, p)  # 扉の塗り
                            continue
                        if not kind:
                            ignored += 1
                            continue
                        counts[kind] += 1
                        if base[3] < 128:
                            off_body += 1
                        core.set_pixel(overlay, x, y, p)
                if ignored:
                    warnings.append(f'灯火マスクに対象外の色の画素が {ignored} 個あります（黄・赤・青・マゼンタと扉の緑・シアン以外は無視される。下絵を残していないか確認）')
                if off_body:
                    warnings.append(f'灯火マスクの塗りのうち {off_body} 個が 4面図の透明部分にあります（立体に当たらず無視される）')
                for k in ('head', 'tail'):
                    if counts[k] == 0:
                        warnings.append(f'灯火マスクに {k} の塗りがありません（立体から自動で決まる）')
                print(f"灯火マスクの塗り: {json.dumps(counts, separators=(',', ':'))}")
                write(f'{id_}_lights_overlay_x8.png', core.upscale(overlay, 8, WHITE))
        else:
            warnings.append(f'{id_}_lights.png がありません（前照灯・尾灯・回転灯は立体から自動で決まる）')
        if not errors:
            lights = core.build_vehicle_lights(sheet, config, mask)
            with open(os.path.join(out_dir, f'{id_}_lights.json'), 'w', encoding='utf-8', newline='\n') as f:
                f.write(json.dumps(lights, ensure_ascii=False, indent=2) + '\n')

    # 6) 表示サイズと JSON
    disp = config['display'] or {}
    display = {
        'widthMeters': disp.get('widthMeters', sw * METERS_PER_PX),
        'lengthMeters': disp.get('lengthMeters', sh * METERS_PER_PX),
        'heightMeters': disp.get('heightMeters', sc * METERS_PER_PX),
    }
    spec = (data or {}).get('spec')
    if category == 'vehicles':
        if not spec:
            errors.append('vehicles の ID.json には spec が必須です（無いと assets:data が失敗する）')
        else:
            missing = [k for k in VEHICLE_SPEC_KEYS if k not in spec]
            if missing:
                errors.append(f"spec に必須項目がありません: {', '.join(missing)}")
            color = spec.get('colorHex')
            if not isinstance(color, str) or not re.fullmatch(r'#[0-9a-fA-F]{6}', color):
                errors.append(f'spec.colorHex は "#rrggbb" 形式にしてください: {color}')
            if spec.get('specialAction') and spec['specialAction'] not in SPECIAL_ACTIONS:
                errors.append(f"spec.specialAction が不正です: {spec['specialAction']}")
            for k in ('widthMeters', 'lengthMeters', 'heightMeters'):
                v = spec.get(k)
                if isinstance(v, (int, float)) and not isinstance(v, bool) and abs(v - display[k]) > 0.15:
                    warnings.append(f'spec.{k} {js_num(v)}m と表示サイズ {display[k]:.2f}m がずれています（当たり判定と見た目が食い違う）')
    elif spec:
        warnings.append(f'{category} の spec はゲームに読まれません（spec を使うのは vehicles と weapons/ID.json のみ）')
    if not (data or {}).get('credit'):
        warnings.append('credit がありません（台帳 assets_manifest.csv / credits.json に Project Team / Original で載る）')

    # 7) 結果
    lines = [
        f"{category}/{id_}  slicer={config['slicer']}  4view {sheet.width}x{sheet.height}  色数 {len(colors)}",
        f"  ビュー: TOP {r['top']['width']}x{r['top']['height']} / SIDE {r['side']['width']}x{r['side']['height']}"
        f" / FRONT {r['front']['width']}x{r['front']['height']} / BACK {r['back']['width']}x{r['back']['height']}",
        f"  スライス: {sw}x{sh}x{sc}（シート {slices['sheet'].width}x{slices['sheet'].height}{'、frame 指定あり' if config['frame'] else ''}）",
        (f"  表示サイズ: 幅 {display['widthMeters']:.2f}m × 全長 {display['lengthMeters']:.2f}m × 高さ {display['heightMeters']:.2f}m"
         f"{'（display 上書きあり）' if config['display'] else '（1px = 0.1m）'}")
        if category == 'vehicles'
        else '  表示サイズ: カテゴリ固有の縮尺（人物は幅 1.35m・アイテムは最大辺 1.05m・プロップは配置側の最大辺）、display で上書き可',
    ]
    if lights:
        lines.append(f"  灯火: head {len(lights['head'])} / tail {len(lights['tail'])} / siren {len(lights['siren'])}（{id_}_lights.json）")
    lines.append(f'  出力: {out_dir}')
    lines += [f'  [警告] {w}' for w in warnings]
    lines += [f'  [エラー] {e}' for e in errors]
    print('\n'.join(lines))
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main())
