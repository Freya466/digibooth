#!/usr/bin/env python3
"""Generates the themes' sound files (themes/<id>/sounds/*.mp3).

Every sound is synthesised here from tones and filtered noise, so nothing is licensed from anyone. To use a
different sound, replace its file (same name) or point the slot in theme.json at a new one: no code changes.

    python3 tools/make-sounds.py            (needs numpy and ffmpeg)
"""
import os
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
ROOT = os.path.join(os.path.dirname(__file__), '..', 'themes')
rng = np.random.default_rng(7)


# ---- building blocks ---------------------------------------------------------

def t(dur):
    return np.arange(int(dur * SR)) / SR


def silence(dur):
    return np.zeros(int(dur * SR))


def noise(dur):
    return rng.uniform(-1, 1, int(dur * SR))


def env(n, attack=0.002, decay=0.1, curve=1.0):
    """Fast attack, exponential decay (decay = time to fall to about 5%)."""
    x = np.arange(n) / SR
    a = np.clip(x / max(attack, 1e-4), 0, 1)
    d = np.exp(-3 * np.maximum(x - attack, 0) / max(decay, 1e-4)) ** curve
    return a * d


def fade(sig, fin=0.005, fout=0.02):
    n = len(sig)
    i, o = int(fin * SR), int(fout * SR)
    g = np.ones(n)
    if i: g[:i] = np.linspace(0, 1, i)
    if o: g[-o:] *= np.linspace(1, 0, o)
    return sig * g


def biquad(x, kind, f0, q=0.707):
    """RBJ cookbook filter. f0 may be a number or an array (a sweep)."""
    f0 = np.broadcast_to(np.asarray(f0, dtype=float), x.shape)
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    for i in range(len(x)):
        w = 2 * np.pi * min(f0[i], SR * 0.45) / SR
        cw, alpha = np.cos(w), np.sin(w) / (2 * q)
        if kind == 'lp':
            b0, b1, b2 = (1 - cw) / 2, 1 - cw, (1 - cw) / 2
        elif kind == 'hp':
            b0, b1, b2 = (1 + cw) / 2, -(1 + cw), (1 + cw) / 2
        else:  # band pass, 0 dB peak
            b0, b1, b2 = alpha, 0.0, -alpha
        a0, a1, a2 = 1 + alpha, -2 * cw, 1 - alpha
        yi = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0
        x2, x1, y2, y1 = x1, x[i], y1, yi
        y[i] = yi
    return y


def sine(freq, dur, phase=0.0):
    f = np.broadcast_to(np.asarray(freq, dtype=float), (int(dur * SR),))
    return np.sin(2 * np.pi * np.cumsum(f) / SR + phase)


def square(freq, dur, soft=6):
    """A band-limited-ish square: odd harmonics up to `soft`."""
    out = np.zeros(int(dur * SR))
    for k in range(1, soft * 2, 2):
        out += sine(np.asarray(freq) * k, dur) / k
    return out * 0.8


def bell(freq, dur, decay=0.6):
    """A soft glassy bell: a sine plus two inharmonic partials."""
    n = int(dur * SR)
    s = sine(freq, dur) + 0.35 * sine(freq * 2.76, dur) * env(n, 0.001, decay * 0.4) + 0.15 * sine(freq * 5.4, dur) * env(n, 0.001, decay * 0.2)
    return s * env(n, 0.003, decay)


def place(base, sig, at, gain=1.0):
    i = int(at * SR)
    end = min(len(base), i + len(sig))
    base[i:end] += sig[: end - i] * gain
    return base


def click(freq=3000, dur=0.012, q=1.2):
    n = noise(dur)
    return biquad(n, 'bp', freq, q) * env(len(n), 0.0005, dur * 0.5)


def reverb(sig, size=0.12, mix=0.18):
    """A cheap room: a few decaying taps."""
    out = sig.copy()
    for k, d in enumerate((0.023, 0.037, 0.051, 0.073, 0.097)):
        delay = int(d * SR * size / 0.12)
        out[delay:] += sig[:-delay] * mix * (0.7 ** k)
    return out


