import { registerMenus, appMenu, windowMenu, helpMenu } from '../../../../menus/registry';
import type { MenuItem } from '../../../../menus/types';
import { useWM } from '../../../../wm/wm';
import { useFS, isTextNode, inTrash } from '../../../../core/fs';
import { useSettings } from '../../../../core/settings';
import { useRecents } from '../../../../core/recents';
import { useClipboard } from '../../../../core/clipboard';
import { frontDoc, frontEditor, cmd, align, bigger, transform, hasSelection, setDirection, withEditor, markDirty, useSelectionForFind, jumpToSelection, find } from './editor';
import { openPane } from '../sysprefs/sysprefsApp';
import { openAboutApp } from '../about/aboutApp';
import { showOpenDialog } from '../../dialogs/fileDialogs';
import { openFile } from '../../system/actions';
import { Icon } from '../../icons/Icon';
import { iconForNode } from '../../icons/nodeIcon';

const doc = () => frontDoc();
const rich = () => !!doc()?.props.rich;
const lazy = <T,>(f: (m: typeof import('./intextApp')) => T) => import('./intextApp').then(f);
const panels = <T,>(f: (m: typeof import('./panels')) => T) => import('./panels').then(f);

export function editMenuItems(): MenuItem[] {
  return [
    { label: 'Undo', shortcut: '⌘Z', action: () => cmd('undo'), enabled: () => !!doc() && document.queryCommandEnabled?.('undo') !== false },
    { label: 'Redo', shortcut: '⇧⌘Z', action: () => cmd('redo'), enabled: () => !!doc() && document.queryCommandEnabled?.('redo') !== false },
    { separator: true },
    { label: 'Cut', shortcut: '⌘X', action: () => withEditor((e) => { document.execCommand('cut'); markDirty(e.winId); }), enabled: () => hasSelection() },
    { label: 'Copy', shortcut: '⌘C', action: () => withEditor(() => document.execCommand('copy')), enabled: () => hasSelection() },
    { label: 'Paste', shortcut: '⌘V', action: () => withEditor((e) => { const c = useClipboard.getState().clip; if (c?.type === 'text') { if (rich() && c.html) document.execCommand('insertHTML', false, c.html); else document.execCommand('insertText', false, c.text); markDirty(e.winId); } }), enabled: () => !!doc() && useClipboard.getState().clip?.type === 'text' },
    { label: 'Paste and Match Style', shortcut: '⌥⇧⌘V', action: () => withEditor((e) => { const c = useClipboard.getState().clip; if (c?.type === 'text') { document.execCommand('insertText', false, c.text); markDirty(e.winId); } }), enabled: () => !!doc() && useClipboard.getState().clip?.type === 'text' },
    { label: 'Delete', action: () => cmd('delete'), enabled: () => hasSelection() },
    { label: 'Select All', shortcut: '⌘A', action: () => cmd('selectAll'), enabled: () => !!doc() },
  ];
}

