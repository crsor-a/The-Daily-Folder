import { useState } from 'react';
import { useWM, type Win } from '../../../../wm/wm';
import { useDay } from '../../../../core/day';
import { useSettings } from '../../../../core/settings';
import { GP_VERSION } from '../../../../core/version';
import { registerGpWindow } from '../../windows/gpRegistry';
import { gpOpen, gpClose } from '../../windows/gpWindows';
import { useGpUI } from '../../gpUI';
import { GpIcon } from '../../icons/GpIcon';
import type { MenuDef } from '../../../../menus/types';
import { HELD_BACK } from '../../../../games/release';

type Topics = Record<string, string[]>;
export const GP_HELP: Record<string, { title: string; icon: string; topics: Topics }> = {
  desktop: { title: 'GlassPanes basics', icon: 'logo', topics: {
    'Using the Start menu': ['Click start (or press the GlassPanes key, or Ctrl+Esc) to open the Start menu. Your most used programs appear on the left; My Documents, My Computer and Command Panel are on the right.', 'Point to All Programs to see everything installed on this computer.'],
    'Using the taskbar': ['Each open window has a button on the taskbar. Click a button to switch to that window; click it again to minimize it.', 'Right-click an empty part of the taskbar to cascade or tile windows, show the desktop, or open Task Manager.'],
    'Today’s files': ['Each day, new files arrive in the Tasks folder on Local Disk (C:). Click the balloon in the notification area, or open My Computer ▸ Local Disk (C:) ▸ Tasks.', 'When you’re done, put your answers in the Finished folder and submit it on submitfolder.org.'],
    'Turning off the computer': ['Click start, then Turn Off Computer. Choose Stand By, Turn Off or Restart. Restart can switch to Fruit X Tabby on its day (see Command Panel ▸ Startup).'],
  } },
  explorer: { title: 'Pane Explorer', icon: 'explorer', topics: {
    'Browsing your files': ['Pane Explorer shows the files on Local Disk (C:). Double-click a folder to open it. Use Back, Forward and Up on the toolbar to move around.', 'Type a path such as C:\\Tasks in the Address bar and click Go.'],
    'Moving and copying files': ['Drag an item onto a folder to move it; hold Ctrl to copy. Drag with the right mouse button to choose Copy Here, Move Here or Create Shortcuts Here.', 'You can also use Edit ▸ Cut, Copy and Paste, or the File and Folder Tasks in the left pane.'],
    'Renaming and deleting': ['Select an item and press F2 to rename it. Press Delete to send it to the Recycle Bin; Shift+Delete deletes it permanently.', 'To get an item back, open the Recycle Bin, select it and click Restore this item.'],
    'Changing views': ['Use View ▸ Thumbnails, Tiles, Icons, List or Details. Details shows the size, type and date of each file. Click a column heading to sort.'],
    'Hidden files and extensions': ['Some files are hidden. To see them, open Tools ▸ Folder Options ▸ View and choose Show hidden files and folders.', 'Clear Hide extensions for known file types to see names like notes.txt in full. Puzzles sometimes care.'],
    'Searching': ['Click Search on the toolbar (or press Ctrl+E). Type part of a file name or a word inside the file, choose where to look, and click Search.'],
  } },
  pretenses: { title: 'Pretenses', icon: 'pretenses', topics: {
  'Playing Pretenses': ['Pretenses arrives as a Pretenses file in C:\\Tasks on days it’s in the lineup. Double-click it and walk in.', 'Everyone at the gallery is talking about one word. You’re the only one who doesn’t know it. In each of three rounds they all say something about it, and you pick the line that fits best.', 'The word has nothing to do with the shape under the cloth.'],
  'Naming the piece': ['After three rounds, type the word you think they mean and click Engrave it. Plurals and small typos are fine.', 'What you say and what you engrave can’t be taken back.'],
  'Saving your answer': ['Choose File ▸ Save (or click Save Pretenses). Your answers are saved inside the Pretenses file itself.', 'Put the file in Finished and submit your folder. Everyone nods whatever you say, so don’t read anything into it.'],
  } },
  gavel: { title: 'Gavel', icon: 'gavel', topics: {
  'Playing Gavel': ['Gavel arrives as a Gavel file in C:\\Tasks on days it’s in the lineup. Double-click it and start the day.', 'You’re the Presiding Judge of Rumour County. Every case is one day to investigate and one day to rule. It takes about fifteen minutes.', 'Click the folder on your desk and read the first page. There’s no hurry until you turn it.'],
  'Investigating': ['Once you turn the page you have five minutes with the evidence. There’s more in the folder than you can read, so choose. People may walk in: the clock stops while they talk.', 'Then you have thirty seconds to ask for three things: an interview, or a closer look at a piece of evidence. Some are worth far more than others. A line you leave empty stays empty.', 'Nothing can be written down, and the folder doesn’t come back. Remember what matters.'],
  'Ruling': ['After the hearing, find the defendant guilty or not guilty. If guilty, choose the charges: their sentences add up. If not, say who should be looked at next.', 'Once you sign, it’s final. The courtroom reacts the same way whatever you decide.'],
  'Pausing': ['The clocks stop whenever you switch to another window, and the folder closes until you come back.'],
  'Saving the ruling': ['When court is adjourned, choose File ▸ Save (or click Save the ruling). It’s kept inside the Gavel file.', 'Put the file in Finished and submit your folder. Only then do you find out what really happened.'],
  } },
  flyby: { title: 'Flyby', icon: 'flyby', topics: {
  'Playing Flyby': ['Flyby arrives as a Flyby file in C:\\Tasks on days it’s in the lineup. Double-click it and go fishing.', 'Fifteen small planes tow banners over Lake Willow, one at a time, and every banner is a question. You have fifteen seconds from the moment you can see it. Type your answer and press Enter, and the plane clears off.', 'Easy Catch flies in the morning, Medium Catch in the afternoon and Hard Catch at midnight. Quicker answers are worth more.'],
  'The five kinds of banner': ['The label over the answer box says which kind it is. Definition: give the word. Who Paid for This?: name whoever would send it. Torn: find the word that’s missing. In Common: one word links all three. Where’s This?: name the country from its flag or its outline.', 'Capitals, accents, plurals and one small slip in a longer word are forgiven.'],
  'Looking away': ['If you switch to another window while a banner is up, that banner flies off without an answer. The next one waits until you’re back.', 'If time runs out, whatever is in the box is handed in.'],
  'Saving your answers': ['After the last banner, choose File ▸ Save (or click Save). Your answers are kept inside the Flyby file.', 'Put the file in Finished and submit your folder. Nothing on the lake will tell you how you did.'],
  } },
  crawford: { title: 'Crawford', icon: 'crawford', topics: {
  'Playing Crawford': ['Crawford arrives as a Crawford file in C:\\Tasks on days it’s in the lineup. Double-click it and start the evening.', 'You run the desk at a very expensive restaurant. Ten guests come up in the elevator, one at a time. Ask each one’s name, find it on the tablet, and listen to where they’d like to sit.', 'It is always night at the Crawford, but the weather is today’s.'],
  'Seating a guest': ['Once you’ve heard what a guest wants, you have a minute. Click Look at the table, then look around the room or see it from above. Pick a free chair, go back to the desk and click Submit.', 'The name on a chair is who already sits there. Everything guests care about is in the room: the window, the fire, the doors, the air vent, the painting and each other.', 'A chair can’t be changed once it’s submitted. Not everyone can be happy.'],
  'Pausing': ['The minute stops whenever you switch to another window. The table is hidden until you come back.'],
  'Saving the photograph': ['After the tenth guest you take a photograph. Choose File ▸ Save (or click Save the photograph) to keep it inside the Crawford file.', 'Put the file in Finished and submit your folder.'],
  } },
  autocomplete: { title: 'Autocomplete', icon: 'autocomplete', topics: {
    'Playing Autocomplete': ['Autocomplete arrives as an Autocomplete file in C:\\Tasks on days it’s in the lineup. Double-click it and click Start.', 'There are three chats. Each opens with thirty seconds to read the history before the other side starts texting.'],
    'Choosing a reply': ['Three suggested replies appear while they’re still typing. Use the arrow keys and Enter, press 1, 2 or 3, or click one.', 'You have fifteen seconds. If time runs out, Autocomplete sends the highlighted middle suggestion for you.', 'Every suggestion means well. What works depends on who you’re talking to: how they text, the words they use, and what they told you earlier.'],
    'Leaving and saving': ['The clock keeps running if you close the window. If a reply comes due while you’re away, Autocomplete sends one for you, then waits until you’re back.', 'After the third chat, choose File ▸ Save (or click Save Autocomplete). Put the file in Finished and submit your folder. Nobody tells you how the chats went until then.'],
  } },
  chesser: { title: 'Chesser', icon: 'chesser', topics: {
    'Playing Chesser': ['Chesser arrives as a Chesser file in C:\\Tasks on days it’s in the lineup. Double-click it and click Begin.', 'Each of the five boards asks for the best next move. Click a piece to see where it can go, then click a square (or drag the piece).'],
    'Undo and Continue': ['Changed your mind? Click Undo and play a different move.', 'Continue locks the board in and moves to the next one. You can’t go back to a board after you continue.'],
    'Saving your game': ['After the fifth board, choose File ▸ Save (or click Save Chesser). Your moves are saved inside the Chesser file itself.', 'Put the saved file in Finished and submit your folder at submitfolder.org. Chesser never tells you how you did until then.'],
  } },
  sorts: { title: 'Sorts', icon: 'sorts', topics: {
    'Playing Sorts': ['Sorts arrives as a Sorts file in C:\\Tasks on days it’s in the lineup. Double-click it, then click Unpack today’s Sorts.', 'A folder appears in Tasks with four group folders and sixteen slips. Open each slip to read it, then move it into the group where you think it belongs (drag it, or use Cut and Paste).'],
    'When you’re done': ['You’re done when every group folder holds four slips. There’s nothing to save: submit your folder at submitfolder.org.', 'Sorts never tells you whether a group is right. You find out when you submit.'],
    'Opening Sorts': ['Sorts only opens Sorts files. Running Sorts from C:\\Games or the Start menu asks you to choose one; today’s is in Tasks.', 'Every copy of a day’s Sorts file opens the same puzzle, and your folder stays exactly as you left it.'],
  } },
  scratchpad: { title: 'Scratchpad', icon: 'scratchpad', topics: {
    'Writing and saving': ['Scratchpad edits plain text. Choose File ▸ Save (Ctrl+S). The first time, pick a folder and a name in the Save As dialog.', 'Rich text files open as their raw codes, because Scratchpad shows exactly what is in the file.'],
    'Finding and replacing text': ['Choose Edit ▸ Find (Ctrl+F), then Find Next (F3) to keep going. Edit ▸ Replace (Ctrl+H) swaps one word for another.'],
    'Word Wrap and the status bar': ['Format ▸ Word Wrap fits long lines to the window. While it is on, Go To and the status bar are unavailable.'],
    'Encodings': ['In Save As, choose an Encoding. ANSI can’t store every character: anything it can’t hold is saved as a question mark.'],
    'Time stamps': ['Edit ▸ Time/Date (F5) inserts the current time and date. A file whose first line is .LOG gets a time stamp every time it is opened.'],
  } },
  ruminator: { title: 'Internet Ruminator', icon: 'ruminator', topics: {
    'Visiting submitfolder.org': ['Internet Ruminator opens submitfolder.org, where you submit your folder each day. It’s the only site GlassPanes can reach.'],
    'Favorites and History': ['Choose Favorites ▸ Add to Favorites to save a page. Click History on the toolbar to see the pages you visited today, yesterday and last week.'],
    'Text size and encoding': ['Use View ▸ Text Size to make pages easier to read. View ▸ Encoding changes how characters are decoded (the wrong choice garbles accented letters).'],
  } },
  cmdpanel: { title: 'Command Panel', icon: 'cmdpanel', topics: {
    'Changing the desktop background': ['Open Command Panel ▸ Appearance and Themes ▸ Change the desktop background. Pick a picture, then click OK. Today’s wallpaper returns tomorrow unless you choose another.'],
    'Your account': ['Open User Accounts to change your name, picture or password. Clear Use the Welcome screen to log on by typing your user name.'],
    'Switching systems': ['GlassPanes RT and Fruit X Tabby take turns, one each day. Command Panel ▸ Startup shows when Fruit X Tabby is available; choose it and click Restart.'],
    'Your stats and history': ['System Properties shows your days played, streaks and every day you’ve submitted. Double-click a day on the History tab to see its results.'],
  } },
  taskmgr: { title: 'Task Manager', icon: 'taskmgr', topics: {
    'Ending a program': ['Open Task Manager (Ctrl+Shift+Esc, or right-click the taskbar). Select a task on the Applications tab and click End Task. Unsaved work is lost.'],
    'Processes and performance': ['The Processes tab lists everything running. System processes can’t be ended. The Performance tab graphs CPU and page file use.'],
  } },
};
for (const id of HELD_BACK) delete GP_HELP[id];   // no help for a game nobody can open yet

