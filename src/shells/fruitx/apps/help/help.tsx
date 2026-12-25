import { useWM, APP_NAMES, type Win } from '../../../../wm/wm';
import { registerWindowType } from '../../windows/registry';
import { Icon } from '../../icons/Icon';
import type { AppId } from '../../../../core/fs';

const HELP: Record<string, Record<string, string[]>> = {
  seeker: {
    'Getting around with Seeker': ['Seeker shows the files on Fruit HD. Click a folder in the sidebar to jump to it, or double-click a folder to open it.', 'Use the View buttons to switch between icons, a list and columns (⌘1, ⌘2, ⌘3).'],
    'Moving and copying files': ['Drag an item onto a folder to move it. Hold Option while dragging to make a copy instead.', 'You can also choose Edit ▸ Copy and then Edit ▸ Paste. In Fruit X, files can’t be cut and pasted — drag them, or copy and paste.'],
    'Using Quick Look': ['Select an item and press the Space bar to preview it. Press Space again to close the preview. Use the arrow keys to look at other files.'],
    'Renaming items': ['Select an item and press Return, then type a new name. Press Return again to finish, or Escape to cancel.'],
    'The Trash': ['Drag items to the Trash in the Dock, or press ⌘⌫. Choose Seeker ▸ Empty Trash to remove them for good.', 'To get something back, open the Trash, select it and choose File ▸ Put Back.'],
    'Labels and comments': ['Choose a color from File ▸ Label to label an item. Choose File ▸ Get Info (⌘I) to add Spotlight comments. Puzzles sometimes hide clues in Get Info.'],
  },
  intext: {
    'Writing a document': ['Choose File ▸ New to start a document. Use the Format menu to change fonts, sizes and alignment.'],
    'Plain text and rich text': ['Rich text documents keep fonts and colors and are saved as .rtf. Plain text documents have no formatting and are saved as .txt — that’s what puzzles read.', 'Choose Format ▸ Make Plain Text (⇧⌘T) to switch.'],
    'Saving documents': ['Choose File ▸ Save (⌘S). The first time, pick a name and a place. Click the triangle next to the name to browse folders.', 'InText doesn’t save automatically: a dot in the red close button means there are unsaved changes.'],
    'Finding and replacing text': ['Choose Edit ▸ Find ▸ Find… (⌘F). Type what to look for, and optionally what to replace it with.'],
    'Checking spelling': ['Words InText doesn’t know get a red underline. Right-click one for suggestions, or choose Edit ▸ Spelling and Grammar.'],
  },
  sahara: {
    'Visiting submitfolder.org': ['Sahara opens submitfolder.org, where you submit your folder each day. It’s the only site Fruit X can reach.'],
    'Using tabs': ['Choose File ▸ New Tab (⌘T) to open another page in the same window. ⌘-click a link to open it in a new tab.'],
    'Bookmarks': ['Choose Bookmarks ▸ Add Bookmark (⌘D). Right-click a bookmark in the Bookmarks bar to rename or delete it.'],
    'Private Browsing': ['Choose Sahara ▸ Private Browsing. While it’s on, pages aren’t added to History, and the toolbar shows PRIVATE.'],
  },
  sysprefs: {
    'Changing your picture or name': ['Open User Accounts, click the lock, then click your picture or edit your name.'],
    'Choosing a wallpaper': ['Open Wallpaper and click a picture. Turn off “Always use today’s wallpaper” to keep your choice on days with a daily wallpaper.'],
    'Startup Disk': ['Fruit X Tabby and GlassPanes RT take turns as your computer. Startup Disk shows which one is available.'],
    'Your stats and history': ['About System shows your days played, streaks and every day you’ve submitted. Click a day to see its results.'],
  },
};
HELP.sorts = {
  'Playing Sorts': ['Sorts arrives as a file named Sorts.sort in Tasks on days it’s in the lineup. Double-click it, then click Unpack today’s Sorts.', 'A folder appears in Tasks with four group folders and sixteen slips. Open each slip to read it, then drag it into the group where you think it belongs.'],
  'When you’re done': ['You’re done when every group folder holds four slips. There’s nothing to save: submit your folder at submitfolder.org.', 'Sorts never tells you whether a group is right. You find out when you submit.'],
  'Opening Sorts': ['Sorts only opens Sorts files. Opening the app by itself asks you to choose one; today’s is in Tasks.', 'Every copy of a day’s Sorts file opens the same puzzle, and your folder stays exactly as you left it.'],
};
HELP.pretenses = {
  'Playing Pretenses': ['Pretenses arrives as a Pretenses file in Tasks on days it’s in the lineup. Double-click it and walk in.', 'Everyone at the gallery is talking about one word. You’re the only one who doesn’t know it. In each of three rounds they all say something about it, and you pick the line that fits best.', 'The word has nothing to do with the shape under the cloth.'],
  'Naming the piece': ['After three rounds, type the word you think they mean and click Engrave it. Plurals and small typos are fine.', 'What you say and what you engrave can’t be taken back.'],
  'Saving your answer': ['Choose File ▸ Save (or click Save Pretenses). Your answers are saved inside the Pretenses file itself.', 'Put the file in Finished and submit your folder. Everyone nods whatever you say, so don’t read anything into it.'],
};
HELP.gavel = {
  'Playing Gavel': ['Gavel arrives as a Gavel file in Tasks on days it’s in the lineup. Double-click it and start the day.', 'You’re the Presiding Judge of Rumour County. Every case is one day to investigate and one day to rule. It takes about fifteen minutes.', 'Click the folder on your desk and read the first page. There’s no hurry until you turn it.'],
  'Investigating': ['Once you turn the page you have five minutes with the evidence. There’s more in the folder than you can read, so choose. People may walk in: the clock stops while they talk.', 'Then you have thirty seconds to ask for three things: an interview, or a closer look at a piece of evidence. Some are worth far more than others. A line you leave empty stays empty.', 'Nothing can be written down, and the folder doesn’t come back. Remember what matters.'],
  'Ruling': ['After the hearing, find the defendant guilty or not guilty. If guilty, choose the charges: their sentences add up. If not, say who should be looked at next.', 'Once you sign, it’s final. The courtroom reacts the same way whatever you decide.'],
  'Pausing': ['The clocks stop whenever you switch to another window, and the folder closes until you come back.'],
  'Saving the ruling': ['When court is adjourned, choose File ▸ Save (or click Save the ruling). It’s kept inside the Gavel file.', 'Put the file in Finished and submit your folder. Only then do you find out what really happened.'],
};
HELP.flyby = {
  'Playing Flyby': ['Flyby arrives as a Flyby file in Tasks on days it’s in the lineup. Double-click it and go fishing.', 'Fifteen small planes tow banners over Lake Willow, one at a time, and every banner is a question. You have fifteen seconds from the moment you can see it. Type your answer and press Enter, and the plane clears off.', 'Easy Catch flies in the morning, Medium Catch in the afternoon and Hard Catch at midnight. Quicker answers are worth more.'],
  'The five kinds of banner': ['The label over the answer box says which kind it is. Definition: give the word. Who Paid for This?: name whoever would send it. Torn: find the word that’s missing. In Common: one word links all three. Where’s This?: name the country from its flag or its outline.', 'Capitals, accents, plurals and one small slip in a longer word are forgiven.'],
  'Looking away': ['If you switch to another window while a banner is up, that banner flies off without an answer. The next one waits until you’re back.', 'If time runs out, whatever is in the box is handed in.'],
  'Saving your answers': ['After the last banner, choose File ▸ Save (or click Save). Your answers are kept inside the Flyby file.', 'Put the file in Finished and submit your folder. Nothing on the lake will tell you how you did.'],
};
HELP.crawford = {
  'Playing Crawford': ['Crawford arrives as a Crawford file in Tasks on days it’s in the lineup. Double-click it and start the evening.', 'You run the desk at a very expensive restaurant. Ten guests come up in the elevator, one at a time. Ask each one’s name, find it on the tablet, and listen to where they’d like to sit.', 'It is always night at the Crawford, but the weather is today’s.'],
  'Seating a guest': ['Once you’ve heard what a guest wants, you have a minute. Click Look at the table, then look around the room or see it from above. Pick a free chair, go back to the desk and click Submit.', 'The name on a chair is who already sits there. Everything guests care about is in the room: the window, the fire, the doors, the air vent, the painting and each other.', 'A chair can’t be changed once it’s submitted. Not everyone can be happy.'],
  'Pausing': ['The minute stops whenever you switch to another window. The table is hidden until you come back.'],
  'Saving the photograph': ['After the tenth guest you take a photograph. Choose File ▸ Save (or click Save the photograph) to keep it inside the Crawford file.', 'Put the file in Finished and submit your folder.'],
};
HELP.autocomplete = {
  'Playing Autocomplete': ['Autocomplete arrives as an Autocomplete file in Tasks on days it’s in the lineup. Double-click it and click Start.', 'There are three chats. Each opens with thirty seconds to read the history before the other side starts texting.'],
  'Choosing a reply': ['Three suggested replies appear while they’re still typing. Use the arrow keys and Enter, press 1, 2 or 3, or click one.', 'You have fifteen seconds. If time runs out, Autocomplete sends the highlighted middle suggestion for you.', 'Every suggestion means well. What works depends on who you’re talking to: how they text, the words they use, and what they told you earlier.'],
  'Leaving and saving': ['The clock keeps running if you close the window. If a reply comes due while you’re away, Autocomplete sends one for you, then waits until you’re back.', 'After the third chat, choose File ▸ Save (or click Save Autocomplete). Put the file in Finished and submit your folder. Nobody tells you how the chats went until then.'],
};
HELP.chesser = {
  'Playing Chesser': ['Chesser arrives as Chesser.chsr in Tasks on days it’s in the lineup. Double-click it and click Begin.', 'Each of the five boards asks for the best next move. Click a piece to see where it can go, then click a square (or drag the piece).'],
  'Undo and Continue': ['Changed your mind? Click Undo and play a different move.', 'Continue locks the board in and moves to the next one. You can’t go back to a board after you continue.'],
  'Saving your game': ['After the fifth board, choose File ▸ Save (or click Save Chesser). Your moves are saved inside the Chesser file itself.', 'Put the saved file in Finished and submit your folder at submitfolder.org. Chesser never tells you how you did until then.'],
};
export function openHelp(app: AppId, topic?: string) {
  const topics = Object.keys(HELP[app]);
  const id = useWM.getState().open({ type: 'help', app, title: `${APP_NAMES[app]} Help`, w: 560, h: 420, minW: 420, minH: 260, singleton: `help-${app}`, props: { app, topic: topic ?? topics[0] } });
  if (topic) useWM.getState().setProps(id, { topic });
}
function HelpWindow({ win }: { win: Win }) {
  const app = win.props.app as AppId; const topics = HELP[app];
  const topic = win.props.topic as string;
  return (
    <div className="win-content help-window">
      <div className="help-side aqua-scroll">
        <div className="help-head"><Icon name={app === 'sysprefs' ? 'sysprefs' : app} size={32} /><b>{APP_NAMES[app]} Help</b></div>
        {Object.keys(topics).map((t) => <div key={t} className={`sidebar-item ${t === topic ? 'active' : ''}`} onClick={() => useWM.getState().setProps(win.id, { topic: t })}><span>{t}</span></div>)}
      </div>
      <div className="help-main aqua-scroll">
        <h2>{topic}</h2>
        {(topics[topic] ?? []).map((p, i) => <p key={i}>{p}</p>)}
        <p className="dim small-text">More help lives on <a onClick={() => import('../sahara/saharaApp').then((m) => m.openLinkFromApp('http://submitfolder.org/how-to-play'))}>submitfolder.org/how-to-play</a>.</p>
      </div>
    </div>
  );
}
registerWindowType('help', { component: HelpWindow, chrome: 'titled' });