def write(theme, name, sig, peak=0.8):
    sig = fade(sig)
    sig = sig / (np.max(np.abs(sig)) or 1) * peak
    folder = os.path.join(ROOT, theme, 'sounds')
    os.makedirs(folder, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
        with wave.open(tmp.name, 'wb') as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((sig * 32767).astype('<i2').tobytes())
    out = os.path.join(folder, name + '.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp.name, '-codec:a', 'libmp3lame', '-b:a', '96k', out], check=True)
    os.unlink(tmp.name)
    print(f'{theme}/sounds/{name}.mp3  {len(sig) / SR:.2f}s  {os.path.getsize(out) // 1024} KB')


# ---- Minimal Editorial: soft paper, wood and quiet mechanics -----------------------

def editorial():
    # countdown: a soft wooden tick
    n = noise(0.06)
    tick = biquad(n, 'bp', 1800, 2.5) * env(len(n), 0.0008, 0.018) + 0.6 * sine(620, 0.06) * env(len(n), 0.001, 0.025)
    write('editorial', 'countdown', reverb(tick, mix=0.12), peak=0.45)

    # shutter: a quiet leaf shutter, open and close
    s = silence(0.16)
    place(s, click(2600, 0.018, 1.5), 0.0)
    place(s, biquad(noise(0.05), 'bp', 900, 0.9) * env(int(0.05 * SR), 0.001, 0.02), 0.002, 0.5)
    place(s, click(3400, 0.014, 1.8), 0.07, 0.8)
    write('editorial', 'shutter', reverb(s, mix=0.1), peak=0.6)

    # print: paper feeding through soft rollers
    d = 1.5
    n = noise(d)
    feed = biquad(n, 'bp', 1400 + 300 * np.sin(2 * np.pi * 0.7 * t(d)), 0.8) * 0.5
    feed *= np.clip(t(d) / 0.15, 0, 1) * np.clip((d - t(d)) / 0.25, 0, 1)
    hum = 0.25 * sine(110, d) * np.clip(t(d) / 0.1, 0, 1) * np.clip((d - t(d)) / 0.2, 0, 1)
    p = feed + hum
    place(p, click(1500, 0.03, 1.0), d - 0.08, 0.6)
    write('editorial', 'print', p, peak=0.4)

    # enter: a linen curtain drawn aside
    d = 0.55
    sweep = np.linspace(700, 2600, int(d * SR))
    sw = biquad(noise(d), 'bp', sweep, 0.7) * np.sin(np.pi * np.clip(t(d) / d, 0, 1)) ** 1.5
    write('editorial', 'enter', sw, peak=0.45)

    # switch: a page turning
    d = 0.5
    sweep = np.linspace(3500, 900, int(d * SR))
    page = biquad(noise(d), 'bp', sweep, 0.6) * np.sin(np.pi * np.clip(t(d) / d, 0, 1)) ** 2
    place(page, click(2200, 0.02, 1.0), 0.42, 0.5)
    write('editorial', 'switch', page, peak=0.45)

    # sticker: a light paper tap
    n = noise(0.05)
    tap = biquad(n, 'bp', 1200, 1.4) * env(len(n), 0.0008, 0.015)
    write('editorial', 'sticker', tap, peak=0.4)

    # save: a single soft bell
    write('editorial', 'save', reverb(bell(1046.5, 1.2, 0.7), size=0.2, mix=0.2), peak=0.35)


# ---- Y2K Digicam: beeps, a digital shutter, an inkjet, a startup chime ------------

def y2k():
    # countdown: the digicam self-timer beep
    b = square(2093, 0.09, soft=3) * env(int(0.09 * SR), 0.002, 0.08, 0.5)
    write('y2k', 'countdown', b, peak=0.35)

    # shutter: the fake shutter sound a digicam plays, then a little confirmation blip
    s = silence(0.3)
    place(s, click(4200, 0.02, 1.2), 0.0)
    place(s, biquad(noise(0.06), 'hp', 1500) * env(int(0.06 * SR), 0.001, 0.03), 0.003, 0.6)
    place(s, click(5200, 0.016, 1.6), 0.06, 0.8)
    blip = square(2637, 0.05, soft=2) * env(int(0.05 * SR), 0.002, 0.04)
    place(s, blip, 0.17, 0.35)
    write('y2k', 'shutter', s, peak=0.55)

    # print: an inkjet printer, the head buzzing across in passes
    d = 2.2
    p = silence(d)
    motor = 0.3 * square(170, d, soft=4) * np.clip(t(d) / 0.08, 0, 1) * np.clip((d - t(d)) / 0.1, 0, 1)
    motor = biquad(motor, 'lp', 1400)
    p += motor
    for k in range(10):  # head passes: a rising-and-falling whine
        at = 0.08 + k * 0.205
        pd = 0.17
        f = 900 + 500 * np.sin(np.pi * np.clip(t(pd) / pd, 0, 1))
        whine = square(f, pd, soft=3) * np.sin(np.pi * t(pd) / pd) * 0.2
        place(p, whine, at)
        place(p, click(3000, 0.012, 2.0), at + pd, 0.4)
    write('y2k', 'print', p, peak=0.4)

    # enter: a sparkly startup chime (a rising major arpeggio over a pad)
    d = 1.1
    c = silence(d)
    for i, f in enumerate((523.25, 659.25, 783.99, 1046.5)):
        place(c, bell(f, d - i * 0.07, 0.8), i * 0.07, 0.6)
    pad = sum(sine(f, d) for f in (261.63, 392.0, 523.25)) * np.sin(np.pi * np.clip(t(d) / d, 0, 1)) * 0.25
    c += pad
    write('y2k', 'enter', reverb(c, size=0.2, mix=0.25), peak=0.4)

    # switch: changing channel, a burst of TV static with a click
    d = 0.5
    st = biquad(noise(d), 'hp', 900) * np.concatenate([np.ones(int(0.35 * SR)), np.linspace(1, 0, int(d * SR) - int(0.35 * SR))])
    place(st, click(1800, 0.02, 0.8), 0.0, 1.5)
    write('y2k', 'switch', st, peak=0.32)

    # sticker: a bubble pop
    d = 0.08
    pop = sine(np.linspace(500, 1500, int(d * SR)), d) * env(int(d * SR), 0.001, 0.04)
    write('y2k', 'sticker', pop, peak=0.45)

    # save: a happy three-note chime
    d = 0.9
    ch = silence(d)
    for i, f in enumerate((1318.5, 1568.0, 2093.0)):
        place(ch, bell(f, d - i * 0.1, 0.5), i * 0.1, 0.7)
    write('y2k', 'save', reverb(ch, mix=0.2), peak=0.35)


# ---- Retro Rock: vinyl, tape decks, an old booth motor, a jukebox -------------------------------------------------

def crackle(dur, density=60, gain=0.5):
    out = silence(dur)
    n = int(dur * density)
    for _ in range(n):
        place(out, click(rng.uniform(1500, 6000), 0.004, 2.0), rng.uniform(0, dur - 0.01), gain * rng.uniform(0.2, 1))
    return out


def retro():
    # countdown: a wall-clock tick
    tick = click(2400, 0.03, 3.0) + 0.5 * sine(1200, 0.03) * env(int(0.03 * SR), 0.0008, 0.01)
    write('retro', 'countdown', reverb(tick, mix=0.15), peak=0.4)

    # shutter: a tape-deck key going down, a low clunk
    s = silence(0.22)
    place(s, sine(np.linspace(140, 70, int(0.12 * SR)), 0.12) * env(int(0.12 * SR), 0.001, 0.06), 0.0)
    place(s, click(1800, 0.025, 1.2), 0.0, 0.8)
    place(s, click(3200, 0.015, 1.5), 0.09, 0.5)
    write('retro', 'shutter', reverb(s, mix=0.12), peak=0.6)

    # print: an old booth's motor and rollers, then the strip drops into the tray
    d = 1.9
    motor = biquad(square(55, d, soft=6), 'lp', 600) * 0.4
    rattle = biquad(noise(d), 'bp', 900 + 200 * np.sin(2 * np.pi * 13 * t(d)), 1.2) * 0.25
    p = (motor + rattle) * np.clip(t(d) / 0.12, 0, 1) * np.clip((d - 0.35 - t(d)) / 0.12, 0, 1)
    place(p, sine(np.linspace(180, 60, int(0.15 * SR)), 0.15) * env(int(0.15 * SR), 0.001, 0.08), d - 0.28, 0.9)
    place(p, click(1200, 0.04, 0.9), d - 0.28, 0.6)
    write('retro', 'print', p, peak=0.45)

    # enter: the needle drops on a record: a thump, then crackle over a soft hiss
    d = 1.0
    e = biquad(noise(d), 'lp', 3000) * 0.05 * np.clip((d - t(d)) / 0.3, 0, 1)
    place(e, sine(np.linspace(110, 50, int(0.12 * SR)), 0.12) * env(int(0.12 * SR), 0.001, 0.06), 0.02, 0.9)
    e += crackle(d, 45, 0.35) * np.clip((d - t(d)) / 0.3, 0, 1)
    write('retro', 'enter', e, peak=0.45)

    # switch: a record scratch, back and forth
    d = 0.42
    sweep = 1200 + 1100 * np.sin(2 * np.pi * 3.2 * t(d) - 1.2)
    sc = biquad(noise(d), 'bp', sweep, 3.0) * np.sin(np.pi * np.clip(t(d) / d, 0, 1)) ** 0.7
    write('retro', 'switch', sc, peak=0.45)

    # sticker: a strip of tape torn off
    d = 0.2
    tear = biquad(noise(d), 'hp', 1800) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 90 * t(d)))) * env(int(d * SR), 0.005, 0.14)
    write('retro', 'sticker', tear, peak=0.35)

    # save: a jukebox ding, two notes
    d = 1.1
    ding = silence(d)
    place(ding, bell(1568.0, d, 0.7), 0.0, 0.8)
    place(ding, bell(2093.0, d - 0.12, 0.7), 0.12, 0.7)
    write('retro', 'save', reverb(ding, size=0.2, mix=0.2), peak=0.35)