export const fontSubmenu = (): MenuItem[] => [
  { label: 'Show Fonts', shortcut: '⌘T', action: () => panels((m) => m.openFonts()) },
  { label: 'Bold', shortcut: '⌘B', action: () => cmd('bold'), enabled: rich },
  { label: 'Italic', shortcut: '⌘I', action: () => cmd('italic'), enabled: rich },
  { label: 'Underline', shortcut: '⌘U', action: () => cmd('underline'), enabled: rich },
  { separator: true },
  { label: 'Bigger', shortcut: '⌘+', action: () => bigger(1), enabled: rich },
  { label: 'Smaller', shortcut: '⌘−', action: () => bigger(-1), enabled: rich },
  { separator: true },
  { label: 'Show Colors', shortcut: '⇧⌘C', action: () => panels((m) => m.openColors('text')) },
];
export const spellingSubmenu = (): MenuItem[] => {
  const s = useSettings.getState();
  return [
    { label: 'Show Spelling and Grammar', shortcut: '⌘:', action: () => panels((m) => m.openSpelling()), enabled: () => !!doc() },
    { label: 'Check Document Now', shortcut: '⌘;', action: () => panels((m) => m.checkNow()), enabled: () => !!doc() },
    { separator: true },
    { label: 'Check Spelling While Typing', checked: () => useSettings.getState().spellWhileTyping, action: () => s.set('spellWhileTyping', !s.spellWhileTyping) },
    { label: 'Check Grammar With Spelling', checked: () => useSettings.getState().grammarWithSpelling, action: () => s.set('grammarWithSpelling', !s.grammarWithSpelling) },
    { label: 'Correct Spelling Automatically', checked: () => useSettings.getState().autoCorrect, action: () => s.set('autoCorrect', !s.autoCorrect) },
  ];
};
export const substitutionsSubmenu = (): MenuItem[] => {
  const s = useSettings.getState();
  return [
    { label: 'Smart Quotes', checked: () => useSettings.getState().smartQuotes, action: () => s.set('smartQuotes', !s.smartQuotes) },
    { label: 'Smart Dashes', checked: () => useSettings.getState().smartDashes, action: () => s.set('smartDashes', !s.smartDashes) },
    { label: 'Text Replacement', checked: () => useSettings.getState().textReplacement, action: () => s.set('textReplacement', !s.textReplacement) },
  ];
};
export const transformationsSubmenu = (): MenuItem[] => [
  { label: 'Make Upper Case', action: () => transform('upper'), enabled: hasSelection },
  { label: 'Make Lower Case', action: () => transform('lower'), enabled: hasSelection },
  { label: 'Capitalize', action: () => transform('cap'), enabled: hasSelection },
];

