#!/usr/bin/env python3
"""Rebuild the article's nine inline SVGs. Python standard library, no network."""
import csv
import html
import math
from pathlib import Path

ARTICLE = Path(__file__).resolve().parents[1]
OUT = ARTICLE.parents[1] / '_visuals' / 'film'
OUT.mkdir(parents=True, exist_ok=True)
BLUE, TEAL, AMBER, RED = ('var(--chart-' + c + ')' for c in ('blue', 'teal', 'amber', 'red'))
INK, SUB, GRID = 'var(--text-primary)', 'var(--text-secondary)', 'var(--divider)'


def rows(filename):
    with (ARTICLE / 'data' / filename).open(encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f))


def text(x, y, value, color=INK, anchor='start', size=16, weight=400):
    return (f'<text x="{x:g}" y="{y:g}" fill="{color}" text-anchor="{anchor}" '
            f'font-size="{size}" font-weight="{weight}">{html.escape(str(value))}</text>')


def path(d, color=GRID, width=1, dash=''):
    pattern = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}"{pattern}/>'


def mark(x, y, color, shape):
    if shape == 'square':
        return f'<rect x="{x-6:g}" y="{y-6:g}" width="12" height="12" fill="none" stroke="{color}" stroke-width="2"/>'
    if shape == 'diamond':
        return f'<path d="M{x:g} {y-7:g}l7 7-7 7-7-7Z" fill="{color}"/>'
    return f'<circle cx="{x:g}" cy="{y:g}" r="4.5" fill="{color}"/>'


def save(name, title, description, height, body):
    lines = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 {height}" role="img" aria-label="{html.escape(title)}">',
             f'<desc>{html.escape(description)}</desc>', text(16, 30, title, size=21, weight=620), *body, '</svg>']
    (OUT / (name + '.svg')).write_text('\n'.join(lines) + '\n', encoding='utf-8')


def curves(name, title, description, data, series, xkey, xticks, yticks, xlabel, ylabel, logx=False, samples=False):
    transform = math.log2 if logx else float
    left, right = transform(xticks[0]), transform(xticks[-1])

    def x(v):
        return 70 + (transform(v) - left) / (right - left) * 656

    def y(v):
        return 324 - (v - yticks[0]) / (yticks[-1] - yticks[0]) * 222

    b = [text(70, 72, ylabel, SUB)]
    for value in yticks:
        b += [path(f'M70 {y(value):g}H726', SUB if value == 0 else GRID),
              text(57, y(value) + 5, f'{value:g}', SUB, 'end')]
    b.append(path('M70 102V324H726', SUB, 1.25))
    for v in xticks:
        label = f'1/{round(1/v)}' if logx and v < 1 else f'{v:g}'
        b += [path(f'M{x(v):g} 324v-6', SUB, 1.2), text(x(v), 350, label, SUB, 'middle')]
    b.append(text(398, 385, xlabel, INK, 'middle', 17))
    for key, label, color, dash, lx in series:
        d, points, move = [], [], True
        for row in data:
            if not row[key] or not math.isfinite(float(row[key])):
                move = True
                continue
            a, z = x(float(row[xkey])), y(float(row[key]))
            d.append(f'{"M" if move else "L"}{a:.2f},{z:.2f}')
            move = False
            if samples:
                points.append(mark(a, z, color, 'square' if dash else 'circle'))
        b += [path(' '.join(d), color, 2.6, dash), *points,
              path(f'M{lx} 66h36', color, 2.6, dash), text(lx + 44, 72, label)]
        if samples:
            b.append(mark(lx + 18, 66, color, 'square' if dash else 'circle'))
    save(name, title, description, 405, b)


# Align the same processing stage vertically, even if the upstream inputs differ.
stages = [
    [('单帧 Bayer RAW', '传感器采样'), ('RAW 显影', '白平衡 / 去马赛克'), ('材质与色彩', '曲线 / 颗粒 / 光晕'), ('输出', 'SDR / HDR / 色域')],
    [('多帧 RAW 采集', '曝光 / 时间采样'), ('融合与显影', 'ProRAW / Indigo'), ('重新渲染与风格', '可与上游组合'), ('输出', 'JPEG / HEIF')],
    [('已渲染照片', 'JPEG / HEIF / TIFF'), ('输入解释与校正', '色彩空间 / 影调'), ('颜色与空间效果', '预设 / LUT / 插件'), ('输出', '尺寸 / 颗粒 / 压缩')],
]
body = []
for i, row in enumerate(stages):
    y = 81 + 90 * i
    body.append(path(f'M16 {y-31}H744'))
    for j, (name, detail) in enumerate(row):
        x = 16 + j * 193
        body += [text(x, y, name, BLUE if j == 0 else INK, size=18, weight=600), text(x, y + 27, detail, SUB)]
        if j < 3:
            body.append(path(f'M{x+155} {y+6}h20m-6-6 6 6-6 6', SUB, 1.5))
body += [path('M16 320H744'), text(16, 351, '原始或融合 DNG 在上游保留，风格成片另行导出。DNG 后缀不能说明处理到了哪一步。', SUB)]
save('fig01_pipeline_routes', '三种输入，各自从哪一步开始处理？', '每行从左到右读。同一列对照单帧 RAW、多帧 RAW 与已渲染照片。', 371, body)

# Keep print sizes categorical and censored values distinct from exact PGI points.
grain = rows('kodak_portra400_print_grain_index.csv')
sizes = list(dict.fromkeys(r['print_size_inches'] for r in grain))
formats = [('135_24x36mm', '135 · 24×36 mm', BLUE, 'circle'),
           ('120_6x6cm', '120 · 6×6 cm', TEAL, 'square'),
           ('sheet_4x5inch', '4×5 英寸页片', AMBER, 'diamond')]
