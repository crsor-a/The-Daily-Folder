// Flyby on a page of its own (/flyby.html), for trying it without either computer. Its saves are kept apart from the real ones.
const q = new URLSearchParams(location.search);
if (import.meta.env.DEV && q.has('look')) { const el = document.getElementById('root')!; el.style.cssText = 'position:fixed;inset:0'; void import('./scene/look').then((m) => m.look(el)); }
export {};
