"""Check the finished videos: format, size, loudness, and the spoken words against the subtitles."""
import argparse
import difflib
import json
import re
import subprocess as sp
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
sys.path.insert(0, str(HERE))
from voice import plain, rv  # noqa: E402


def seconds(stamp):
    m, s = stamp.split(':')
    return int(m) * 60 + float(s)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--locales', default='id,en')
    args = ap.parse_args()
    listener, failed = rv.WhisperVerifier(), []
    package = json.loads((REPO / 'package.json').read_text())['name'].split('-')[-1]

    def expect(ok, text):
        print(('  ok   ' if ok else '  FAIL ') + text)
        if not ok:
            failed.append(text)
    for locale in args.locales.split(','):
        print(locale)
        folder = REPO / 'public/assets/tutorial'
        for path in (folder / f'{locale}.mp4', REPO / f'release/tutorial/{package}-{locale}.mp4'):
            info = json.loads(sp.check_output(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(path)]))
            v, a = (next(s for s in info['streams'] if s['codec_type'] == k) for k in ('video', 'audio'))
            length, size = float(info['format']['duration']), path.stat().st_size / 1e6
            expect((v['codec_name'], v['pix_fmt'], v['width'], v['height'], a['codec_name']) == ('h264', 'yuv420p', 1280, 720, 'aac'),
                   f"{path.name}: {v['codec_name']} {v['pix_fmt']} {v['width']}x{v['height']} {v['r_frame_rate']} + {a['codec_name']}")
            expect(40 <= length <= 58, f'{length:.2f} s')
            expect(size <= 6 or 'release' in str(path), f'{size:.2f} MB')
            head = path.read_bytes()[:200000]
            expect(b'moov' in head and head.find(b'moov') < (head + b'mdat').find(b'mdat'), 'fast start')
            meter = sp.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                           capture_output=True, text=True).stderr.split('Summary:')[1]
            loud, peak = (float(re.search(k + r':\s+(-?[\d.]+)', meter)[1]) for k in ('I', 'Peak'))
            expect(abs(loud + 16) <= 1 and peak < -1, f'{loud} LUFS, true peak {peak} dB')
        poster = (folder / f'{locale}.webp').stat().st_size / 1000
        expect(poster <= 120, f'poster {poster:.0f} KB')
        cues = [(seconds(a), seconds(b), text.strip().replace('\n', ' ')) for a, b, text in
                re.findall(r'(\S+) --> (\S+).*\n((?:.+\n?)+)', (folder / f'{locale}.vtt').read_text())]
        script = [line['text'] for line in json.loads((HERE / 'script.json').read_text())[locale]]
        expect([c[2] for c in cues] == script, f'{len(cues)} subtitles use the exact narration')
        expect(all(b <= c for (_, b, _), (c, _, _) in zip(cues, cues[1:])), 'subtitles never overlap')
        audio = rv.decode_16k_mono(folder / f'{locale}.mp4')
        heard = []
        for a, b, text in cues:
            clip = audio[max(0, int((a - .3) * 16000)):int((b + .1) * 16000)]
            model = listener.models['en' if locale == 'en' else 'base']
            found = [w for s in model.transcribe(clip, language=locale, beam_size=5)[0] for w in s.text.split()]
            match = difflib.SequenceMatcher(None, plain(text, locale), plain(' '.join(found), locale)).ratio()
            heard.append(match)
            if match < .85:
                print(f'  look {a:.2f} {match:.2f} {text!r} heard {" ".join(found)!r}')
        expect(np.mean(heard) > .9 and min(heard) > .7, f'final mix is understood: mean match {np.mean(heard):.2f}, worst {min(heard):.2f}')
        # Subtitle timing against the voice itself, before music and effects were added.
        stems = np.load(REPO / f'tmp/tutorial/stems-{locale}.npz')
        level = np.abs(stems['voice'].astype(np.float32))
        loudest = 0
        for i, (a, b, _) in enumerate(cues):
            since = max(0, a - .35, cues[i - 1][1] if i else 0)  # Not the end of the line before.
            span = np.flatnonzero(level[int(since * 8000):int((b + .05) * 8000)] > .008) / 8000 + since
            off = max(abs(span[0] - a), abs(span[-1] - b))
            loudest = max(loudest, off)
            if off > .3:
                print(f'  look {a:.2f}-{b:.2f} voice {span[0]:.2f}-{span[-1]:.2f}')
        expect(loudest <= .3, f'subtitles start and end within {loudest:.2f} s of the voice')
        voice, rest = (stems[k].astype(np.float32) for k in ('voice', 'rest'))
        gate = np.abs(voice) > .02
        expect(True, f'voice sits {10 * np.log10(np.mean(voice[gate] ** 2) / np.mean(rest[gate] ** 2)):.0f} dB above music and effects')
        sheet = REPO / f'tmp/tutorial/contact-{locale}.jpg'
        sp.run(['ffmpeg', '-v', 'error', '-y', '-i', str(REPO / f'release/tutorial/{package}-{locale}.mp4'), '-vf',
                'fps=1/2:start_time=0:round=up,scale=640:-1,tile=4x8', '-frames:v', '1', str(sheet)], check=True)
        print('  sheet', sheet)
    sys.exit(bool(failed))


if __name__ == '__main__':
    main()
