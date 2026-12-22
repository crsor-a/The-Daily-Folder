// Draws a city at night, seen from across a river, as one wide picture: bearing left to right, height angle bottom to top.
// Every building is a stack of plain boxes. For each column of the picture we walk down one line on the map, so nothing is approximated but the light.
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#define NF 26
typedef uint32_t u32;
static inline u32 hs(u32 a, u32 b, u32 c, u32 d) { u32 h = a * 374761393u + b * 668265263u + c * 2147483647u + d * 1274126177u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; h *= 2246822519u; return h ^ (h >> 13); }
static inline float rnd(u32 a, u32 b, u32 c, u32 d) { return (hs(a, b, c, d) & 0xffffff) / 16777216.f; }
static inline float mix(float a, float b, float t) { return a + (b - a) * t; }
static inline float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static const float BULB[5][3] = {{1.f, .60f, .28f}, {1.f, .72f, .43f}, {1.f, .83f, .62f}, {1.f, .95f, .86f}, {.78f, .93f, 1.12f}};
// field order: 0 x0 1 x1 2 z0 3 z1 4 y0 5 y1 | 6-8 wall colour | 9 style 10 share lit 11 warmth 12 seed 13 window strength | 14-16 own glow | 17 flood from height 18-20 flood colour | 21 cut (rise per metre along x) 22 dark top metres 23 street glow 24 edge light 25 shine
void city(const float *B, int n, int W, int H, int c0, int c1, float b0, float b1, float e0, float e1, float eye, float turn, float *rgb, float *far) {
  float ct = cosf(turn), st = sinf(turn), de = (e1 - e0) / H, db = (b1 - b0) / W;
  for (int c = c0; c < c1; c++) {
    float b = b0 + (c + .5f) * db, dx = sinf(b), dz = cosf(b), gx = dx * ct - dz * st, gz = dx * st + dz * ct;
    for (int i = 0; i < n; i++) {
      const float *q = B + i * NF; float a0 = q[0] / gx, a1 = q[1] / gx, z0 = q[2] / gz, z1 = q[3] / gz, tx = fminf(a0, a1), tX = fmaxf(a0, a1), tz = fminf(z0, z1), tZ = fmaxf(z0, z1), t = fmaxf(tx, tz), T = fminf(tX, tZ);
      if (!(t < T) || t < 10.f) continue; int side = tx > tz; float px = gx * t, pz = gz * t, u = side ? pz - q[2] : px - q[0], top = q[5] + q[21] * (px - q[0]); if (top <= q[4]) continue;
      float inv = 1.f / t; int r0 = (int)ceilf((atanf((q[4] - eye) * inv) - e0) / de - .5f), r1 = (int)floorf((atanf((top - eye) * inv) - e0) / de - .5f); if (r0 < 0) r0 = 0; if (r1 >= H) r1 = H - 1; if (r1 < r0) continue;
      int style = (int)q[9]; u32 seed = (u32)q[12] * 7u + side; float lean = side ? .62f : 1.f, bw, fh, ww, wh; int run = 0;
      switch (style) { case 0: bw = 3.3f; fh = 3.1f; ww = .44f; wh = .52f; break; case 1: bw = 1.7f; fh = 3.8f; ww = .74f; wh = .56f; run = 1; break; case 2: bw = 1.5f; fh = 3.9f; ww = .9f; wh = .74f; run = 1; break; case 3: bw = 4.4f; fh = 3.9f; ww = .72f; wh = .6f; break; case 5: bw = 2.4f; fh = 3.0f; ww = .8f; wh = .66f; break; default: bw = 0; fh = 1; ww = wh = 0; }
      int bay = bw > 0 ? (int)floorf(u / bw) : 0; float fu = bw > 0 ? u / bw - bay : 0; int inu = bw > 0 && fabsf(fu - .5f) < ww * .5f;
      float pier = style == 0 || style == 1 ? .86f + .28f * rnd(seed, bay, 3, 1) : 1.f, streak = style == 2 || style == 5 ? .6f + .8f * rnd(seed, (int)(u / 7.f), 5, 2) : 1.f, edge = q[24] > 0 && (u < 2.2f || (side ? q[3] - q[2] : q[1] - q[0]) - u < 2.2f) ? q[24] : 0;
      for (int r = r0; r <= r1; r++) {
        float y = eye + t * tanf(e0 + (r + .5f) * de), g = q[23] * (1.15f * expf(-y / 13.f) + .34f * expf(-y / 60.f)), up = y / 300.f; float *o = rgb + 3 * ((long)r * W + c);
        float L[3] = {.0150f + .010f * up + g * 1.f, .0185f + .012f * up + g * .60f, .0270f + .016f * up + g * .30f};
        if (q[17] >= 0 && y > q[17]) { float k = (1.f - .62f * (y - q[17]) / fmaxf(top - q[17], 1.f)) * (.9f + .2f * rnd(seed, bay, (int)(y / 4), 8)); L[0] += q[18] * k; L[1] += q[19] * k; L[2] += q[20] * k; }
        float C[3]; for (int k = 0; k < 3; k++) C[k] = q[6 + k] * L[k] * lean * pier + q[14 + k];
        if (bw > 0 && y < top - q[22]) {
          int fl = (int)floorf((y - q[4]) / fh); float fv = (y - q[4]) / fh - fl;
          if (inu && fabsf(fv - .52f) < wh * .5f) {
            float p, w; u32 id; if (run) { int len = 5 + (int)(rnd(seed, fl, 11, 4) * 22), k = (bay + (int)(rnd(seed, fl, 12, 5) * 40)) / len; float lf = rnd(seed, fl, 13, 6); p = lf < q[10] * .55f ? .93f : lf < q[10] * 1.7f ? .42f : .04f; id = hs(seed, fl, k, 21); w = (id & 0xffff) / 65536.f < p ? 1.f : (rnd(seed, fl, bay, 9) < .025f ? .8f : 0.f); if (w > 0 && rnd(seed, fl, bay, 31) < .1f) w *= .25f; }
            else { id = hs(seed, fl, bay, 22); w = (id & 0xffff) / 65536.f < q[10] ? 1.f : 0.f; }
            if (w > 0) { float s = rnd(id, 1, 2, 3), z = rnd(id, 4, 5, 6) * (run ? .55f : 1.f) + (run ? .45f : 0.f) - q[11]; int k = z < .22f ? 0 : z < .55f ? 1 : z < .82f ? 2 : z < .955f ? 3 : 4; float v = w * q[13] * (run ? .55f + .6f * s : .22f + 1.5f * s * s * s + .3f * s) * lean * (1.1f - .4f * fv); C[0] += BULB[k][0] * v; C[1] += BULB[k][1] * v; C[2] += BULB[k][2] * v; }
            else { float s = q[25] * streak * (.5f + .9f * up); C[0] = C[0] * .4f + .010f * s; C[1] = C[1] * .4f + .013f * s; C[2] = C[2] * .4f + .021f * s; }
          }
        }
        if (edge > 0) { C[0] += edge * .8f; C[1] += edge * .92f; C[2] += edge * 1.1f; }
        o[0] = C[0]; o[1] = C[1]; o[2] = C[2]; far[(long)r * W + c] = t;
      }
    }
  }
}
