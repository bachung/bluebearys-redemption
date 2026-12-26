"""Cuts and layers the impact recordings into one file, assets/sfx.mp3, and writes js/sfxmap.js.

    python build_sfx.py SOURCE_DIR ../assets ../js

SOURCE_DIR holds 44.1 kHz mono wavs of Kenney's "Impact Sounds" and "RPG Audio" packs (CC0, kenney.nl).
Every sound in the game is a stack of these pieces, so no two hits come out the same:
  snick  the blade biting: the first few milliseconds, all treble
  thwack the smack of cloth and stuffing: what a small speaker can actually play
  whump  the weight behind it
  tear   threads giving way after the blow
"""
import sys, os, subprocess, numpy as np, scipy.signal as sg
from scipy.io import wavfile
SRC, OUT, JS = sys.argv[1:4]; FS = 44100; rng = np.random.default_rng(7)

def load(n):
    fs, x = wavfile.read(f'{SRC}/{n}.wav'); assert fs == FS; x = x.astype(float) / 32768; return x.mean(1) if x.ndim > 1 else x
def hp(x, f, o=2): return sg.sosfilt(sg.butter(o, f, 'high', fs=FS, output='sos'), x)
def lp(x, f, o=2): return sg.sosfilt(sg.butter(o, f, 'low', fs=FS, output='sos'), x)
def bp(x, a, b, o=2): return hp(lp(x, b, o), a, o)
def ptc(x, r): n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x)
def sat(x, k): return np.tanh(x * k) / np.tanh(k)
def nrm(x, p=1.0): return x * p / (np.abs(x).max() + 1e-9)
def hit(x, pre=.0015):
    """Start right on the attack, so layers land together: a loose stack sounds soft."""
    e = np.abs(x); i = int(np.argmax(e > e.max() * .30)); return x[max(0, i - int(pre * FS)):]
def dec(x, d, hold=0.0):
    t = np.arange(len(x)) / FS; return x * np.where(t < hold, 1, np.exp(-(t - hold) / d))
def fit(x, s):
    n = int(s * FS); y = np.zeros(n); m = min(n, len(x)); y[:m] = x[:m]; f = int(.012 * FS); y[-f:] *= np.linspace(1, 0, f); y[:30] *= np.linspace(0, 1, 30); return y
def mix(s, *L):
    y = np.zeros(int(s * FS))
    for x, g, at in L: i = int(at * FS); m = min(len(x), len(y) - i); y[i:i + m] += x[:m] * g
    return y
def crackle(s, n, a, b, d):
    """Threads popping, thick at first and then a few stragglers."""
    x = np.zeros(int(s * FS))
    for t in np.minimum(rng.exponential(d, n), s - .01):
        i = int(t * FS); L = int(rng.uniform(.0008, .004) * FS); g = np.exp(-t / d) * rng.uniform(.3, 1); m = min(L, len(x) - i); x[i:i + m] += rng.standard_normal(m) * g * np.linspace(1, 0, m)
    return nrm(bp(x, a, b))
def sweep(f0, f1, s, d): t = np.arange(int(s * FS)) / FS; f = f1 + (f0 - f1) * np.exp(-t / .028); return np.sin(2 * np.pi * np.cumsum(f) / FS) * np.exp(-t / d)

B = {}
def put(k, x, lev=.95): B.setdefault(k, []).append(nrm(x, lev))
punchM = [hit(load(f'impact_punch_medium_{i:03d}')) for i in range(5)]; punchH = [hit(load(f'impact_punch_heavy_{i:03d}')) for i in range(5)]; softH = [hit(load(f'impact_soft_heavy_{i:03d}')) for i in range(5)]
plank = [hit(load(f'impact_plank_medium_{i:03d}')) for i in range(5)]; woodL = [hit(load(f'impact_wood_light_{i:03d}')) for i in range(5)]; woodH = [hit(load(f'impact_wood_heavy_{i:03d}')) for i in range(5)]
tin = [hit(load(f'impact_tin_medium_{i:03d}')) for i in range(5)]; plateL = [hit(load(f'impact_plate_light_{i:03d}')) for i in range(5)]; plateM = [hit(load(f'impact_plate_medium_{i:03d}')) for i in range(5)]; plateH = [hit(load(f'impact_plate_heavy_{i:03d}')) for i in range(5)]
metL = [hit(load(f'impact_metal_light_{i:03d}')) for i in range(5)]; metM = [hit(load(f'impact_metal_medium_{i:03d}')) for i in range(5)]; metH = [hit(load(f'impact_metal_heavy_{i:03d}')) for i in range(5)]
slice2 = hit(load('knife_slice_2')); chop = hit(load('chop')); cloth = [load(f'cloth_{i}') for i in (1, 2, 3, 4)]

