// The photograph, small enough to live in a file. Browsers store text, two bytes to a letter, so the picture is packed fifteen bits to a letter:
// about half the room a normal data URL takes. Letters come from a range that is always valid and never means anything to a text editor.
const FIRST = 0x3400;   // 32,768 letters from here are ordinary Asian ideographs and syllables, none of them special

export function packPhoto(dataUrl: string): string {
  const b = atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), n = b.length; let out = String.fromCharCode(FIRST + (n & 0x7fff), FIRST + (n >> 15)), hold = 0, bits = 0; const parts: string[] = [];
  for (let i = 0; i < n; i++) { hold = (hold << 8) | b.charCodeAt(i); bits += 8; if (bits >= 15) { bits -= 15; out += String.fromCharCode(FIRST + ((hold >> bits) & 0x7fff)); hold &= (1 << bits) - 1; } if (out.length > 4000) { parts.push(out); out = ''; } }
  if (bits) out += String.fromCharCode(FIRST + ((hold << (15 - bits)) & 0x7fff)); return parts.join('') + out;
}
export function unpackPhoto(s: string): string | null {
  const at = (i: number) => s.charCodeAt(i) - FIRST; if (s.length < 3) return null; const n = at(0) + (at(1) << 15); if (!(n > 0) || n > s.length * 2) return null; let hold = 0, bits = 0, out = '', done = 0; const parts: string[] = [];
  for (let i = 2; i < s.length && done < n; i++) { const v = at(i); if (v < 0 || v > 0x7fff) return null; hold = (hold << 15) | v; bits += 15; while (bits >= 8 && done < n) { bits -= 8; out += String.fromCharCode((hold >> bits) & 255); done++; hold &= (1 << bits) - 1; } if (out.length > 4000) { parts.push(out); out = ''; } }
  return done === n ? `data:image/jpeg;base64,${btoa(parts.join('') + out)}` : null;
}
