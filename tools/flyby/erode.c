// Cuts mountains the way rivers do: rock rises, water runs downhill and carries it off faster where more water has gathered, and slopes too steep to stand slide.
// Built and called by land.py. Heights in metres. After Braun and Willett (2013) for the river law, and the usual droplets for the small gullies.
#include <math.h>
#include <stdlib.h>
#include <string.h>
static const int DX[8] = {1, -1, 0, 0, 1, 1, -1, -1}, DY[8] = {0, 0, 1, -1, 1, -1, 1, -1};
static const double DL[8] = {1, 1, 1, 1, 1.41421356, 1.41421356, 1.41421356, 1.41421356};
typedef struct { double h; int i; } Node;
static void push(Node *q, int *n, double h, int i) { int k = (*n)++; while (k) { int p = (k - 1) >> 1; if (q[p].h <= h) break; q[k] = q[p]; k = p; } q[k].h = h; q[k].i = i; }
static Node pop(Node *q, int *n) { Node top = q[0], last = q[--(*n)]; int k = 0; for (;;) { int c = 2 * k + 1; if (c >= *n) break; if (c + 1 < *n && q[c + 1].h < q[c].h) c++; if (q[c].h >= last.h) break; q[k] = q[c]; k = c; } q[k] = last; return top; }

