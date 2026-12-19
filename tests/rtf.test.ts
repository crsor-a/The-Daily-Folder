import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parseRtf, htmlToRtf } from '../src/shells/fruitx/apps/intext/rtf';

describe('RTF', () => {
  it('reads a TextEdit-era file', () => {
    const src = fs.readFileSync(path.join(__dirname, 'fixtures/textedit-sample.rtf'), 'utf8');
    const d = parseRtf(src);
    expect(d.html).toContain('Fruit X Tabby');
    expect(d.html).toContain('Times');
    expect(d.html).not.toContain('cocoartf');
    expect(d.html).toContain('—'); // \'97 em dash
  });
  it('round-trips styles, alignment and info', () => {
    const div = document.createElement('div');
    div.innerHTML = '<div style="text-align: center"><b>Bold</b> and <i>italic</i> and <u>under</u></div><div>Second line\twith tab</div>';
    document.body.appendChild(div);
    const rtf = htmlToRtf(div, { author: 'Tabby', title: 'T' });
    expect(rtf.startsWith('{\\rtf1')).toBe(true);
    const back = parseRtf(rtf);
    expect(back.meta).toEqual({ author: 'Tabby', title: 'T' });
    expect(back.html).toContain('text-align: center');
    expect(back.html).toContain('<b>Bold</b>');
    expect(back.html).toContain('<i>italic</i>');
    expect(back.html).toContain('<u>under</u>');
    expect(back.html).toContain('Second line\twith tab');
  });
  it('escapes braces and unicode', () => {
    const div = document.createElement('div');
    div.innerHTML = '<div>{curly} \\ “quotes” 😀</div>';
    document.body.appendChild(div);
    const back = parseRtf(htmlToRtf(div, {}));
    expect(back.html).toContain('{curly} \\ “quotes”');
  });
});
