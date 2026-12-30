"""Cut the recorded frames to the narration: camera, rings, taps, labels, subtitles and sound."""
import json
import re
import subprocess as sp
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FPS, W, H, RATE = 30, 1280, 720, 48000
GOLD, CREAM, INK = (241, 197, 99), (255, 252, 240), (23, 59, 57)
LABELS = {
    'id': {'pair': 'Dua angka sama = Pair', 'win': 'Menang di 8 pasar', 'title': 'Cara main', 'sub': 'Semenit bareng Azah'},
    'en': {'pair': 'Same number = Pair', 'win': 'Clear 8 markets = win', 'title': 'How to play', 'sub': 'Learn it in a minute'},
}


def timeline(script, locale, work):
    """Place every line, then choose the cuts in the pauses between them."""
    t, lines = .35, {}
    for line in script[locale]:
        take = json.loads((work / f"voice/{locale}/{line['id']}.json").read_text())
        assert take['text'] == line['text'], 'Render the voice first: ' + line['id']
        assert len(take['words']) == len(line['text'].split()), line['id']
        # Match Azah's higher in-game delivery. Let her perk up a little on the
        # asides, keeping the instructions and the sums at the steadier rate.
        rate = 1
        if locale == 'id':
            rate = 1.06 if line['id'] in ('hello', 'pair', 'flush', 'bye') else 1.04
        lines[line['id']] = {'start': t, 'end': t + take['seconds'] / rate, 'rate': rate,
                             'words': [[t + a / rate, t + b / rate] for a, b in take['words']]}
        t += take['seconds'] / rate + line['gap']
    before = lambda name, lead=.18: lines[name]['start'] - lead
    cuts = [0, before('target'), before('better', .3), before('bad'), lines['close']['words'][4][0] + .32,
            before('win', .1), before('bye'), t]
    frame = lambda x: round(x * FPS) / FPS
    names = ['hello', 'table', 'guide', 'redraw', 'shop', 'city', 'menu']
    scenes = {n: [frame(a), frame(b)] for n, a, b in zip(names, cuts, cuts[1:])}
    return {'seed': script['seed'], 'duration': frame(t), 'lines': lines, 'scenes': scenes}


def shots(tl):
    """Camera moves (time, thing to look at, view width) and highlight rings (thing, from, to)."""
    L, S = tl['lines'], tl['scenes']
    s, e = (lambda n: L[n]['start']), (lambda n: L[n]['end'])
    w = lambda n, i: L[n]['words'][i][0]
    multiply = w('better', 7 if len(L['better']['words']) == 10 else 10)
    camera = {
        'hello': [(0, 'frame', 1280, 0), (.55, 'buddies', 800, 1.3)],
        'table': [(S['table'][0], 'target', 760, 0), (s('plays') - .3, 'hands', 640, .6), (s('hand') - .2, 'hand', 960, .7),
                  (s('play') - .1, 'play', 860, .6), (e('play') + .35, 'tally', 760, .7), (e('times') + .15, 'zone', 980, .6)],
        'guide': [(S['guide'][0], 'rules', 690, 0), (S['guide'][0] + .05, 'rules', 640, 3)],
        'redraw': [(S['redraw'][0], 'hand', 960, 0), (w('bad', 2) + .75, 'play', 860, .45), (s('redraw') + .15, 'hand', 960, .5), (w('redraw', 3) - .25, 'discards', 640, .6),
                   (s('flush') - .25, 'hand', 960, .6), (e('flush') - .35, 'play', 860, .45), (e('flush') + .4, 'tally', 800, .6),
                   (e('sum') + .1, 'zone', 960, .8), (s('district') - .1, 'toast', 900, 1), (s('close') - .2, 'target', 760, .6),
                   (w('close', 2) - .1, 'bank', 680, .6)],
        'shop': [(S['shop'][0], 'offer', 900, 0), (s('next') + .05, 'progress', 720, .5)],
        'city': [(S['city'][0], 'skyline', 880, 0), (S['city'][0] + .02, 'skyline', 820, 4)],
        'menu': [(S['menu'][0], 'frame', 1280, 0)],
    }
    rings = [
        ('table', 'target', w('target', 1), e('target') + .1), ('table', 'hands', s('plays'), e('plays') + .3),
        ('table', 'hand', s('hand') + .1, e('hand')), ('table', 'six', w('pair', 1), w('pair', 2) + .1),
        ('table', 'six2', w('pair', 1), w('pair', 2) + .6), ('table', 'play', s('play'), e('play') + .1),
        ('table', 'chips', s('chips') + .9, e('chips') + .1), ('table', 'mult', w('times', 1), w('times', 2)),
        ('table', 'total', w('times', 3), e('times') + .05),
        ('guide', 'flushRow', s('better') + .1, w('better', 3)), ('guide', 'straightRow', w('better', 4), e('better') + .4),
        ('guide', 'flushRow', multiply + .3, e('better') + .4),
        ('redraw', 'discard', w('bad', 4), e('bad') + .05), ('redraw', 'discards', w('redraw', 3), e('redraw') + .25),
        ('redraw', 'mult', w('big', 3), e('big') + .1), ('redraw', 'total', w('sum', 1) + .1, e('sum')),
        ('redraw', 'toast', s('district') + .5, e('district') + .1), ('redraw', 'target', s('close'), w('close', 2)),
        ('redraw', 'bank', w('close', 2), w('close', 4) + .2),
        ('shop', 'progress', s('next') + .35, e('next') + .2), ('menu', 'start', s('bye') + 1.1, tl['duration']),
    ]
    labels = [('pair', w('pair', 3), s('play') - .1), ('win', s('win') + .15, S['city'][1] - .1)]
    return camera, rings, labels


