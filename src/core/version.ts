// Fruit X Tabby is in alpha: no inception date yet, so the version is a fixed alpha label.
// When a start date exists, Version 10.6.N (N = days since inception) replaces this.
export const VERSION = {
  marketing: '10.6',
  stage: 'Alpha',
  build: '10A001',
  get label() { return `${this.marketing} ${this.stage}`; },
};
export const OS_NAME = 'Fruit X Tabby';
// GlassPanes RT is not built yet. When it ships, set this to true and Fruit X / GlassPanes alternate by local day.
export const OS_ALTERNATION_ENABLED = false;
