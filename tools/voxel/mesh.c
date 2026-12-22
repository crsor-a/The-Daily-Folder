// Merges neighbouring block faces of the same material into flat rectangles.
// vol[x + nx*(y + ny*z)]: 0 is air, anything else a material. It never runs on through a buried cell:
// that saves a tenth of them, but the hidden part shows as a hairline where it meets the far surface. `shell`: what lies outside the volume. 1 = solid (a room seen from inside), 0 = air (an object).
// Writes 8 int16 per rectangle: direction (0 -x, 1 +x, 2 -y, 3 +y, 4 -z, 5 +z), layer, u, v, w, h, material, convex sides (bits: -u +u -v +v).
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
typedef uint8_t u8;
static const u8 *V; static int N[3]; static int SHELL;
static int solid(int x, int y, int z) { if (x < 0 || y < 0 || z < 0 || x >= N[0] || y >= N[1] || z >= N[2]) return SHELL; return V[x + (long)N[0] * (y + (long)N[1] * z)] != 0; }
static int at(int a, int k, int u, int v) { int p[3]; p[a] = k; p[(a + 1) % 3] = u; p[(a + 2) % 3] = v; return solid(p[0], p[1], p[2]); }
long merge(const u8 *vol, const int *n, int shell, int maxlen, int16_t *out, long cap) {
  V = vol; memcpy(N, n, sizeof N); SHELL = shell; long nq = 0; long st[3] = {1, N[0], (long)N[0] * N[1]};
  for (int a = 0; a < 3; a++) {
    int b = (a + 1) % 3, c = (a + 2) % 3, U = N[b], W = N[c]; u8 *m = malloc((long)U * W), *done = malloc((long)U * W);
    for (int s = -1; s <= 1; s += 2) for (int k = 0; k < N[a]; k++) {
      int nk = k + s, edge = nk < 0 || nk >= N[a], any = 0; if (edge && shell) continue;
      for (int v = 0; v < W; v++) for (int u = 0; u < U; u++) { long i = k * st[a] + u * st[b] + v * st[c]; u8 x = vol[i], y = edge ? 0 : vol[i + s * st[a]], r = 0; if (x) { if (!y) { r = x; any = 1; } } m[u + (long)U * v] = r; }
      if (!any) continue; memset(done, 0, (long)U * W);
      for (int v = 0; v < W; v++) for (int u = 0; u < U; u++) {
        long i = u + (long)U * v; u8 r = m[i]; if (!r || done[i]) continue;
        #define OK(j) (m[j] == r && !done[j])
        int w = 1, lw = 1, h = 1, lh = 1; while (u + w < U && w < maxlen && OK(i + w)) { w++; if (m[i + w - 1] == r) lw = w; } w = lw;
        while (v + h < W && h < maxlen) { int ok = 1, real = 0; for (int t = 0; t < w; t++) { long j = i + t + (long)U * h; if (!OK(j)) { ok = 0; break; } if (m[j] == r) real = 1; } if (!ok) break; h++; if (real) lh = h; } h = lh;
        for (int q = 0; q < h; q++) for (int t = 0; t < w; t++) done[i + t + (long)U * q] = 1;
        if (out && nq < cap) {
          int16_t *o = out + nq * 8; o[0] = a * 2 + (s > 0); o[1] = k; o[2] = u; o[3] = v; o[4] = w; o[5] = h; o[6] = r; int f = 0;
          for (int e = 0; e < 4; e++) { int hits = 0; for (int q = 1; q <= 3; q++) { int uu = e == 0 ? u - 1 : e == 1 ? u + w : u + (w - 1) * q / 4, vv = e == 2 ? v - 1 : e == 3 ? v + h : v + (h - 1) * q / 4; if (!at(a, k, uu, vv) && !at(a, nk, uu, vv)) hits++; } if (hits > 1) f |= 1 << e; }
          o[7] = f; }
        nq++;
      }
    }
    free(m); free(done);
  }
  return nq;
}
// Light is kept on a coarser grid than colour. For every light cell under every rectangle: how many of its blocks really face the air, and the box round them.
// r: rectangles as above. lo: the volume's first block, so cells line up between rectangles. out: 5 int16 per cell (count, u0, u1, v0, v1), rectangle after rectangle.
static int fl(int a, int b) { return a >= 0 ? a / b : -((-a + b - 1) / b); }
long cells(const u8 *vol, const int *n, int shell, const int16_t *r, long count, const int *lo, int L, int16_t *out) {
  V = vol; memcpy(N, n, sizeof N); SHELL = shell; long q = 0;
  for (long i = 0; i < count; i++) {
    const int16_t *o = r + i * 8; int a = o[0] >> 1, s = o[0] & 1 ? 1 : -1, b = (a + 1) % 3, c = (a + 2) % 3, k = o[1], u = o[2], v = o[3], w = o[4], h = o[5];
    int cu0 = fl(u + lo[b], L), cu1 = fl(u + w - 1 + lo[b], L), cv0 = fl(v + lo[c], L), cv1 = fl(v + h - 1 + lo[c], L);
    for (int cv = cv0; cv <= cv1; cv++) for (int cu = cu0; cu <= cu1; cu++, q++) {
      int x0 = cu * L - lo[b], x1 = x0 + L, y0 = cv * L - lo[c], y1 = y0 + L; if (x0 < u) x0 = u; if (x1 > u + w) x1 = u + w; if (y0 < v) y0 = v; if (y1 > v + h) y1 = v + h;
      if (out) { int m = 0, e[4] = {32767, -32768, 32767, -32768};
        for (int y = y0; y < y1; y++) for (int x = x0; x < x1; x++) if (at(a, k, x, y) && !at(a, k + s, x, y)) { m++; if (x < e[0]) e[0] = x; if (x + 1 > e[1]) e[1] = x + 1; if (y < e[2]) e[2] = y; if (y + 1 > e[3]) e[3] = y + 1; }
        int16_t *t = out + q * 5; t[0] = m; for (int j = 0; j < 4; j++) t[1 + j] = m ? e[j] : 0; }
    }
  }
  return q;
}
// Packs tiles onto a sheet W wide, each as low as it will go, in the order given. Returns the height used.
int pack(int W, int n, const int *w, const int *h, int *x, int *y) {
  int *top = calloc(W, sizeof(int)), *dq = malloc(sizeof(int) * W), H = 0;
  for (int i = 0; i < n; i++) {
    int best = 1 << 30, bx = 0, a = 0, b = 0;
    for (int c = 0; c < W; c++) { while (b > a && top[dq[b - 1]] <= top[c]) b--; dq[b++] = c; int l = c - w[i] + 1; if (l < 0) continue; while (dq[a] < l) a++; if (top[dq[a]] < best) { best = top[dq[a]]; bx = l; } }
    x[i] = bx; y[i] = best; for (int c = bx; c < bx + w[i]; c++) top[c] = best + h[i]; if (best + h[i] > H) H = best + h[i];
  }
  free(top); free(dq); return H;
}