def fonts(repo, work):
    from fontTools.ttLib import TTFont
    out = work / 'manrope.ttf'
    if not out.exists():
        font = TTFont(repo / 'node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2')
        font.flavor = None
        font.save(out)

    def load(size, weight=800):
        font = ImageFont.truetype(str(out), size)
        font.set_variation_by_axes([weight])
        return font
    return load


ease = lambda x: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, x)))


def view_of(box, width):
    height = width * H / W
    x = min(max(box[0] + box[2] / 2 - width / 2, 0), W - width)
    y = min(max(box[1] + box[3] / 2 - height / 2, 0), H - height)
    return np.array([x, y, width], float)


class Scene:
    def __init__(self, folder, camera, size):
        log = json.loads((folder / 'log.json').read_text())
        self.folder, self.camera, self.sounds = folder, camera, log['sounds']
        self.first = log['frames'][0]['frame']
        self.boxes = [f['boxes'] for f in log['frames']]
        self.taps = log['taps']
        self.cache = (None, None)

    def box(self, name, frame):
        """Where a tracked thing is. Falls back to its nearest appearance so the camera can lead or linger."""
        if name == 'frame':
            return [0, 0, W, H]
        if name == 'skyline':  # The city without the buttons in its corner.
            x, y, w, h = self.box('sky', frame)
            return [x + 50, y, w, h]
        if name == 'rules':  # The pattern list, without the dark edge beside the page.
            x, y, w, h = self.box('patterns', frame)
            return [x - 34, y, w, h]
        i = min(max(frame - self.first, 0), len(self.boxes) - 1)
        for reach in range(len(self.boxes)):
            for j in (i + reach, i - reach):
                if 0 <= j < len(self.boxes) and name in self.boxes[j]:
                    return self.boxes[j][name]
        raise KeyError(f'{name} never appears in {self.folder.name}')

    def view(self, t):
        frame, view = round(t * FPS), None
        for at, name, width, move in self.camera:
            if t < at and view is not None:
                break
            # Aim where the subject will be when the move lands.
            goal = view_of(self.box(name, max(frame, round((at + move) * FPS))), width)
            view = goal if view is None or not move else view + (goal - view) * ease((t - at) / move)
        return view

    def image(self, frame):
        frame = min(max(frame, self.first), self.first + len(self.boxes) - 1)
        if self.cache[0] != frame:
            self.cache = (frame, cv2.imread(str(self.folder / f'{frame:05d}.jpg')))
        return self.cache[1]


def crop(image, view):
    k = image.shape[1] / W
    scale = view[2] * k / W
    m = np.array([[scale, 0, view[0] * k + scale / 2 - .5], [0, scale, view[1] * k + scale / 2 - .5]])
    if scale > 1.4:  # Shrink cleanly before sampling, so small type does not shimmer.
        image = cv2.GaussianBlur(image, (0, 0), scale * .32)
    return cv2.warpAffine(image, m, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)