# ---- A Little Artsy: paper, scissors, a typewriter and a music box ------------------

def artsy():
    # countdown: a small mantel-clock tick
    tick = click(3000, 0.035, 2.5) + 0.4 * sine(1500, 0.035) * env(int(0.035 * SR), 0.0008, 0.01)
    write('artsy', 'countdown', reverb(tick, size=0.15, mix=0.18), peak=0.38)

    # shutter: a soft old camera, a cloth-damped click
    s = silence(0.18)
    place(s, biquad(click(1800, 0.03, 0.9), 'lp', 2500), 0.0)
    place(s, biquad(noise(0.06), 'bp', 700, 0.8) * env(int(0.06 * SR), 0.001, 0.025), 0.004, 0.5)
    place(s, click(2400, 0.016, 1.4), 0.08, 0.6)
    write('artsy', 'shutter', reverb(s, mix=0.12), peak=0.55)

    # print: a typewriter: keys in a little rhythm, then the carriage bell and return
    d = 1.7
    p = silence(d)
    at = 0.02
    while at < d - 0.45:
        k = click(rng.uniform(1600, 2400), 0.03, 1.6) + 0.4 * sine(np.linspace(220, 120, int(0.03 * SR)), 0.03) * env(int(0.03 * SR), 0.0008, 0.012)
        place(p, k, at, rng.uniform(0.6, 1.0))
        at += rng.choice([0.07, 0.09, 0.11, 0.16])
    place(p, bell(2637.0, 0.4, 0.5), d - 0.42, 0.45)
    sweep = np.linspace(500, 1400, int(0.25 * SR))
    place(p, biquad(noise(0.25), 'bp', sweep, 1.5) * env(int(0.25 * SR), 0.01, 0.15), d - 0.3, 0.4)
    write('artsy', 'print', p, peak=0.45)

    # enter: album pages rustling as the velvet curtain is drawn
    d = 0.7
    sweep = np.linspace(2400, 900, int(d * SR))
    r = biquad(noise(d), 'bp', sweep, 0.8) * np.sin(np.pi * np.clip(t(d) / d, 0, 1)) ** 1.2
    r *= 0.7 + 0.3 * np.sin(2 * np.pi * 9 * t(d))
    write('artsy', 'enter', r, peak=0.42)

    # switch: one heavy album page turned over
    d = 0.6
    sweep = np.linspace(2600, 700, int(d * SR))
    page = biquad(noise(d), 'bp', sweep, 0.7) * np.sin(np.pi * np.clip(t(d) / d, 0, 1)) ** 1.8
    place(page, biquad(click(900, 0.04, 0.8), 'lp', 1500), 0.52, 0.6)
    write('artsy', 'switch', page, peak=0.45)

    # sticker: a scissors snip
    s = silence(0.16)
    for at, f in [(0.0, 4200), (0.06, 3600)]:
        place(s, biquad(noise(0.05), 'hp', f) * env(int(0.05 * SR), 0.0006, 0.018), at, 0.9)
        place(s, click(f * 0.7, 0.01, 2.0), at + 0.02, 0.5)
    write('artsy', 'sticker', s, peak=0.38)

    # save: a few notes of a music box
    d = 1.6
    mb = silence(d)
    for i, f in enumerate([1318.5, 1568.0, 2093.0, 1760.0]):
        place(mb, bell(f, d - i * 0.16, 0.55) + 0.25 * bell(f * 2.01, d - i * 0.16, 0.3), i * 0.16, 0.7)
    write('artsy', 'save', reverb(mb, size=0.22, mix=0.25), peak=0.32)


if __name__ == '__main__':
    editorial()
    y2k()
    retro()
    artsy()
