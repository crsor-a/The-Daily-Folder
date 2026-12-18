export interface PaneDef { id: string; name: string; icon: string; row: 'Personal' | 'System' | 'Applications'; keywords: string[]; height: number; width?: number }
export const PANES: PaneDef[] = [
  { id: 'appearance', name: 'Appearance', icon: 'appearance', row: 'Personal', height: 470, keywords: ['highlight', 'color', 'graphite', 'blue', 'scroll', 'scroll bar', 'recent items', 'font smoothing', 'sound', 'alert', 'mute', 'resolution', 'authentic', 'minimize', 'title bar'] },
  { id: 'wallpaper', name: 'Wallpaper', icon: 'wallpaper', row: 'Personal', height: 500, keywords: ['desktop', 'background', 'picture', 'aurora', 'solid color', 'daily'] },
  { id: 'accounts', name: 'User Accounts', icon: 'accounts', row: 'System', height: 420, keywords: ['user', 'name', 'username', 'picture', 'password', 'login', 'hint', 'automatic login'] },
  { id: 'startup', name: 'Startup Disk', icon: 'startupdisk', row: 'System', height: 290, keywords: ['boot', 'restart', 'glasspanes', 'disk', 'os'] },
  { id: 'about', name: 'About System', icon: 'aboutsystem', row: 'System', height: 470, keywords: ['version', 'build', 'storage', 'stats', 'streak', 'history', 'reset', 'erase', 'score'] },
  { id: 'seeker', name: 'Seeker', icon: 'seeker', row: 'Applications', height: 330, keywords: ['finder', 'sidebar', 'extensions', 'labels', 'trash', 'desktop', 'new window'] },
  { id: 'intext', name: 'InText', icon: 'intext', row: 'Applications', height: 420, keywords: ['text', 'rich text', 'plain text', 'font', 'encoding', 'txt', 'wrap'] },
  { id: 'sahara', name: 'Sahara', icon: 'sahara', row: 'Applications', height: 330, keywords: ['browser', 'home page', 'history', 'tabs', 'privacy', 'website data', 'fonts'] },
];
export const paneById = (id: string) => PANES.find((p) => p.id === id);