for i in range(5):
    r = [1, 1.12, .92, 1.2, .97][i]
    put('snick', mix(.10, (nrm(dec(hp(ptc(slice2, r), 1800), .022, .004)), .9, 0), (nrm(dec(hp(chop, 1200), .018)), .55, 0), (nrm(hp(woodL[i], 1500)), .5, 0)))
    body = sat(nrm(ptc(punchM[i], 1.15)), 3.2)   # drive brings out the smack that laptop speakers can play
    put('thwack', mix(.20, (dec(hp(body, 110), .055, .012), 1, 0), (nrm(dec(bp(plank[i], 600, 4000), .035)), 1.05, 0), (nrm(dec(bp(rng.standard_normal(9000), 700, 3200), .026, .004)), .62, 0)))
    put('whump', mix(.34, (dec(sat(nrm(punchH[i]), 2.4), .10, .03), 1, 0), (sat(sweep(150, 52, .3, .11), 1.8), .55, 0), (nrm(lp(softH[i], 400)), .45, 0)))
    put('tear', mix(.30, (crackle(.28, 90, 1500, 7000, .05), .9, 0), (nrm(dec(hp(cloth[i % 4][int(.02 * FS):], 700), .09)), .5, .01)))
    put('knock', mix(.24, (sat(nrm(woodH[i]), 2.6), .9, 0), (nrm(dec(tin[i], .05)), .5, 0), (nrm(dec(bp(plank[i], 300, 2500), .04)), .6, 0)))
    put('clang', mix(.34, (nrm(dec(metL[i], .07)), .60, 0), (nrm(plateL[i]), .8, 0), (nrm(dec(metM[i], .05)), .5, 0)))
    put('pot', mix(.40, (nrm(plateH[i]), .7, 0), (nrm(plateM[i]), .8, 0), (nrm(hp(tin[i], 700)), .6, .002)))
    put('chop', mix(.18, (nrm(dec(hp(metH[i], 600), .03)), .8, 0), (nrm(dec(hp(ptc(slice2, .8), 2500), .02)), .7, .018), (nrm(hp(woodL[i], 1000)), .7, .018)))   # two blades closing
def air(s, f0, f1, bw, peak=.45):
    """A blade through the air. The noise is one wide, smooth hump that slides up as the swing arrives and down as it leaves: a narrow band whistles, and cutting the top off sounds like it is behind a door."""
    n = int(s * FS); N = 1024; F, T, Z = sg.stft(rng.standard_normal(n + N), FS, nperseg=N, noverlap=N * 3 // 4); u = np.clip(T / s, 0, 1); w = np.where(u < peak, u / peak, (1 - u) / (1 - peak)); fc = f0 * (f1 / f0) ** (np.sin(w * np.pi / 2) ** 1.5)
    o = np.log2(np.maximum(F, 20)[:, None] / fc[None, :]); Z *= np.sqrt(1000 / np.maximum(F, 60))[:, None] * np.exp(-o ** 2 / (2 * np.where(o > 0, bw * 1.2, bw * 1.0) ** 2)); x = sg.istft(Z, FS, nperseg=N, noverlap=N * 3 // 4)[1][:n]; v = np.linspace(0, 1, n); q = np.where(v < peak, v / peak, (1 - v) / (1 - peak)); return x * np.sin(q * np.pi / 2) ** 2.4
for i in range(5):
    put('whoosh', air(.21, 580, 1450, 1.15)); put('gale', air(.36, 420, 1200, 1.2, .5))
for i in range(3):
    put('smash', mix(.62, (sat(nrm(plateH[i]), 1.8), .7, 0), (sat(nrm(punchH[i + 1]), 3), .9, 0), (nrm(plank[i]), .6, .012), (nrm(dec(bp(plank[i + 1], 400, 5000), .05)), .5, .05), (crackle(.5, 110, 900, 6000, .12), .6, .01), (nrm(hp(woodL[i], 800)), .4, .11), (nrm(hp(woodL[i + 1], 800)), .3, .19)))
for g, n in (('grass', 'footstep_grass'), ('wood', 'footstep_wood'), ('stone', 'footstep_concrete'), ('rug', 'footstep_carpet')):
    for i in range(4): put('st_' + g, fit(hit(load(f'{n}_{i:03d}'), .004), .20))

GAP = int(.06 * FS); y = [np.zeros(int(.05 * FS))]; pos = len(y[0]); mark = np.zeros(int(.05 * FS)); mark[:40] = .9; y.append(mark); T0 = pos; pos += len(mark); M = {}
for k, L in B.items():
    M[k] = []
    for x in L: x = fit(x, len(x) / FS); M[k].append([round((pos - T0) / FS, 5), round(len(x) / FS, 4)]); y += [x, np.zeros(GAP)]; pos += len(x) + GAP
y = np.concatenate(y); wavfile.write('/tmp/_sfx.wav' if len(sys.argv) < 5 else sys.argv[4], FS, (np.clip(y, -1, 1) * 32767).astype(np.int16)); w = '/tmp/_sfx.wav' if len(sys.argv) < 5 else sys.argv[4]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ac', '1', '-b:a', '160k', f'{OUT}/sfx.mp3'], check=True)
with open(f'{JS}/sfxmap.js', 'w') as f:
    f.write('// Written by tools/build_sfx.py: where each piece starts (seconds after the marker click) and how long it is.\nexport const SFX = {\n' + ',\n'.join(f'  {k}: {str(v).replace(" ", "")}' for k, v in M.items()) + '\n};\n')
print(f'{len(y) / FS:.1f}s, {os.path.getsize(OUT + "/sfx.mp3") // 1024} KB, {sum(map(len, B.values()))} pieces')
