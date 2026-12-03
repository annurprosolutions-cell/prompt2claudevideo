"""Generate a 91s instrumental bed (warm pads + soft pulse + whooshes at scene cuts + final swell).
No voiceover is included: the brief has none. Replace/mix a narration track in mux.sh when available."""
import numpy as np, wave
SR = 44100; DUR = 91.0
t = np.arange(int(SR * DUR)) / SR
rng = np.random.default_rng(3)
def note(f): return 440.0 * 2 ** ((f - 69) / 12)
# Chords (MIDI) per 5.6s bar: Am - F - C - G (calm, uplifting)
CH = [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]]
BAR = 5.6
pad = np.zeros_like(t)
for i in range(int(DUR / BAR) + 1):
    t0 = i * BAR; ch = CH[i % 4]
    env = np.clip((t - t0) / 1.6, 0, 1) * np.clip((t0 + BAR + 1.2 - t) / 1.8, 0, 1)
    m = (t >= t0 - 0.1) & (t < t0 + BAR + 1.3)
    for n in ch:
        for det, amp in [(0.997, .5), (1.0, 1), (1.003, .5)]:
            f = note(n) * det
            pad[m] += (np.sin(2 * np.pi * f * t[m]) + .3 * np.sin(4 * np.pi * f * t[m])) * env[m] * amp * .035
    # sub bass
    pad[m] += np.sin(2 * np.pi * note(ch[0] - 12) * t[m]) * env[m] * .07
# gentle arpeggio pluck
arp = np.zeros_like(t)
step = 0.4
for k in range(int(DUR / step)):
    t0 = k * step; ch = CH[int(t0 // BAR) % 4]; n = ch[k % 3] + 12 * (1 + (k // 3) % 2)
    m = (t >= t0) & (t < t0 + 1.0); tt = t[m] - t0
    arp[m] += np.sin(2 * np.pi * note(n) * tt) * np.exp(-tt * 4.5) * .05
arp *= np.clip((t - 5) / 4, 0, 1)          # arp enters after the intro
# soft kick pulse from the hub scene
kick = np.zeros_like(t)
for k in range(int(DUR / 0.8)):
    t0 = 6 + k * 0.8
    if t0 > 82: break
    m = (t >= t0) & (t < t0 + .35); tt = t[m] - t0
    kick[m] += np.sin(2 * np.pi * (48 + 60 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 9) * .16
# whooshes at transitions
def whoosh(t0, d=0.9, amp=.22):
    out = np.zeros_like(t); m = (t >= t0) & (t < t0 + d); tt = (t[m] - t0) / d
    nz = rng.standard_normal(m.sum())
    k = np.ones(40) / 40; nz = np.convolve(nz, k, 'same') * 3 - np.convolve(nz, np.ones(400) / 400, 'same') * 6
    out[m] = nz * np.sin(np.pi * tt) ** 2 * amp
    return out
fx = np.zeros_like(t)
for c in [6.0, 11.0, 21.0, 31.0, 41.0, 51.0, 61.0, 71.0, 77.0, 82.0]:
    fx += whoosh(c - .2)
# final swell + chime
sw = np.zeros_like(t); m = (t >= 80) & (t < 90)
sw[m] = np.sin(2 * np.pi * note(69) * t[m]) * (np.clip((t[m] - 80) / 8, 0, 1) ** 2) * np.clip((91 - t[m]) / 2, 0, 1) * .05
mix = pad + arp + kick + fx + sw
mix *= np.clip(t / 2, 0, 1) * np.clip((DUR - t) / 2.5, 0, 1)
mix = np.tanh(mix * 1.4) * .8
st = np.stack([mix, np.roll(mix, 220)], 1)   # tiny Haas offset for width
with wave.open('bed.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32000).astype('<i2').tobytes())
print('ok')