def paste(canvas, layer, x, y, alpha=1.):
    x, y = round(x), round(y)
    h, w = layer.shape[:2]
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    if x0 >= x1 or y0 >= y1:
        return
    part = layer[y0 - y:y1 - y, x0 - x:x1 - x].astype(np.float32)
    a = part[..., 3:] / 255 * alpha
    area = canvas[y0:y1, x0:x1]
    area[:] = (area * (1 - a) + part[..., 2::-1] * a).astype(np.uint8)


def drawn(w, h, paint):
    """Paint with PIL at 3x and shrink, for clean curves."""
    image = Image.new('RGBA', (w * 3, h * 3))
    paint(ImageDraw.Draw(image))
    return np.array(image.resize((w, h), Image.LANCZOS))


def spotlight(image, boxes):
    """Dim everything around the ringed things, so a small screen still shows where to look."""
    small = np.zeros((H // 4, W // 4), np.float32)
    for (x, y, w, h), power in boxes:
        spot = np.zeros_like(small)
        cv2.rectangle(spot, (round(x / 4) - 3, round(y / 4) - 3), (round((x + w) / 4) + 3, round((y + h) / 4) + 3), 1, -1)
        small = np.maximum(small, spot)
    power = max(power for _, power in boxes)
    keep = 1 - .27 * power * (1 - cv2.resize(cv2.GaussianBlur(small, (0, 0), 2), (W, H)))
    return (image * keep[..., None]).astype(np.uint8)


def ring(canvas, box, age, left):
    pop = ease(age / .22)
    alpha = min(1, age / .15, max(0, left / .15))
    if alpha <= 0:
        return
    pad = 9 + 16 * (1 - pop) + 2 * np.sin(age * 5)
    x0, y0 = max(7, box[0] - pad), max(7, box[1] - pad)
    x1, y1 = min(W - 7, box[0] + box[2] + pad), min(H - 7, box[1] + box[3] + pad)
    w, h = round(x1 - x0) + 12, round(y1 - y0) + 12
    if min(w, h) < 50:
        return  # The camera has not reached it yet.

    def paint(d):
        r = min(20, h // 3) * 3
        d.rounded_rectangle([3, 3, w * 3 - 4, h * 3 - 4], r, outline=(*INK, 150), width=30)
        d.rounded_rectangle([9, 9, w * 3 - 10, h * 3 - 10], r, outline=(*GOLD, 255), width=17)
    paste(canvas, drawn(w, h, paint), x0 - 6, y0 - 6, alpha)


def finger(canvas, x, y, press, alpha):
    r = 30 - 7 * press
    paste(canvas, drawn(76, 76, lambda d: (
        d.ellipse([(38 - r - 3) * 3, (38 - r) * 3, (38 + r + 3) * 3, (38 + r + 5) * 3], fill=(0, 0, 0, 60)),
        d.ellipse([(38 - r) * 3, (38 - r) * 3, (38 + r) * 3, (38 + r) * 3], fill=(*CREAM, 215), outline=(*GOLD, 255), width=14))),
        x - 38, y - 38, alpha)


def ripple(canvas, x, y, age):
    r = 26 + 60 * ease(age / .4)
    size = round(r * 2 + 16)
    paste(canvas, drawn(size, size, lambda d: d.ellipse([12, 12, size * 3 - 12, size * 3 - 12], outline=(*CREAM, 255), width=18)),
          x - size / 2, y - size / 2, 1 - age / .4)


def pill(text, font, light=True):
    left, top, right, bottom = font.getbbox(text)
    w, h = right + 52, bottom + 26
    image = Image.new('RGBA', (w, h))
    d = ImageDraw.Draw(image)
    d.rounded_rectangle([1, 1, w - 2, h - 2], h / 2, fill=(*(CREAM if light else INK), 245), outline=(*GOLD, 255), width=4)
    d.text((26, 11), text, font=font, fill=(*(INK if light else CREAM), 255))
    return np.array(image)


def wrap(text, limit=42):
    """At most two balanced lines, broken after punctuation when that stays balanced."""
    if len(text) <= limit:
        return [text]
    words = text.split()
    options = [(' '.join(words[:i]), ' '.join(words[i:])) for i in range(1, len(words))]
    options = [o for o in options if max(map(len, o)) <= limit]
    return list(min(options, key=lambda o: abs(len(o[0]) - len(o[1])) - (14 if o[0][-1] in ',.!?' else 0)))


# These lines talk about the hand or something else low on screen, so their subtitles go on top.
RAISED = {'hand', 'same', 'pair', 'play', 'bad', 'redraw', 'flush', 'city', 'district'}


def cues(tl, script, locale):
    order = script[locale]
    for i, line in enumerate(order):
        spot = tl['lines'][line['id']]
        after = tl['lines'][order[i + 1]['id']]['start'] if i + 1 < len(order) else tl['duration']
        yield spot['start'], min(spot['end'] + .15, after - .02), wrap(line['text']), line['id'] in RAISED


def subtitle(lines, font):
    widths = [font.getlength(line) for line in lines]
    w, h = round(max(widths)) + 48, 46 * len(lines) + 20
    image = Image.new('RGBA', (w, h))
    d = ImageDraw.Draw(image)
    d.rounded_rectangle([0, 0, w - 1, h - 1], 16, fill=(10, 32, 30, 215))
    for i, (line, width) in enumerate(zip(lines, widths)):
        d.text(((w - width) / 2, 8 + 46 * i), line, font=font, fill=(*CREAM, 255))
    return np.array(image)


# ---------------------------------------------------------------- sound

def load_audio(path, rate=1):
    shift = ['-af', f'aresample=24000,asetrate={round(rate * 24000)}'] if rate != 1 else []
    raw = sp.run(['ffmpeg', '-v', 'error', '-i', str(path), *shift, '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(raw.stdout, np.float32)


def speed(sound, rate):
    return np.interp(np.arange(0, len(sound) - 1, rate), np.arange(len(sound)), sound)


def effects(repo):
    """The game's sounds, rebuilt from the same samples, notes and levels as src/game/audio.ts."""
    wav = {n: load_audio(repo / f'public/assets/audio/{n}.wav') for n in ('snap', 'slide', 'deal', 'clack', 'thunk', 'coins')}

    def notes(hz, step, hold, gain):
        out = np.zeros(int(RATE * (step * len(hz) + hold + .1)))
        for i, f in enumerate(hz):
            t = np.arange(int(hold * RATE)) / RATE
            env = np.minimum(t / .018, 1) * np.exp(-t / hold * 6)
            a = int(i * step * RATE)
            out[a:a + len(t)] += gain * env * (np.sin(2 * np.pi * f * t) + .22 * np.sin(4 * np.pi * f * t))
        return out

    def mix(*parts):
        out = np.zeros(max(map(len, parts)))
        for part in parts:
            out[:len(part)] += part
        return out
    made = {
        'select': mix(.21 * speed(wav['snap'], 1.24), notes([392], .08, .18, .028)),
        'play': mix(.57 * wav['snap'], notes([294], .11, .34, .038)),
        'discard': mix(1.6 * speed(wav['deal'], .84), notes([247, 196], .09, .2, .024)),
        'draw': mix(1.6 * wav['slide'], notes([262, 330], .1, .26, .032)),
        'shuffle': mix(1.6 * wav['slide'], notes([220, 247, 262, 294], .06, .12, .022)),
        'multiplier': mix(.41 * speed(wav['thunk'], .88), notes([392, 494], .11, .28, .03)),
        'purchase': mix(.57 * wav['snap'], .47 * speed(wav['coins'], 1.32), notes([349, 440, 523], .1, .28, .034)),
        'score': notes([440, 587, 880], .0625, .26, .072),
    }
    made['big'] = mix(made['score'], .83 * wav['coins'])
    for i, k in enumerate([1, 1.2, 1.5, 2, 2.4]):
        made[f'chip{i}'] = mix(.31 * speed(wav['clack'], .9 + .14 * i), notes([293.66 * k], .1, .19, .095))
    return made


def soundtrack(repo, work, locale, tl, sounds):
    n = round(tl['duration'] * RATE)
    voice, fx = np.zeros(n), np.zeros(n)

    def put(track, sound, t):
        a = round(t * RATE)
        part = sound[:max(0, n - a)]
        track[a:a + len(part)] += part
    for name, line in tl['lines'].items():
        put(voice, load_audio(work / f'voice/{locale}/{name}.wav', line.get('rate', 1)), line['start'])
    kit = effects(repo)
    for sound in sounds:
        put(fx, kit[sound['name']], sound['t'])
    song = load_audio(repo / 'public/assets/audio/pasar.mp3')
    music = np.resize(song, n).astype(float)
    music *= .1 / np.sqrt(np.mean(music ** 2))
    # Duck under speech: down quickly just before a line, back slowly after it.
    level = np.full(n // 480 + 1, .20)
    for line in tl['lines'].values():
        level[max(0, int((line['start'] - .08) * 100)):int((line['end'] + .12) * 100)] = .095
    smooth = np.empty_like(level)
    value = .2
    for i, goal in enumerate(level):
        value += (goal - value) * (.16 if goal < value else .045)
        smooth[i] = value
    fade = np.minimum(1, np.minimum(np.arange(n) / RATE / .3, (n - np.arange(n)) / RATE / .8))
    music *= np.interp(np.arange(n), np.arange(len(smooth)) * 480, smooth) * fade
    mix = voice + fx * .55 * fade + music
    wav = work / f'mix-{locale}.wav'
    cmd = ['ffmpeg', '-hide_banner', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-']
    raw = mix.astype(np.float32).tobytes()
    chain = 'acompressor=threshold=-16dB:ratio=2.5:attack=4:release=90,'
    norm = 'loudnorm=I=-16:TP=-2:LRA=11'
    seen = sp.run(cmd + ['-af', chain + norm + ':print_format=json', '-f', 'null', '-'], input=raw, capture_output=True, check=True)
    m = json.loads(re.findall(r'\{[^{}]+\}', seen.stderr.decode())[-1])
    fixed = (f"{chain}volume={-16 - float(m['input_i']):.2f}dB,aresample=192000,"
             f"alimiter=limit=-2.2dB:level=0:attack=2:release=60,aresample={RATE}")
    sp.run(cmd + ['-af', fixed, '-c:a', 'pcm_s16le', str(wav)], input=raw, capture_output=True, check=True)
    np.savez_compressed(work / f'stems-{locale}.npz', voice=voice[::6].astype(np.float16), rest=(fx * .55 * fade + music)[::6].astype(np.float16))
    return wav


# ---------------------------------------------------------------- picture

def render(repo, work, script, locale):
    tl = json.loads((work / f'timeline-{locale}.json').read_text())
    camera, rings, labels = shots(tl)
    scenes = {name: Scene(work / f'frames/{locale}/{name}', camera[name], None) for name in tl['scenes']}
    load = fonts(repo, work)
    tags = {name: pill(LABELS[locale][name], load(38)) for name in ('pair', 'win')}
    subs = [(a, b, subtitle(lines, load(33, 700)), raised) for a, b, lines, raised in cues(tl, script, locale)]
    wav = soundtrack(repo, work, locale, tl, [s for scene in scenes.values() for s in scene.sounds])
    out, social = repo / 'public/assets/tutorial', repo / 'release/tutorial'
    out.mkdir(parents=True, exist_ok=True)
    social.mkdir(parents=True, exist_ok=True)

    def encoder(path, crf, rate):
        return sp.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                         '-i', str(wav), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow',
                         '-crf', str(crf), '-maxrate', rate, '-bufsize', '2M', '-g', '60', '-colorspace', 'bt709', '-color_primaries', 'bt709',
                         '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', '-shortest', str(path)],
                        stdin=sp.PIPE)
    game = json.loads((repo / 'package.json').read_text())['name'].split('-')[-1]
    master = work / f'master-{locale}.mp4'
    plain, burned = encoder(master, 12, '20M'), encoder(social / f'{game}-{locale}.mp4', 19, '4M')
    order = list(scenes)
    previous = None
    for frame in range(round(tl['duration'] * FPS)):
        t = frame / FPS
        name = next(n for n in reversed(order) if t >= tl['scenes'][n][0] - 1e-6)
        scene = scenes[name]
        start = tl['scenes'][name][0]
        view = scene.view(t)
        image = crop(scene.image(frame), view)
        place = lambda b: [(b[0] - view[0]) * W / view[2], (b[1] - view[1]) * W / view[2], b[2] * W / view[2], b[3] * W / view[2]]
        lit = [(place(scene.box(what, frame)), t - a, b - t) for owner, what, a, b in rings if owner == name and a <= t <= b]
        if lit and name != 'menu':
            image = spotlight(image, [(b, min(ease(age / .3), ease(left / .2))) for b, age, left in lit])
        for args in lit:
            ring(image, *args)
        spots = [(tap['frame'] / FPS, tap['box'][0] + tap['box'][2] / 2, tap['box'][1] + tap['box'][3] * .56) for tap in scene.taps]
        for i, (at, x, y) in enumerate(spots):
            if 0 <= t - at < .4:
                px, py, *_ = place([x, y, 0, 0])
                ripple(image, px, py, t - at)
        following = next((i for i, spot in enumerate(spots) if spot[0] >= t), None)
        if following is not None and spots[following][0] - t < .5:
            at, x, y = spots[following]
            near = following and at - spots[following - 1][0] < .75
            ox, oy = spots[following - 1][1:] if near else (x + 50, y + 80)
            span = min(.42, at - spots[following - 1][0]) if near else .42
            go = ease(1 - (at - t - .04) / span)
            px, py, *_ = place([ox + (x - ox) * go, oy + (y - oy) * go, 0, 0])
            finger(image, px, py, max(0, 1 - (at - t) / .08), 1 if near else min(1, (.5 - at + t) / .15))
        elif spots and following is None or following and t - spots[following - 1][0] < .22:
            at, x, y = spots[-1 if following is None else following - 1]
            if t - at < .22:
                px, py, *_ = place([x, y, 0, 0])
                finger(image, px, py, max(0, 1 - (t - at) / .12), 1 - (t - at) / .22)
        for what, a, b in labels:
            if a <= t <= b:
                tag, pop = tags[what], ease((t - a) / .22)
                paste(image, tag, (W * (.76 if what == 'pair' else 1) - tag.shape[1]) / 2, (250 if what == 'pair' else 26) - 24 * (1 - pop), min(pop, (b - t) / .15))
        if previous is not None and t - start < .2 and start > 0:
            image = cv2.addWeighted(image, ease((t - start + 1 / FPS) / .23), previous, 1 - ease((t - start + 1 / FPS) / .23), 0)
        else:
            held = image
        if t - start >= .2 or start == 0:
            previous = held
        plain.stdin.write(image.tobytes())
        for a, b, sub, raised in subs:
            if a <= t < b:
                image = image.copy()
                paste(image, sub, (W - sub.shape[1]) / 2, 22 if raised else H - 22 - sub.shape[0])
        burned.stdin.write(image.tobytes())
    for job in (plain, burned):
        job.stdin.close()
        assert job.wait() == 0
    # Two passes land just under the 6 MB the game allows.
    budget = str(int(5.7e6 * 8 / tl['duration'] - 100e3))
    for step in ('1', '2'):
        sp.run(['ffmpeg', '-v', 'error', '-y', '-i', str(master), '-i', str(wav), '-map', '0:v', '-map', '1:a', '-c:v', 'libx264',
                '-preset', 'slow', '-b:v', budget, '-pass', step, '-passlogfile', str(work / f'pass-{locale}'), '-g', '90', '-pix_fmt', 'yuv420p',
                '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart',
                *(['-f', 'null', '-'] if step == '1' else [str(out / f'{locale}.mp4')])], check=True)
    stamp = lambda t: f'{int(t // 60):02d}:{t % 60:06.3f}'
    (out / f'{locale}.vtt').write_text('WEBVTT\n\n' + '\n'.join(
        f'{stamp(a)} --> {stamp(b)}' + (' line:4%' if raised else '') + '\n' + '\n'.join(lines) + '\n' for a, b, lines, raised in cues(tl, script, locale)))
    poster(repo, scenes, load, locale, out / f'{locale}.webp')


def poster(repo, scenes, load, locale, path):
    city = scenes['city']
    frame = city.first + 5
    x, y, w, h = city.box('sky', frame)
    image = crop(city.image(frame), view_of([x + w * .02, y, w, h], 800))
    shade = (lambda v: v * v * (3 - 2 * v))(np.clip((900 - np.arange(W)) / 560, 0, 1))[None, :, None] * .93
    image = image * (1 - shade) + np.array(CREAM[::-1]) * shade
    still = Image.fromarray(image.astype(np.uint8)[..., ::-1]).convert('RGBA')
    logo = Image.open(repo / 'public/assets/title-prosperity.webp').convert('RGBA')
    logo = logo.crop(logo.getbbox())
    logo.thumbnail((520, 330), Image.LANCZOS)
    still.alpha_composite(logo, (56, 90))
    d = ImageDraw.Draw(still)
    d.text((60, 440), LABELS[locale]['title'], font=load(84), fill=(*INK, 255))
    d.text((64, 548), LABELS[locale]['sub'], font=load(36, 700), fill=(40, 92, 80, 255))
    still.convert('RGB').save(path, quality=80, method=6)