body = [text(20, 74, '印相尺寸（英寸）', SUB), text(196, 74, '印相颗粒指数 PGI', SUB)]
for value in [0, 25, 50, 75, 100]:
    x = 196 + 5.2 * value
    body += [path(f'M{x:g} 94V357'), text(x, 383, value, SUB, 'middle')]
for i, size in enumerate(sizes):
    y = 137 + i * 88
    body.append(text(20, y + 6, size, size=18, weight=550))
    if i:
        body.append(path(f'M20 {y-44}H716'))
    for j, (key, label, color, shape) in enumerate(formats):
        row, = [r for r in grain if r['negative_format'] == key and r['print_size_inches'] == size]
        x, cy = 196 + 5.2 * float(row['pgi_value']), y + (j - 1) * 26
        if row['relation'] == '<':
            body += [path(f'M{x-2:g} {cy}h-22m6-6-6 6 6 6', color, 2),
                     path(f'M{x:g} {cy-7}v14', color, 1.6, '3 2')]
            prefix = '<'
        else:
            assert row['relation'] == '='
            body.append(mark(x, cy, color, shape))
            prefix = ''
        body.append(text(x + 13, cy + 5, prefix + row['pgi_value'], color, weight=600))
for x, (_, label, color, shape) in zip([40, 246, 430], formats):
    body += [mark(x, 417, color, shape), text(x + 16, 423, label)]
body += [path('M609 417h-22m6-6-6 6 6 6', AMBER, 2), text(617, 423, '低于上限')]
save('fig02_kodak_grain_data', 'Portra 400 的颗粒指数在哪两种印相上同为 37？',
     '135 底片印到 4×6 英寸和 120 底片印到 8×10 英寸时，PGI 都是 37。4×5 页片前两档仅知低于 25，第三档为 36。', 446, body)

curves('fig04_burst_noise_theory', '合并 32 帧，噪声还能降到多少？',
       '独立噪声的标准差降到单帧的约 0.177，帧间相关系数为 0.1 时约为 0.358。',
       rows('ideal_burst_noise.csv'),
       [('sigma_ratio_independent', '独立噪声', BLUE, '', 396),
        ('sigma_ratio_rho_0p1', 'ρ = 0.1', AMBER, '8 5', 579)],
       'frames', [1, 2, 4, 8, 16, 32], [0, .25, .5, .75, 1],
       '合并帧数 N（对数轴）', '噪声标准差 / 单帧标准差', logx=True, samples=True)

profiles = rows('spektrafilm_profile_curves.csv')
for i, (profile, label) in enumerate([('kodak_portra_400', 'Portra 400 负片'), ('kodak_portra_endura', 'Portra Endura 相纸')]):
    for j, kind in enumerate(['spectral', 'density']):
        data = [r for r in profiles if r['profile'] == profile and r['curve_type'] == kind]
        title = label + (' · 密度曲线' if j else ' · 光谱灵敏度')
        curves(f'fig03_spectral_and_density_models-{i*2+j+1}', title,
               f'{len(data)} 个采样位置。蓝色实线为 B，绿色点划线为 G，红色短虚线为 R。各材料标度独立。',
               data, [('R', 'R 层', RED, '4 3', 391), ('G', 'G 层', TEAL, '11 4 2 4', 516), ('B', 'B 层', BLUE, '', 641)],
               'x', list(range(-3, 5)) if j else [380, 480, 580, 680, 780],
               [-.5, 0, .5, 1, 1.5, 2, 2.5, 3] if j else [-12, -10, -8, -6, -4, -2, 0, 2],
               'log₁₀ 曝光（各材料独立标度）' if j else '波长（nm）',
               '模型染料层密度' if j else 'log₁₀ 相对灵敏度')

curves('fig05_processing_order', '曝光增益放在映射前后，输出相差多少？',
       '两条曲线分别先给输入加一档曝光、先映射再放大并裁剪。后者从 x = 1 起达到上限。',
       rows('pipeline_order_example.csv'),
       [('tone_after_1EV_gain', 'T(2x)', BLUE, '', 377),
        ('display_brightness_times2_clipped', 'min[1, 2T(x)]', AMBER, '8 5', 524)],
       'scene_linear_input', [1/128, 1/32, 1/8, .5, 1, 2, 8], [0, .25, .5, .75, 1],
       '场景线性输入 x（对数轴）', '渲染输出（归一化）', logx=True)

body = [text(16, 71, '网格', SUB), text(223, 71, 'RGB 节点', SUB, 'end'), text(276, 71, '存储量（MiB，对数轴）', SUB)]
for exponent in range(-5, 6, 2):
    x = 276 + (exponent + 5) * 39
    body += [path(f'M{x} 90V294'), text(x, 322, f'1/{2**-exponent}' if exponent < 0 else 2**exponent, SUB, 'middle')]
for i, row in enumerate(rows('lut_grid_storage.csv')):
    m = float(row['MiB'])
    x, y = 276 + (math.log2(m) + 5) * 39, 115 + 52 * i
    body += [text(16, y + 6, row['grid_axis_size'] + '³', weight=600),
             text(223, y + 6, f"{int(row['rgb_nodes']):,}", SUB, 'end'),
             mark(x, y, BLUE, 'circle'), text(x + 12, y + 6, f'{m:.3f}', BLUE, weight=600)]
save('fig06_lut_storage', '每轴 n 个采样点，RGB float32 需要 12 n³ 字节',
     '网格从 17³ 加密到 129³，理论容量从 0.056 MiB 增至 24.567 MiB。', 345, body)