function intextMenus() {
  return [
    appMenu({ app: 'intext', about: () => openAboutApp('intext'), prefs: () => openPane('intext'), quit: () => import('../../system/actions').then((m) => m.quitApp('intext')) }),
    {
      id: 'file', title: 'File', items: (): MenuItem[] => [
        { label: 'New', shortcut: '⌘N', action: () => lazy((m) => m.newDocument()) },
        { label: 'Open…', shortcut: '⌘O', action: () => showOpenDialog({ app: 'intext', canChoose: (n) => isTextNode(n), onOpen: (n) => openFile(n, 'intext') }) },
        {
          label: 'Open Recent', submenu: () => {
            const max = useSettings.getState().recentDocs || 10;
            const nodes = useFS.getState().nodes;
            const ids = useRecents.getState().docs.filter((id) => nodes[id] && isTextNode(nodes[id]) && !inTrash(nodes, id)).slice(0, max);
            return [
              ...ids.map((id) => ({ label: nodes[id].name, icon: <Icon name={iconForNode(nodes[id])} size={16} />, action: () => openFile(nodes[id], 'intext') } as MenuItem)),
              ...(ids.length ? [{ separator: true } as MenuItem] : []),
              { label: 'Clear Menu', action: () => useRecents.setState({ docs: useRecents.getState().docs.filter((id) => !(nodes[id] && isTextNode(nodes[id]))) }), enabled: () => ids.length > 0 },
            ];
          },
        },
        { separator: true },
        { label: 'Close', shortcut: '⌘W', action: () => { const w = useWM.getState().wins.find((x) => x.id === useWM.getState().keyWin) ?? doc(); if (w) import('../../windows/close').then((m) => m.requestClose(w.id)); }, enabled: () => !!(doc() || useWM.getState().wins.some((w) => w.app === 'intext' && w.id === useWM.getState().keyWin)) },
        { label: 'Save', shortcut: '⌘S', action: () => { const d = doc(); if (d) void lazy((m) => m.saveDocument(d.id)); }, enabled: () => !!doc() },
        { label: 'Save As…', shortcut: '⇧⌘S', action: () => { const d = doc(); if (d) void lazy((m) => m.saveDocument(d.id, true)); }, enabled: () => !!doc() },
        { label: 'Revert to Saved', action: () => { const d = doc(); if (d) void lazy((m) => m.revertDocument(d.id)); }, enabled: () => !!doc()?.docId && !!doc()?.dirty },
        { separator: true },
        { label: 'Show Properties', shortcut: '⌥⌘P', action: () => { const d = doc(); if (d) panels((m) => m.showProperties(d.id)); }, enabled: () => !!doc() },
      ],
    },
    {
      id: 'edit', title: 'Edit', items: (): MenuItem[] => [
        ...editMenuItems(),
        { separator: true },
        {
          label: 'Find', submenu: () => [
            { label: 'Find…', shortcut: '⌘F', action: () => panels((m) => m.openFind()), enabled: () => !!doc() },
            { label: 'Find Next', shortcut: '⌘G', action: () => panels((m) => m.findAgain(false)), enabled: () => !!doc() && !!panelsFindText() },
            { label: 'Find Previous', shortcut: '⇧⌘G', action: () => panels((m) => m.findAgain(true)), enabled: () => !!doc() && !!panelsFindText() },
            { label: 'Use Selection for Find', shortcut: '⌘E', action: () => { const t = useSelectionForFind(); panels((m) => m.setFindText(t)); }, enabled: hasSelection },
            { label: 'Jump to Selection', shortcut: '⌘J', action: () => jumpToSelection(), enabled: () => !!doc() },
          ],
        },
        { label: 'Spelling and Grammar', submenu: spellingSubmenu },
        { label: 'Substitutions', submenu: substitutionsSubmenu },
        { label: 'Transformations', submenu: transformationsSubmenu },
        { separator: true },
        { label: 'Special Characters…', shortcut: '⌥⌘T', action: () => panels((m) => m.openSpecialChars()) },
      ],
    },
    {
      id: 'format', title: 'Format', items: (): MenuItem[] => [
        { label: 'Font', submenu: fontSubmenu },
        {
          label: 'Text', submenu: () => [
            { label: 'Align Left', shortcut: '⌘{', action: () => align('left'), enabled: rich },
            { label: 'Center', shortcut: '⌘|', action: () => align('center'), enabled: rich },
            { label: 'Justify', action: () => align('justify'), enabled: rich },
            { label: 'Align Right', shortcut: '⌘}', action: () => align('right'), enabled: rich },
            { separator: true },
            {
              label: 'Writing Direction', submenu: () => [
                { label: 'Natural', action: () => setDirection('auto') },
                { label: 'Left to Right', action: () => setDirection('ltr') },
                { label: 'Right to Left', action: () => setDirection('rtl') },
              ], enabled: () => !!doc(),
            },
            { separator: true },
            { label: doc()?.props.showRuler === false ? 'Show Ruler' : 'Hide Ruler', shortcut: '⌘R', action: () => { const d = doc(); if (d) useWM.getState().setProps(d.id, { showRuler: d.props.showRuler === false }); }, enabled: rich },
          ],
        },
        { separator: true },
        { label: rich() ? 'Make Plain Text' : 'Make Rich Text', shortcut: '⇧⌘T', action: () => { const d = doc(); if (d) void lazy((m) => m.toggleRichPlain(d.id)); }, enabled: () => !!doc() },
        { label: doc()?.props.wrapToPage ? 'Wrap to Window' : 'Wrap to Page', shortcut: '⇧⌘W', action: () => { const d = doc(); if (d) useWM.getState().setProps(d.id, { wrapToPage: !d.props.wrapToPage }); }, enabled: () => !!doc() },
      ],
    },
    windowMenu('intext'),
    helpMenu('intext'),
  ];
}
function panelsFindText() { return (window as any).__fxFindText as string | undefined; }
registerMenus('intext', intextMenus);
void frontEditor; void find;
