import wave, numpy as np
from scipy.signal import butter, sosfiltfilt, find_peaks, correlate

def load_mono(p):
    with wave.open(p, 'rb') as wf:
        sr, n, ch = wf.getframerate(), wf.getnframes(), wf.getnchannels()
        x = np.frombuffer(wf.readframes(n), dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        x = x.reshape(-1, ch).mean(axis=1)
    return x, sr

root = r"C:\Users\Haokun LI\.gemini\antigravity\scratch\video-workflows\demo-a"
x_ren, sr = load_mono(root + r"\analysis\render-audio-audit.wav")
x_src, _  = load_mono(root + r"\v2-bgm-36s-norm.wav")

a = x_ren[8*sr:12*sr]
b = x_src[8*sr:12*sr]
cc = correlate(a, b, mode='full')
lag = int(np.argmax(cc) - (len(b) - 1))
print(f"Systemic audio offset (render vs source WAV): {lag} samples = {lag/sr*1000:.2f} ms ({lag/sr*24:.2f} frames @24fps)")

sos = butter(4, [40/(sr/2), 160/(sr/2)], btype='band', output='sos')
y = sosfiltfilt(sos, x_ren)
hop = int(sr * 0.005)
nf = len(y) // hop
env = np.sqrt(np.mean(y[:nf*hop].reshape(nf, hop)**2, axis=1) + 1e-12)
on = np.maximum(0.0, np.diff(env, prepend=env[0]))
t_axis = np.arange(nf) * 0.005

mask = (t_axis >= 8.5) & (t_axis <= 35.8)
pks, _ = find_peaks(on[mask], distance=int(0.40/0.005), prominence=np.percentile(on[mask], 90)*0.75)
kt = t_axis[mask][pks]

t0, T, FPS = 0.24270, 0.55531, 24
anchors = [
    ("b8  倒计时切入", 8),
    ("b16 美国消失 SLAM", 16),
    ("b22 热线声波切入", 22),
    ("b30 安理会五椅入场", 30),
    ("b38 欧亚重组切入", 38),
    ("b40 裁决卡1 布鲁塞尔", 40),
    ("b41 裁决卡2 北京", 41),
    ("b42 裁决卡3 利雅得", 42),
    ("b48 金句海报", 48),
    ("b56 重启脉冲 SLAM", 56),
]
print("\n--- Post-Render Beat-Sync Audit Table (rendered MP4 audio @24fps) ---")
print(f"{'Anchor':20s} | {'Design(s)':>9s} | {'Frame':>5s} | {'NearestKick(s)':>14s} | {'Err(ms)':>7s} | {'Err(f)':>6s} | Status")
for name, bn in anchors:
    dt = t0 + bn * T
    df = round(dt * FPS)
    nk = float(kt[np.argmin(np.abs(kt - dt))]) if dt >= 8.5 else None
    if nk is None:
        print(f"{name:20s} | {dt:9.3f} | {df:5d} | {'(pre-drop)':>14s} | {'--':>7s} | {'--':>6s} | build")
    else:
        err_ms = (df/FPS - nk) * 1000
        err_f = err_ms / (1000/FPS)
        st = "理想" if abs(err_f) <= 1.5 else ("合格" if abs(err_f) <= 3.0 else "超标")
        print(f"{name:20s} | {dt:9.3f} | {df:5d} | {nk:14.3f} | {err_ms:+7.1f} | {err_f:+6.2f} | {st}")