/* h: heights. up: metres of rise a step. hold: cells that keep their height, where water leaves. area: out, how much ground drains through each cell. */
void rivers(double *h, const double *up, const unsigned char *hold, const double *soft, double *area, int n, double cell, int steps, double K, double m, double steep) {
  int N = n * n, *to = malloc(N * sizeof(int)), *order = malloc(N * sizeof(int)); double *len = malloc(N * sizeof(double)); unsigned char *seen = malloc(N); Node *q = malloc((N + 8) * sizeof(Node));
  for (int s = 0; s < steps; s++) {
    // Flood from the outlets upwards, filling every hollow to its brim (or water would run round in circles): gives every cell somewhere lower to drain to, and an order from the outlets up
    int qn = 0, on = 0; memset(seen, 0, N); for (int i = 0; i < N; i++) if (hold[i]) { push(q, &qn, h[i], i); seen[i] = 1; to[i] = i; len[i] = 1; }
    while (qn) { Node a = pop(q, &qn); order[on++] = a.i; int x = a.i % n, y = a.i / n; for (int k = 0; k < 8; k++) { int u = x + DX[k], v = y + DY[k]; if (u < 0 || v < 0 || u >= n || v >= n) continue; int j = v * n + u; if (seen[j]) continue; seen[j] = 1; to[j] = a.i; len[j] = DL[k] * cell; if (h[j] <= a.h) h[j] = a.h + 1e-4; push(q, &qn, h[j], j); } }
    // Where there's a steeper way down than the way the flood came, water takes that
    for (int i = 0; i < N; i++) if (!hold[i]) { int x = i % n, y = i / n; double best = (h[i] - h[to[i]]) / len[i]; for (int k = 0; k < 8; k++) { int u = x + DX[k], v = y + DY[k]; if (u < 0 || v < 0 || u >= n || v >= n) continue; int j = v * n + u; double g = (h[i] - h[j]) / (DL[k] * cell); if (g > best && g > 0) { best = g; to[i] = j; len[i] = DL[k] * cell; } } }
    // Order again by height along the chosen ways: count down from the outlets
    { int *cnt = calloc(N + 1, sizeof(int)), *kids = malloc(N * sizeof(int)); for (int i = 0; i < N; i++) if (to[i] != i) cnt[to[i] + 1]++; for (int i = 0; i < N; i++) cnt[i + 1] += cnt[i]; int *at = malloc(N * sizeof(int)); memcpy(at, cnt, N * sizeof(int)); for (int i = 0; i < N; i++) if (to[i] != i) kids[at[to[i]]++] = i; on = 0; for (int i = 0; i < N; i++) if (to[i] == i) order[on++] = i; for (int a = 0; a < on; a++) for (int k = cnt[order[a]]; k < cnt[order[a] + 1]; k++) order[on++] = kids[k]; free(cnt); free(kids); free(at); }
    for (int i = 0; i < N; i++) area[i] = cell * cell; for (int a = on - 1; a >= 0; a--) { int i = order[a]; if (to[i] != i) area[to[i]] += area[i]; }
    for (int a = 0; a < on; a++) { int i = order[a]; if (hold[i]) continue; double f = K * soft[i] * pow(area[i], m) / len[i], b = h[to[i]], z = (h[i] + up[i] + f * b) / (1 + f), top = b + steep * soft[i] * len[i]; if (z > top) z = top; if (z < b) z = b; h[i] = z; }
  }
  free(to); free(order); free(len); free(seen); free(q);
}
static unsigned long long R = 88172645463325252ULL; static double rnd(void) { R ^= R << 13; R ^= R >> 7; R ^= R << 17; return (double)(R >> 11) / 9007199254740992.0; }
/* Rain, drop by drop: fine gullies on the slopes and fans of gravel below them. where: how likely a drop is to fall, and how much it may move. */
void drops(float *h, const float *where, int n, int count, int life, float cell, float strength) {
  for (int d = 0; d < count; d++) {
    float x = rnd() * (n - 3) + 1, y = rnd() * (n - 3) + 1, dx = 0, dy = 0, v = 1, w = 1, load = 0; if (rnd() > where[(int)y * n + (int)x]) continue;
    for (int t = 0; t < life; t++) {
      int i = (int)x, j = (int)y; float fx = x - i, fy = y - j; float *p = h + j * n + i; float a = p[0], b = p[1], c = p[n], e = p[n + 1], gx = ((b - a) * (1 - fy) + (e - c) * fy) / cell, gy = ((c - a) * (1 - fx) + (e - b) * fx) / cell, z = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + e * fx) * fy;
      dx = dx * .35f - gx * .65f; dy = dy * .35f - gy * .65f; float l = sqrtf(dx * dx + dy * dy); if (l < 1e-6f) break; dx /= l; dy /= l; float nx = x + dx, ny = y + dy; if (nx < 1 || ny < 1 || nx >= n - 2 || ny >= n - 2) break;
      int u = (int)nx, r = (int)ny; float kx = nx - u, ky = ny - r; float *o = h + r * n + u; float z2 = (o[0] * (1 - kx) + o[1] * kx) * (1 - ky) + (o[n] * (1 - kx) + o[n + 1] * kx) * ky, fall = z2 - z, W = where[j * n + i];
      float cap = fmaxf(-fall / cell, .02f) * v * w * 5.f * cell * .1f; float move; if (fall > 0) move = fminf(fall, load); else if (load > cap) move = (load - cap) * .25f; else move = -fminf((cap - load) * .3f, -fall); if (W <= 0) move = fmaxf(move, 0); move *= strength; load -= move;
      if (move >= 0) { p[0] += move * (1 - fx) * (1 - fy); p[1] += move * fx * (1 - fy); p[n] += move * (1 - fx) * fy; p[n + 1] += move * fx * fy; }
      else { float s = 0, g[9]; int q = 0; for (int A = -1; A <= 1; A++) for (int B = -1; B <= 1; B++) { float D = 1.6f - sqrtf((A - fy) * (A - fy) + (B - fx) * (B - fx)); g[q] = D > 0 ? D : 0; s += g[q++]; } q = 0; for (int A = -1; A <= 1; A++) for (int B = -1; B <= 1; B++) { int J = j + A, I = i + B; if (J >= 0 && I >= 0 && J < n && I < n) h[J * n + I] += move * g[q] / s; q++; } }
      v = sqrtf(fmaxf(v * v - fall * 1.2f, .01f)); w *= .985f; x = nx; y = ny;
    }
  }
}
/* How much of the sky each spot sees, 0 to 1, looking out along 16 ways. */
void sky(const float *h, float *out, int n, float cell, int reach) {
  for (int y = 0; y < n; y++) for (int x = 0; x < n; x++) { float s = 0, z = h[y * n + x]; for (int k = 0; k < 16; k++) { float a = k * .392699f, cx = cosf(a), cy = sinf(a), top = 0; for (float t = 1; t < reach; t *= 1.28f) { int u = x + (int)lroundf(cx * t), v = y + (int)lroundf(cy * t); if (u < 0 || v < 0 || u >= n || v >= n) break; float g = (h[v * n + u] - z) / (t * cell); if (g > top) top = g; } s += 1.f - top / sqrtf(1 + top * top); } out[y * n + x] = s / 16; }
}
