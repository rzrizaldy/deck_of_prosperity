"""Narrate the tutorial locally: OmniVoice with Azah's synthetic anchor, checked by faster-whisper.

Run by make-tutorial.py inside tmp/voice-venv. Writes one trimmed take per line plus
word times to tmp/tutorial/voice/<locale>/. A line is only rendered again when its text changes.
"""
import argparse
import importlib.util
import json
import re
import sys
import zlib
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfiltfilt

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
spec = importlib.util.spec_from_file_location('render_voice', REPO / 'scripts/render-voice.py')
rv = importlib.util.module_from_spec(spec)
sys.modules['render_voice'] = rv
spec.loader.exec_module(rv)

NUMBERS = {'id': {'50': 'lima puluh', '2': 'dua', '100': 'seratus', '200': 'dua ratus', '7': 'tujuh', '6': 'enam',
                  '5': 'lima', '3': 'tiga', '4': 'empat', '8': 'delapan', '1400': 'seribu empat ratus'},
           'en': {'50': 'fifty', '2': 'two', '100': 'one hundred', '200': 'two hundred', '7': 'seven', '6': 'six',
                  '6s': 'sixes', '5': 'five', '3': 'three', '4': 'four', '8': 'eight', '1400': 'fourteen hundred'}}


def plain(text, locale):
    text = re.sub(r'(?<=\d)\s*[.,](?=\d)', '', text.lower())
    text = re.sub(r'\d+s?', lambda m: NUMBERS[locale].get(m[0], m[0]), text)
    if locale == 'en':
        text = text.replace('color', 'colour')
    else:
        text = text.replace('score', 'skor')  # The small model spells Indonesian its own way.
    # Compare letters only: it also splits and joins words differently (giliran mu / giliranmu).
    return re.sub(r'[^a-z0-9]', '', text)


def timed(text, heard, locale):
    """Word times for the script. Digits are spelled out first, or every number would lose its place."""
    joined = []
    for word, a, b in heard:
        if joined and re.match(r'\s*[.,]\d', word):
            word, a = joined[-1][0] + word.strip(), joined.pop()[1]
        joined.append((word, a, b))
    return rv.word_spans(text, [(plain(w, locale), a, b) for w, a, b in joined])


def trim(audio, rate):
    audio = sosfiltfilt(butter(2, 75, 'highpass', fs=rate, output='sos'), audio)
    hop = rate // 200
    level = np.array([np.sqrt(np.mean(audio[i:i + hop] ** 2)) for i in range(0, len(audio) - hop, hop)])
    loud = np.flatnonzero(level > level.max() * .03)
    a, b = max(0, loud[0] * hop - rate // 50), min(len(audio), (loud[-1] + 1) * hop + rate // 16)
    audio = audio[a:b].copy()
    fade = rate // 100
    audio[:fade] *= np.linspace(0, 1, fade)
    audio[-fade:] *= np.linspace(1, 0, fade)
    return (audio * .1 / np.sqrt(np.mean(audio ** 2))).astype(np.float32)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--work', type=Path, default=REPO / 'tmp/tutorial')
    ap.add_argument('--locales', default='id,en')
    ap.add_argument('--takes', type=int, default=4)
    ap.add_argument('--source-dir', type=Path, help='use finished takes from here (<line id>.wav) instead of the local voice')
    args = ap.parse_args()
    script = json.loads((HERE / 'script.json').read_text())
    backend = verifier = None
    for locale in args.locales.split(','):
        out = args.work / 'voice' / locale
        out.mkdir(parents=True, exist_ok=True)
        for line in script[locale]:
            meta = out / f"{line['id']}.json"
            if args.source_dir:
                verifier = verifier or rv.WhisperVerifier()
                audio, rate = sf.read(args.source_dir / f"{line['id']}.wav", dtype='float32', always_2d=True)
                audio = trim(audio.mean(axis=1), rate)
                wav = out / f"{line['id']}.wav"
                sf.write(wav, audio, rate)
                heard = verifier.words(wav, locale)
                said = ' '.join(w for w, _, _ in heard)
                match = rv.difflib.SequenceMatcher(None, plain(line['text'], locale), plain(said, locale)).ratio()
                print(f"{locale}/{line['id']}: {len(audio) / rate:.2f}s match {match:.2f} {said!r}", flush=True)
                meta.write_text(json.dumps({'text': line['text'], 'heard': said, 'match': round(match, 3), 'seconds': len(audio) / rate,
                                            'words': timed(line['text'], heard, locale), 'raw': heard}, indent=1))
                continue
            if meta.exists() and json.loads(meta.read_text())['text'] == line['text']:
                old = json.loads(meta.read_text())
                if 'raw' not in old:
                    verifier = verifier or rv.WhisperVerifier()
                    old['raw'] = verifier.words(out / f"{line['id']}.wav", locale)
                old['words'] = timed(line['text'], old['raw'], locale)
                meta.write_text(json.dumps(old, indent=1))
                continue
            if backend is None:
                backend = rv.OmniVoiceBackend(anchor_dir=REPO / 'tmp/voice-anchors')
                verifier = verifier or rv.WhisperVerifier()
            import mlx.core as mx
            ref_wav, ref_text, tokens = backend._get_anchor('azah', locale)
            best = None
            for take in range(args.takes):
                mx.random.seed(1000 + zlib.crc32(f"tutorial/{locale}/{line['id']}/{line['text']}".encode()) % 100000 + take * 137)
                ref = {'ref_tokens': tokens} if tokens is not None else {'ref_audio': str(ref_wav)}
                made = list(backend.model.generate(text=line.get('say', line['text']), language=locale, num_steps=24 if take == 0 else 32,
                                                   guidance_scale=2.0 + .1 * (take % 3), ref_text=ref_text, **ref))[0]
                rate = getattr(made, 'sample_rate', None) or backend.sample_rate
                audio = trim(np.array(made.audio, dtype=np.float32), rate)
                wav = out / f"{line['id']}.take.wav"
                sf.write(wav, audio, rate)
                heard = verifier.words(wav, locale)
                said = ' '.join(w for w, _, _ in heard)
                match = rv.difflib.SequenceMatcher(None, plain(line['text'], locale), plain(said, locale)).ratio()
                pace = len(line['text'].split()) / (len(audio) / rate)
                print(f"{locale}/{line['id']} take {take + 1}: {len(audio) / rate:.2f}s {pace:.1f} w/s match {match:.2f} {said!r}", flush=True)
                # Clear first. Between equally clear takes prefer an unhurried one.
                rank = match - .06 * max(0, pace - 3.2) - .06 * max(0, 1.9 - pace)
                if best is None or rank > best[0]:
                    best = (rank, match, audio, rate, heard, said)
                if match >= .94 and pace <= 3.4:
                    break
            _, match, audio, rate, heard, said = best
            sf.write(out / f"{line['id']}.wav", audio, rate)
            (out / f"{line['id']}.take.wav").unlink()
            spans = timed(line['text'], heard, locale)
            meta.write_text(json.dumps({'text': line['text'], 'heard': said, 'match': round(match, 3),
                                        'seconds': len(audio) / rate, 'words': spans, 'raw': heard}, indent=1))
        total = sum(json.loads((out / f"{l['id']}.json").read_text())['seconds'] + l['gap'] for l in script[locale])
        print(f'{locale}: {sum(len(l["text"].split()) for l in script[locale])} words, {total:.1f} s with gaps')


if __name__ == '__main__':
    main()