export function openGpHelp(app = 'desktop') {
  const ex = useWM.getState().wins.find((w) => w.type === 'gp-help');
  if (ex) { useWM.getState().setProps(ex.id, { section: app, topic: null }); useWM.getState().focus(ex.id); return; }
  gpOpen({ type: 'gp-help', app: 'system', title: 'Help and Support Center', w: 680, h: 480, minW: 420, minH: 300, props: { section: app, topic: null, q: '' }, remember: 'gp-help' });
}

function HelpWindow({ win }: { win: Win }) {
  const section = GP_HELP[win.props.section] ?? GP_HELP.desktop;
  const [q, setQ] = useState('');
  const set = (p: Record<string, unknown>) => useWM.getState().setProps(win.id, p);
  const results = win.props.q ? Object.entries(GP_HELP).flatMap(([k, s]) => Object.entries(s.topics).filter(([t, ps]) => (t + ps.join(' ')).toLowerCase().includes(win.props.q.toLowerCase())).map(([t]) => ({ k, t }))) : null;
  const topic: string | null = win.props.topic;
  return (
    <div className="gp-help">
      <div className="gp-help-head">
        <GpIcon name="help" size={36} /><div className="gp-help-brand">Help and Support Center<span>GlassPanes RT</span></div>
        <div className="gp-help-search" onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') set({ q, topic: null }); }}>
          <span>Search</span><input className="gp-field" value={q} onChange={(e) => setQ(e.target.value)} /><button className="gp-go-btn" onClick={() => set({ q, topic: null })}>➜</button>
        </div>
      </div>
      <div className="gp-help-main">
        <div className="gp-help-nav gp-scroll">
          <h3>Pick a Help topic</h3>
          {Object.entries(GP_HELP).map(([k, s]) => <a key={k} className={`gp-tp-link gp-link ${win.props.section === k && !results ? 'on' : ''}`} onClick={() => set({ section: k, topic: null, q: '' })}><GpIcon name={s.icon} size={16} />{s.title}</a>)}
        </div>
        <div className="gp-help-body gp-scroll">
          {results ? <>
            <h2>Search Results</h2>
            {!results.length && <p>No topics were found for “{win.props.q}”.</p>}
            {results.map((r) => <a key={r.k + r.t} className="gp-help-topic gp-link" onClick={() => set({ section: r.k, topic: r.t, q: '' })}>▸ {r.t} <span className="gp-dim">({GP_HELP[r.k].title})</span></a>)}
          </> : topic && section.topics[topic] ? <>
            <div className="gp-help-crumb"><a className="gp-link" onClick={() => set({ topic: null })}>{section.title}</a> ▸ {topic}</div>
            <h2>{topic}</h2>
            {section.topics[topic].map((p, i) => <p key={i}>{p}</p>)}
          </> : <>
            <h2>{section.title}</h2>
            {Object.keys(section.topics).map((t) => <a key={t} className="gp-help-topic gp-link" onClick={() => set({ topic: t })}>▸ {t}</a>)}
          </>}
        </div>
      </div>
    </div>
  );
}
const helpMenus = (win: Win): MenuDef[] => [
  { id: 'file', title: '&File', items: () => [{ label: '&Close', action: () => void gpClose(win.id) }] },
  { id: 'view', title: '&View', items: () => [
    { label: '&Home', action: () => useWM.getState().setProps(win.id, { section: 'desktop', topic: null, q: '' }) },
    { label: '&Back', shortcut: 'Alt+Left', action: () => useWM.getState().setProps(win.id, { topic: null }), enabled: () => !!win.props.topic },
  ] },
  { id: 'help', title: '&Help', items: () => [{ label: '&About GlassPanes', action: () => openAboutGP() }] },
];
registerGpWindow('gp-help', { component: HelpWindow, chrome: 'main', icon: () => 'help', menus: helpMenus });

