// What's in the folder, as a list of pages with ids. The index on the left is drawn from this, and so is the page on the right.
import { person, type GavelCase, type GavelPerson, type Line } from './data';

export type Kind = 'scene' | 'evidence' | 'talk' | 'report' | 'appeal' | 'left';
export interface Sheet { id: string; kind: Kind; /** In the index. */ label: string; note?: string; title: string; /** Who wrote it, or who is asking. */ by?: GavelPerson; who?: GavelPerson; text?: string[]; lines?: Line[]; letter?: string }
export interface Section { id: string; label: string; sheets: Sheet[] }

const surname = (p?: GavelPerson) => p?.name.split(' ').slice(-1)[0] ?? '';
/** cut: how many interruptions have happened, because what they leave is added as they go. */
export function sections(c: GavelCase, cut: number): Section[] {
  const p = (id: string) => person(c, id), talk = (id: string, t: { who: string; asks: string; lines: Line[] }, title: string): Sheet => ({ id, kind: 'talk', label: p(t.who)?.name ?? t.who, note: p(t.who)?.job, title, who: p(t.who), by: p(t.asks), lines: t.lines });
  const left = c.interruptions.slice(0, cut).flatMap((x, i): Sheet[] => [{ id: `int.${i}`, kind: 'left', label: x.leaves?.title ?? `What ${surname(p(x.who)) || 'they'} said`, note: p(x.who)?.name, title: x.leaves?.title ?? 'In passing', by: p(x.who), text: x.leaves?.text, lines: x.leaves ? undefined : x.lines.filter((l) => l.who !== 'judge') }]);
  return [
    { id: 'scene', label: 'The scene', sheets: c.scene.map((x, i) => ({ id: `scene.${i}`, kind: 'scene', label: x.title, title: x.title, text: x.text })) },
    { id: 'evidence', label: 'Evidence', sheets: c.evidence.map((x, i) => ({ id: `ev.${x.id}`, kind: 'evidence', label: x.title, title: x.title, by: p(x.by), text: x.text, letter: String.fromCharCode(65 + i) })) },
    { id: 'witnesses', label: 'Witnesses', sheets: c.witnesses.map((x) => talk(`wit.${x.who}`, x, 'Interview with a witness')) },
    { id: 'parties', label: 'The two of them', sheets: [talk('def', c.defendant, 'First interview with the defendant'), talk('vic', c.victim, p(c.victim.who)?.role === 'victim' ? 'Statement of the victim' : 'Statement for the victim')] },
    { id: 'reports', label: 'Investigators', sheets: c.reports.map((x) => ({ id: `rep.${x.by}`, kind: 'report', label: p(x.by)?.name ?? x.by, note: p(x.by)?.job, title: 'What I think happened', by: p(x.by), text: x.text })) },
    { id: 'counsel', label: 'Counsel', sheets: c.appeals.map((x) => ({ id: `app.${x.by}`, kind: 'appeal', label: p(x.by)?.name ?? x.by, note: x.side === 'state' ? 'For the State' : 'For the defence', title: x.side === 'state' ? 'For the State' : 'For the defence', by: p(x.by), text: x.text })) },
    ...(left.length ? [{ id: 'interruptions', label: 'Interruptions', sheets: left }] : []),
  ];
}
