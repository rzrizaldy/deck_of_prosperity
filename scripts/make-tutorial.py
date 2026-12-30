#!/usr/bin/env python3
"""Rebuild the narrated tutorial videos, subtitles and posters with one command:

    python3 scripts/make-tutorial.py                 # everything, both languages
    python3 scripts/make-tutorial.py --locales en --from compose

Steps: build -> voice -> record -> compose -> check. --from skips the earlier ones.
Edit scripts/tutorial/script.json for the words and scripts/tutorial/compose.py for the camera.

Needs: python3 with numpy, opencv, Pillow, fontTools and brotli; ffmpeg; Playwright's Chromium;
and tmp/voice-venv (see scripts/render-voice.py) for the local voice and the transcript check.
Everything runs on this computer. Work files go to tmp/tutorial, results to
public/assets/tutorial and release/tutorial.
"""
import argparse
import json
import os
import shutil
import subprocess as sp
import sys
import time
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
WORK = REPO / 'tmp/tutorial'
VENV = REPO / 'tmp/voice-venv/bin/python'
sys.path.insert(0, str(REPO / 'scripts/tutorial'))
STEPS = ['build', 'voice', 'record', 'compose', 'check']


def build():
    sp.run(['npx', 'vite', 'build', '--outDir', 'tmp/tutorial/dist', '--emptyOutDir'], cwd=REPO, check=True)
    # pack-assets.mjs works on ../dist, so run a copy beside this build and leave the real dist alone.
    (WORK / 'scripts').mkdir(parents=True, exist_ok=True)
    shutil.copy(REPO / 'scripts/pack-assets.mjs', WORK / 'scripts')
    sp.run(['node', str(WORK / 'scripts/pack-assets.mjs')], check=True)


def record(locales, scenes, port):
    url = f'http://127.0.0.1:{port}'
    server = sp.Popen(['node', 'node_modules/vite/bin/vite.js', 'preview', '--outDir', 'tmp/tutorial/dist', '--host', '127.0.0.1',
                       '--port', str(port), '--strictPort'], cwd=REPO, stdout=sp.DEVNULL)
    try:
        for _ in range(50):
            try:
                urllib.request.urlopen(url)
                break
            except OSError:
                assert server.poll() is None, f'Port {port} is taken'
                time.sleep(.2)
        env = {**os.environ, 'DECK_TUTORIAL': str(WORK), 'DECK_TUTORIAL_LOCALES': ','.join(locales), 'GAME_TEST_URL': url}
        if scenes:
            env['DECK_TUTORIAL_SCENES'] = scenes
        sp.run(['npx', 'playwright', 'test', 'tutorial.spec.ts', '--project=desktop', '--workers=2'], cwd=REPO, env=env, check=True)
    finally:
        server.terminate()
        server.wait()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--locales', default='id,en')
    ap.add_argument('--from', dest='first', choices=STEPS, default='build')
    ap.add_argument('--to', dest='last', choices=STEPS, default='check')
    ap.add_argument('--scenes', default='', help='record only these scenes, e.g. table,shop')
    ap.add_argument('--port', type=int, default=5311)
    args = ap.parse_args()
    todo = STEPS[STEPS.index(args.first):STEPS.index(args.last) + 1]
    locales = args.locales.split(',')
    script = json.loads((REPO / 'scripts/tutorial/script.json').read_text())
    WORK.mkdir(parents=True, exist_ok=True)
    local = {**os.environ, 'HF_HUB_OFFLINE': '1'}
    if 'build' in todo:
        build()
    if 'voice' in todo:
        sp.run([VENV, 'scripts/tutorial/voice.py', '--locales', args.locales], cwd=REPO, env=local, check=True)
    if 'record' in todo:
        from compose import timeline
        for locale in locales:
            (WORK / f'timeline-{locale}.json').write_text(json.dumps(timeline(script, locale, WORK), indent=1))
        record(locales, args.scenes, args.port)
    if 'compose' in todo:
        jobs = [sp.Popen([sys.executable, '-c', 'import sys,json;from pathlib import Path;from compose import render;'
                          'r=Path(sys.argv[1]);render(r,r/"tmp/tutorial",json.loads((r/"scripts/tutorial/script.json").read_text()),sys.argv[2])',
                          str(REPO), locale], cwd=REPO / 'scripts/tutorial') for locale in locales]
        assert all([job.wait() == 0 for job in jobs]), 'Compose failed'
    if 'check' in todo:
        sp.run([VENV, 'scripts/tutorial/check.py', '--locales', args.locales], cwd=REPO, env=local, check=True)


if __name__ == '__main__':
    main()