/** "About GlassPanes" (winver) — also used for each program's About box. */
export function openAboutGP(program?: string) {
  useGpUI.getState().modal({ title: `About ${program ?? 'GlassPanes'}`, width: 420, render: (close) => <AboutBody program={program} close={close} /> });
}
function AboutBody({ program, close }: { program?: string; close: () => void }) {
  const s = useSettings();
  const upd = useDay((d) => d.content?.update);
  return (
    <div className="gp-about">
      <div className="gp-about-banner"><GpIcon name="logo" size={54} /><div><span className="gp-about-name">GlassPanes<sup>RT</sup></span><span className="gp-about-ver">{GP_VERSION.label}</span></div></div>
      <div className="gp-about-body">
        {program && <p><b>{program}</b></p>}
        <p>GlassPanes RT<br />{GP_VERSION.label} (Build {GP_VERSION.build})<br />Made for The Daily Folder.</p>
        <p>This product is licensed to:<br />&nbsp;&nbsp;&nbsp;{s.fullName || s.username || 'User'}</p>
        <p>Physical memory available to GlassPanes: 262,144 KB</p>
        {upd && <fieldset className="gp-group"><legend>{upd.title}</legend><ul style={{ margin: 0, paddingLeft: 18 }}>{upd.notes.map((n, i) => <li key={i}>{n}</li>)}</ul></fieldset>}
        <p className="gp-note">GlassPanes RT is a parody operating system. It is not affiliated with any real software company.</p>
      </div>
      <div className="gp-btnrow"><button className="gp-btn default" autoFocus onClick={close}>OK</button></div>
    </div>
  );
}
