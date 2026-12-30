import json, os
from PIL import Image, ImageDraw, ImageFont

here = os.path.dirname(os.path.abspath(__file__))
S = 2
fonts = {}


def font(size):
    size = max(1, int(size * S))
    if size not in fonts:
        fonts[size] = ImageFont.truetype('DejaVuSans-Bold.ttf', size)
    return fonts[size]


def render(name):
    ops = json.load(open(os.path.join(here, name + '.json')))
    img = Image.new('RGBA', (1280 * S, 720 * S), (0, 0, 0, 255))
    for op in ops:
        c = op['c'].lstrip('#')
        color = tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) + (int(255 * op['a']),)
        layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        if op['t'] == 'text':
            anchor = {'left': 'lm', 'right': 'rm'}.get(op['align'], 'mm')
            d.text((op['at'][0] * S, op['at'][1] * S), op['text'], font=font(op['size']), fill=color, anchor=anchor)
        else:
            for p in op['paths']:
                pts = [(x * S, y * S) for x, y in p]
                if op['t'] == 'fill' and len(pts) > 2:
                    d.polygon(pts, fill=color)
                elif op['t'] == 'stroke' and len(pts) > 1:
                    d.line(pts, fill=color, width=max(1, int(op['w'] * S)), joint='curve')
        box = layer.getbbox()
        if box:
            img.alpha_composite(layer.crop(box), box[:2])
    return img.resize((960, 540), Image.LANCZOS)


names = ['attract', 'ready', 'warmup', 'rush', 'track', 'orb', 'clutch', 'last', 'reveal', 'results']
images = [render(n) for n in names]
for i in range(0, len(names), 4):
    group = images[i:i + 4]
    sheet = Image.new('RGB', (1928, 540 * ((len(group) + 1) // 2) + 8), (255, 0, 255))
    for j, im in enumerate(group):
        sheet.paste(im, ((j % 2) * 968, (j // 2) * 548))
    sheet.save(os.path.join(here, 'sheet%d.png' % (i // 4)))
