// Snow Leopard counts in base 10 (1 KB = 1,000 bytes).
export function formatSize(bytes: number): string {
  if (bytes === 0) return 'Zero bytes';
  if (bytes < 1000) return `${bytes} bytes`;
  if (bytes < 1e6) return `${Math.ceil(bytes / 1000)} KB`;
  if (bytes < 1e9) return `${(bytes / 1e6).toFixed(1).replace(/\.0$/, '')} MB`;
  return `${(bytes / 1e9).toFixed(2).replace(/0$/, '').replace(/\.0$/, '')} GB`;
}
export function formatBytesLong(bytes: number): string {
  return `${formatSize(bytes)} (${bytes.toLocaleString('en-US')} bytes)`;
}
export function plural(n: number, one: string, many = one + 's') { return `${n} ${n === 1 ? one : many}`; }
export function uid(prefix = 'n'): string { return prefix + '-' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3); }
export function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }
