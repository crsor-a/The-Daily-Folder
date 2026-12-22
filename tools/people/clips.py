"""Pulls the motion capture the people kit uses out of the npm package ara3d 0.31.0 (MIT; motion from mocap.cs.cmu.edu).
  python tools/people/clips.py <ara3d/package/dist/index.js>
Each clip keeps every bone's turn away from a standing rest pose, 30 times a second."""
import base64, gzip, json, re, struct, sys
import numpy as np
s = open(sys.argv[1], encoding='utf8').read(); KEEP = {'walk': 'walk', 'model_walk': 'strut', 'walk_slouch': 'amble', 'sit_down': 'sitDown', 'sit_idle': 'sit', 'laugh_hard': 'laugh'}
num = lambda t: float(t); meta = {}; body = b''
def obj(t, name):
    i = t.index(name + ':{') + len(name) + 1; d = 0
    for j in range(i, len(t)):
        d += (t[j] == '{') - (t[j] == '}')
        if not d: break
    return {k: [float(x) for x in v.split(',')] for k, v in re.findall(r'(\w+):\[([^\]]*)\]', t[i:j])}
for src, out in KEEP.items():
    i = s.index(src + ':{duration'); t = s[i:i + 200000]; n = int(re.search(r'frames:(\d+)', t)[1]); dur = float(re.search(r'duration:([\d.]+)', t)[1]); bones = re.findall(r'`(\w+)`', re.search(r'bones:\[([^\]]*)\]', t)[1])
    g = lambda k: np.frombuffer(base64.b64decode(re.search(k + r':`([^`]*)`', t)[1]), '<i2')
    q = g('rot').reshape(n, len(bones), 4).astype(float); q /= np.linalg.norm(q, axis=2, keepdims=True); h = g('hips').reshape(n, 3) / 1e4
    for f in range(1, n): q[f] *= np.where((q[f] * q[f - 1]).sum(1, keepdims=True) < 0, -1, 1)
    m = round(dur * 30) + 1; at = np.linspace(0, n - 1, m); a = np.floor(at).astype(int); b = np.minimum(a + 1, n - 1); k = (at - a)[:, None, None]
    q = q[a] * (1 - k) + q[b] * k; q /= np.linalg.norm(q, axis=2, keepdims=True); h = h[a] * (1 - k[:, 0]) + h[b] * k[:, 0]
    tr = re.search(r'travel:\[([^\]]*)\]', t[:t.index('frames')]); end = t.index('rot:`') 
    meta[out] = {'seconds': dur, 'loop': 'loop:!0' in t[:80], 'frames': m, 'travel': [float(x) for x in tr[1].split(',')] if tr else None, 'bones': bones, 'dir': obj(t, 'dir'), 'bias': obj(t, 'bias'), 'at': len(body)}
    body += np.round(q * 32767).astype('<i2').tobytes() + np.round(h * 1e4).astype('<i2').tobytes(); print(out, n, '->', m, bones[:2], h.min(0).round(2), h.max(0).round(2), len(meta[out]['dir']))
body += b'\0' * (-len(body) % 4); head = json.dumps({'meta': meta, 'toc': {'data': ['i16', 0, len(body) // 2]}}, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
open('public/people/clips.bin', 'wb').write(gzip.compress(struct.pack('<I', len(head)) + head + body, 9, mtime=0))
