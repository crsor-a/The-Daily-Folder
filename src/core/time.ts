// Daily reset is local midnight for each player (not coordinated).
export function dayKey(d = new Date()): string {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
export function parseDayKey(k: string): Date { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
export function addDays(k: string, n: number): string { const d = parseDayKey(k); d.setDate(d.getDate() + n); return dayKey(d); }
export function msUntilMidnight(now = new Date()): number {
  const t = new Date(now); t.setHours(24, 0, 0, 0); return t.getTime() - now.getTime();
}
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function clockText(d: Date, seconds: boolean): string {
  let h = d.getHours(); const ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = seconds ? ':' + String(d.getSeconds()).padStart(2, '0') : '';
  return `${DAYS[d.getDay()]} ${h}:${mm}${ss} ${ampm}`;
}
export function longDate(d: Date): string { return `${DAYS_LONG[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; }
export function shortTime(d: Date): string {
  let h = d.getHours(); const ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
  return `${h}:${String(d.getMinutes()).padStart(2, '0')} ${ampm}`;
}
// Seeker-style date: "Today, 4:12 PM", "Yesterday, 9:01 AM", "December 3, 2026 4:12 PM"
export function finderDate(ts: number, relative = true): string {
  const d = new Date(ts); const today = dayKey(); const k = dayKey(d);
  if (relative && k === today) return `Today, ${shortTime(d)}`;
  if (relative && k === addDays(today, -1)) return `Yesterday, ${shortTime(d)}`;
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} ${shortTime(d)}`;
}
export function longDateTime(ts: number): string {
  const d = new Date(ts); return `${DAYS_LONG[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} ${shortTime(d)}`;
}
export function countdownText(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
export { MONTHS, DAYS_LONG };
