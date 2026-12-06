import json, math, subprocess, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
P = '/tmp/w/'
IMG = '/tmp/w/img/'
FD = '/tmp/w/fonts/'
def F(n, s): return ImageFont.truetype(FD + n, s)
BRI = 'BricolageGrotesque-Bold.ttf'; INS = 'InstrumentSans-Regular.ttf'; INSB = 'InstrumentSans-Bold.ttf'
TINTA = (36, 28, 30); CAL = (247, 240, 228); FLOR = (244, 56, 104); BUG = (181, 24, 94)
ROSA = (246, 198, 216); MAIZ = (233, 178, 59); HOJA = (30, 74, 56); AGUA = (95, 180, 230)

dur = json.load(open(P + 'dur.json'))
guion = dict(json.load(open(P + 'guion.json')))
PAD = {'s1': 1.0, 's10': 3.2}
VOFF = 0.3  # la voz entra 0.3 s después de empezar la escena
def scene_len(k): return round(dur[k] + PAD.get(k, 0.6), 3)

def ease(x): x = max(0, min(1, x)); return 1 - (1 - x) ** 3
def back(x):
    x = max(0, min(1, x)); c = 1.7
    return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
def prog(t, a, d=0.5): return ease((t - a) / d)

_cache = {}
def load(path, w=None):
    key = (path, w)
    if key not in _cache:
        im = Image.open(path).convert('RGBA')
        if w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        _cache[key] = im
    return _cache[key]

def grad(c1, c2):
    key = ('g', c1, c2)
    if key not in _cache:
        g = Image.new('RGB', (1, H))
        for y in range(H):
            f = y / (H - 1); g.putpixel((0, y), tuple(round(c1[i] * (1 - f) + c2[i] * f) for i in range(3)))
        _cache[key] = g.resize((W, H)).convert('RGBA')
    return _cache[key].copy()

def wrap(d, txt, font, maxw):
    words = txt.split(); lines = []; cur = ''
    for w_ in words:
        t = (cur + ' ' + w_).strip()
        if d.textlength(t, font=font) > maxw and cur: lines.append(cur); cur = w_
        else: cur = t
    if cur: lines.append(cur)
    return lines

def text_block(im, txt, font, y, color, maxw=920, lh=None, alpha=1.0, dy=0, align='center', x=None, shadow=None):
    lay = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    lines = wrap(d, txt, font, maxw); lh = lh or int(font.size * 1.12)
    for i, l in enumerate(lines):
        tw = d.textlength(l, font=font)
        xx = (W - tw) / 2 if align == 'center' else x
        if shadow: d.text((xx + 4, y + dy + i * lh + 5), l, font=font, fill=shadow)
        d.text((xx, y + dy + i * lh), l, font=font, fill=color)
    if alpha < 1: lay.putalpha(lay.getchannel('A').point(lambda a: int(a * alpha)))
    im.alpha_composite(lay)
    return y + len(lines) * lh

def paste(im, src, cx, cy, scale=1.0, alpha=1.0, rot=0):
    s = src
    if scale != 1.0: s = s.resize((max(1, round(src.width * scale)), max(1, round(src.height * scale))), Image.BILINEAR)
    if rot: s = s.rotate(rot, resample=Image.BICUBIC, expand=True)
    if alpha < 1:
        s = s.copy(); s.putalpha(s.getchannel('A').point(lambda a: int(a * alpha)))
    im.alpha_composite(s, (round(cx - s.width / 2), round(cy - s.height / 2)))

def rounded(src, r, border=10, color=TINTA):
    w, h = src.size
    out = Image.new('RGBA', (w + 2 * border, h + 2 * border), (0, 0, 0, 0))
    d = ImageDraw.Draw(out); d.rounded_rectangle((0, 0, out.width - 1, out.height - 1), r + border, fill=color)
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255)
    out.paste(src.convert('RGB'), (border, border), m)
    return out

def phone(name, w=600):
    key = ('ph', name, w)
    if key not in _cache:
        sc = Image.open(P + 'cap/' + name + '.jpg').convert('RGB').resize((w, round(w * 16 / 9)), Image.LANCZOS)
        ph = rounded(sc, 46, 12)
        sh = Image.new('RGBA', (ph.width + 80, ph.height + 80), (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle((40, 52, ph.width + 40, ph.height + 52), 60, fill=(0, 0, 0, 110))
        sh = sh.filter(ImageFilter.GaussianBlur(18)); sh.alpha_composite(ph, (40, 40))
        _cache[key] = sh
    return _cache[key]

def chip(txt, font, fg, bg, pad=(28, 14), border=TINTA, bw=5):
    d = ImageDraw.Draw(Image.new('RGB', (1, 1)))
    tw = d.textlength(txt, font=font); hgt = font.size
    im = Image.new('RGBA', (int(tw + 2 * pad[0] + 2 * bw), int(hgt + 2 * pad[1] + 2 * bw + 10)), (0, 0, 0, 0))
    dd = ImageDraw.Draw(im)
    dd.rounded_rectangle((0, 8, im.width - 1, im.height - 1), im.height // 2, fill=border)
    dd.rounded_rectangle((0, 0, im.width - 1, im.height - 9), im.height // 2, fill=border)
    dd.rounded_rectangle((bw, bw, im.width - 1 - bw, im.height - 9 - bw), (im.height - 9) // 2, fill=bg)
    dd.text((pad[0] + bw, pad[1] + bw - font.size * 0.08), txt, font=font, fill=fg)
    return im

# ---------- subtítulos ----------
SUBF = F(INSB, 44)
def sub_chunks(k):
    txt = guion[k]; words = txt.split(); chunks = []; cur = []
    for w_ in words:
        cur.append(w_)
        if len(' '.join(cur)) > 34 or w_[-1] in '.:?!,' and len(' '.join(cur)) > 18:
            chunks.append(' '.join(cur)); cur = []
    if cur: chunks.append(' '.join(cur))
    total = sum(len(c) for c in chunks); t = VOFF; out = []
    for c in chunks:
        d_ = dur[k] * len(c) / total; out.append((t, t + d_, c)); t += d_
    return out
SUBS = {}
def subtitle(im, k, t, dark=False):
    if k not in SUBS: SUBS[k] = sub_chunks(k)
    for a, b, c in SUBS[k]:
        if a <= t < b + 0.05:
            d = ImageDraw.Draw(im); lines = wrap(d, c, SUBF, 900)
            y0 = 1600
            for i, l in enumerate(lines):
                tw = d.textlength(l, font=SUBF); x = (W - tw) / 2; y = y0 + i * 58
                d.rounded_rectangle((x - 18, y - 6, x + tw + 18, y + 54), 14, fill=(20, 14, 16, 200))
                d.text((x, y), l, font=SUBF, fill=(255, 248, 235))
            break

def petals(im, t, n=14, seed=1, color=FLOR):
    import random
    r = random.Random(seed); d = ImageDraw.Draw(im)
    for i in range(n):
        x0 = r.uniform(0, W); sp = r.uniform(90, 180); ph = r.uniform(0, H)
        y = (ph + t * sp) % (H + 100) - 50; x = x0 + 40 * math.sin(t * 1.3 + i)
        a = t * 2 + i; s = r.uniform(14, 24)
        pts = [(x + s * math.cos(a), y + s * math.sin(a)), (x + s * 0.5 * math.cos(a + 2.2), y + s * 0.5 * math.sin(a + 2.2)),
               (x - s * math.cos(a), y - s * math.sin(a)), (x + s * 0.5 * math.cos(a - 2.2), y + s * 0.5 * math.sin(a - 2.2))]
        d.polygon(pts, fill=color + (190,))

# ---------- escenas ----------
def s1(t, L):
    im = grad((60, 18, 50), (140, 20, 80)); petals(im, t, 18, 3, ROSA)
    a = back((t - 0.15) / 0.6); f = F(BRI, 112)
    text_block(im, '¿Y si tu colonia', f, 700, CAL, alpha=min(1, a), dy=(1 - a) * 60, shadow=(0, 0, 0, 120))
    b = back((t - 0.7) / 0.6)
    text_block(im, 'tuviera alma?', F(BRI, 128), 830, MAIZ, alpha=max(0, min(1, b)), dy=(1 - b) * 60, shadow=(0, 0, 0, 120))
    return im

def s2(t, L):
    im = grad(CAL, ROSA); petals(im, t, 10, 5, FLOR)
    bu = load(IMG + 'buga-saluda.webp', 560)
    a = back((t - 0.1) / 0.7); bob = 10 * math.sin(t * 2.4)
    paste(im, bu, W / 2, 1010 + bob + (1 - a) * 300, 0.6 + 0.4 * a, min(1, a * 1.5))
    text_block(im, 'Esta es Buga', F(BRI, 104), 190, TINTA, alpha=prog(t, 0.6), dy=(1 - prog(t, 0.6)) * 40)
    text_block(im, 'la inteligencia artificial de Bugambilias, Puebla', F(INS, 50), 320, BUG, alpha=prog(t, 1.4), maxw=860)
    for i, (tx, at, x, y) in enumerate([('platica con la gente', 6.0, 300, 1430), ('conoce la colonia', 7.6, 770, 1500)]):
        p = back((t - at) / 0.5)
        if p > 0: paste(im, chip(tx, F(INSB, 40), TINTA, (255, 255, 255)), x, y, 0.6 + 0.4 * p, min(1, p))
    return im

def s3(t, L):
    im = grad((44, 30, 70), (120, 30, 80)); petals(im, t, 12, 7, ROSA)
    text_block(im, 'Cada plática siembra una flor', F(BRI, 84), 150, CAL, alpha=prog(t, 0.2), dy=(1 - prog(t, 0.2)) * 40, maxw=900)
    a = ease((t - 0.3) / 0.8); z = 1.0 + 0.04 * t / L
    paste(im, phone('jardin', 560), W / 2, 1010 + (1 - a) * 500, 0.98 * z, min(1, a * 1.4))
    p = ease((t - 5.0) / 2.5); n = int(63 * p)
    if t > 4.6:
        al = prog(t, 4.6)
        box = Image.new('RGBA', (860, 150), (0, 0, 0, 0)); d = ImageDraw.Draw(box)
        d.rounded_rectangle((0, 0, 859, 149), 34, fill=(255, 250, 240, 245), outline=TINTA, width=6)
        d.text((40, 22), f'{n} / 100 flores', font=F(BRI, 54), fill=TINTA)
        d.text((520, 34), 'Día del Paraíso', font=F(INSB, 38), fill=BUG)
        d.rounded_rectangle((40, 100, 820, 124), 12, fill=(230, 220, 205))
        d.rounded_rectangle((40, 100, 40 + int(780 * n / 100), 124), 12, fill=FLOR)
        paste(im, box, W / 2, 1470, 1, al)
    return im

def s4(t, L):
    im = grad(CAL, (250, 228, 200))
    text_block(im, 'Instagram, guía y mapa vivo', F(BRI, 84), 150, TINTA, alpha=prog(t, 0.1), maxw=920)
    # tarjetas
    ig = Image.new('RGBA', (440, 560), (0, 0, 0, 0)); d = ImageDraw.Draw(ig)
    d.rounded_rectangle((0, 0, 439, 559), 40, fill=BUG, outline=TINTA, width=8)
    logo = load(IMG + 'logo-blanco.webp', 300); ig.alpha_composite(logo, ((440 - logo.width) // 2, 120))
    d.text((220, 330), '@en.bugambilias', font=F(INSB, 38), fill=CAL, anchor='mm')
    d.text((220, 400), 'Instagram', font=F(BRI, 56), fill=MAIZ, anchor='mm')
    gu = rounded(Image.open('/tmp/w/img/p01.webp').convert('RGB').resize((380, 587)), 24, 8)
    ma = phone('mapa', 430)
    items = [(ig, 300, 640, -6, 0.88, 0.8), (gu, 790, 680, 5, 0.88, 2.8), (ma, W / 2, 1170, 0, 0.72, 6.0)]
    for src, x, y, rot, sc, at in items:
        p = back((t - at) / 0.6)
        if p > 0: paste(im, src, x, y + (1 - min(1, p)) * 200, sc * (0.7 + 0.3 * p), min(1, p * 1.3), rot)
    if t > 3.6:
        paste(im, chip('300 ejemplares', F(INSB, 36), TINTA, MAIZ), 800, 990 if t < 6 else 400, 1, prog(t, 3.6) if t < 6 else 1 - prog(t, 6, 0.3))
    if t > 7.0:
        paste(im, chip('Calpulli = el barrio, en náhuatl', F(INSB, 36), CAL, TINTA), W / 2, 1500, 1, prog(t, 7.0))
    return im

def s5(t, L):
    im = grad((255, 236, 180), (240, 190, 90))
    text_block(im, 'Tu negocio, recomendado y en el Sol del día', F(BRI, 78), 150, TINTA, alpha=prog(t, 0.1), maxw=920)
    a = ease((t - 0.2) / 0.7); sw = ease((t - 5.6) / 0.6)
    paste(im, phone('solcard', 560), W / 2 - 600 * sw, 1020 + (1 - a) * 400, 0.98, min(1, a * 1.3))
    if sw > 0: paste(im, phone('juego', 560), W / 2 + 600 * (1 - sw), 1020, 0.98, 1)
    if t > 6.8: paste(im, chip('su juego y su premio', F(INSB, 40), CAL, FLOR), W / 2, 1500, 1, prog(t, 6.8))
    return im

def bubble(txt, mine, w=560):
    f = F(INS, 40); d = ImageDraw.Draw(Image.new('RGB', (1, 1))); lines = wrap(d, txt, f, w - 70)
    h = 40 + len(lines) * 50
    im = Image.new('RGBA', (w, h + 10), (0, 0, 0, 0)); dd = ImageDraw.Draw(im)
    dd.rounded_rectangle((0, 0, w - 1, h), 34, fill=BUG if mine else (255, 255, 255), outline=TINTA, width=0 if mine else 5)
    for i, l in enumerate(lines): dd.text((34, 20 + i * 50), l, font=f, fill=(255, 255, 255) if mine else TINTA)
    return im

def s6(t, L):
    im = grad(CAL, (220, 236, 250))
    text_block(im, 'Tu contenido, en piloto automático', F(BRI, 82), 150, TINTA, alpha=prog(t, 0.1), maxw=900)
    bu = load(IMG + 'buga-cafe.webp', 330); paste(im, bu, 230, 1020 + 8 * math.sin(t * 2), 1, prog(t, 0.3))
    b1 = bubble('Buga, hazme una promo para el puente', True); b2 = bubble('¡Va! Aquí está tu borrador', False, 520)
    p1 = back((t - 2.2) / 0.5); p2 = back((t - 3.6) / 0.5)
    if p1 > 0: paste(im, b1, 720, 560, 0.7 + 0.3 * min(1, p1), min(1, p1))
    if p2 > 0: paste(im, b2, 690, 730, 0.7 + 0.3 * min(1, p2), min(1, p2))
    st = load(P + 'cap/story1.png'); p3 = back((t - 4.4) / 0.6)
    if p3 > 0: paste(im, st, 720, 1080, 0.72 * min(1, p3) + 0.001, min(1, p3), -3)
    if t > 6.8:
        paste(im, chip('a veces no le atina a la primera…', F(INSB, 36), TINTA, (255, 255, 255)), W / 2, 1450, 1, prog(t, 6.8))
    if t > 9.0:
        paste(im, chip('…pero aprende de tu negocio', F(INSB, 36), CAL, HOJA), W / 2, 1530, 1, prog(t, 9.0))
    return im

def s7(t, L):
    im = grad((30, 74, 56), (18, 46, 36)); petals(im, t, 8, 9, (124, 196, 127))
    text_block(im, 'Y funciona', F(BRI, 100), 230, CAL, alpha=prog(t, 0.1))
    p = ease((t - 1.6) / 2.0); n = int(270 * p)
    if t > 1.4:
        text_block(im, f'{n}', F(BRI, 260), 470, MAIZ, alpha=prog(t, 1.4))
        text_block(im, 'cuentas alcanzadas con una sola publicación', F(INS, 46), 780, CAL, alpha=prog(t, 1.8), maxw=800)
    if t > 5.0:
        a = back((t - 5.0) / 0.6)
        text_block(im, '9 de cada 10', F(BRI, 150), 1010, (255, 255, 255), alpha=min(1, a), dy=(1 - min(1, a)) * 40)
        text_block(im, 'no seguían la cuenta', F(INS, 50), 1190, CAL, alpha=prog(t, 5.4))
    text_block(im, 'Post de Simbiosis Mx en @en.bugambilias · nov 2026', F(INS, 30), 1400, (190, 220, 200), alpha=prog(t, 2.0))
    return im

def card(nombre, precio, extra, bg, fg, w=900, h=230):
    im = Image.new('RGBA', (w, h + 12), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 12, w - 1, h + 11), 40, fill=TINTA); d.rounded_rectangle((0, 0, w - 1, h - 1), 40, fill=bg, outline=TINTA, width=8)
    d.text((50, 40), nombre, font=F(BRI, 76), fill=fg); d.text((52, 140), extra, font=F(INS, 36), fill=fg)
    d.text((w - 50, 60), precio, font=F(BRI, 70), fill=fg, anchor='ra'); d.text((w - 50, 140), 'al mes', font=F(INS, 34), fill=fg, anchor='ra')
    return im

def s8(t, L):
    im = grad(CAL, ROSA)
    text_block(im, 'Tres formas de unirte', F(BRI, 92), 170, TINTA, alpha=prog(t, 0.1))
    cards = [(card('Raíz', '$300', 'tu lugar en el jardín', (223, 241, 216), TINTA), 640, 1.9),
             (card('Lluvia', '$650', 'tu nube y tu sección en la Guía', (207, 234, 248), TINTA), 930, 4.6),
             (card('Sol', '$1,200', 'tu día, tu juego · pocos lugares', MAIZ, TINTA), 1220, 6.6)]
    for c, y, at in cards:
        p = back((t - at) / 0.55)
        if p > 0: paste(im, c, W / 2 + (1 - min(1, p)) * 700, y, 1, min(1, p * 1.5))
    return im

def s9(t, L):
    im = grad((90, 14, 60), (40, 10, 30)); petals(im, t, 16, 11, MAIZ)
    a = back((t - 0.2) / 0.8)
    seal = Image.new('RGBA', (600, 600), (0, 0, 0, 0)); d = ImageDraw.Draw(seal)
    for i in range(36):
        ang = i * 10 * math.pi / 180; d.polygon([(300, 300), (300 + 300 * math.cos(ang - .05), 300 + 300 * math.sin(ang - .05)), (300 + 300 * math.cos(ang + .05), 300 + 300 * math.sin(ang + .05))], fill=(255, 215, 122, 140))
    d.ellipse((70, 70, 530, 530), fill=MAIZ, outline=TINTA, width=10)
    d.text((300, 255), '20', font=F(BRI, 190), fill=TINTA, anchor='mm'); d.text((300, 395), 'FUNDADORES', font=F(INSB, 44), fill=TINTA, anchor='mm')
    paste(im, seal, W / 2, 720, 0.4 + 0.6 * min(1, a), min(1, a * 1.4), (t * 6) % 360 * 0)
    text_block(im, 'Fundadores del Paraíso', F(BRI, 76), 1100, CAL, alpha=prog(t, 1.0))
    for i, (tx, at) in enumerate([('Precio congelado por un año', 3.2), ('Tu nombre en el Códice de la colonia', 5.0)]):
        p = back((t - at) / 0.5)
        if p > 0: paste(im, chip(tx, F(INSB, 42), TINTA, CAL), W / 2, 1310 + i * 115, 0.7 + 0.3 * min(1, p), min(1, p))
    return im

def s10(t, L):
    im = grad(CAL, ROSA); petals(im, t, 14, 13, FLOR)
    bu = load(IMG + 'buga-celebra.webp', 520); a = back((t - 0.1) / 0.6)
    paste(im, bu, W / 2, 760 + 12 * math.sin(t * 3), 0.6 + 0.4 * min(1, a), min(1, a * 1.5))
    text_block(im, 'Siembra tu negocio en el jardín de Buga', F(BRI, 80), 1130, TINTA, alpha=prog(t, 0.6), maxw=880)
    if t > 1.6:
        paste(im, chip('WhatsApp  222 262 4376', F(BRI, 60), (255, 255, 255), (37, 164, 92), pad=(40, 22)), W / 2, 1420, 1, prog(t, 1.6))
    if t > 2.4:
        text_block(im, '@en.bugambilias', F(INSB, 48), 1560, BUG, alpha=prog(t, 2.4))
    return im

SCENES = [('s1', s1), ('s2', s2), ('s3', s3), ('s4', s4), ('s5', s5), ('s6', s6), ('s7', s7), ('s8', s8), ('s9', s9), ('s10', s10)]
NOSUB = {'s1'}

def render_scene(k, fn):
    L = scene_len(k); n = round(L * FPS); out = P + f'esc/{k}.mp4'; tmp = P + f'esc/{k}.tmp.mp4'
    os.makedirs(P + 'esc', exist_ok=True)
    pr = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', str(FPS), tmp], stdin=subprocess.PIPE)
    for i in range(n):
        t = i / FPS; im = fn(t, L)
        if k not in NOSUB: subtitle(im, k, t)
        # fundido de entrada/salida a negro suave entre escenas
        fade = min(1, t / 0.18, (L - t) / 0.18)
        rgb = im.convert('RGB')
        if fade < 1: rgb = Image.blend(Image.new('RGB', (W, H), (0, 0, 0)), rgb, max(0, fade))
        pr.stdin.write(rgb.tobytes())
    pr.stdin.close(); pr.wait()
    if pr.returncode == 0: os.replace(tmp, out)
    print(k, L, 'ok' if pr.returncode == 0 else 'ERROR', flush=True)

if __name__ == '__main__':
    if sys.argv[1] == 'frames':
        # cuadros de prueba: escena:tiempo
        for spec in sys.argv[2:]:
            k, tt = spec.split(':'); fn = dict(SCENES)[k]; L = scene_len(k); im = fn(float(tt), L)
            if k not in NOSUB: subtitle(im, k, float(tt))
            im.convert('RGB').save(P + f'prueba_{k}_{tt}.jpg', quality=85)
    else:
        for k, fn in SCENES:
            if sys.argv[1] in ('all', k): render_scene(k, fn)
