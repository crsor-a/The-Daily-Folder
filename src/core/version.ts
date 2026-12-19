// Fruit X Tabby is in alpha: no inception date yet, so the version is a fixed alpha label.
// When a start date exists, Version 10.6.N (N = days since inception) replaces this.
export const VERSION = {
  marketing: '10.6',
  stage: 'Alpha',
  build: '10A001',
  get label() { return `${this.marketing} ${this.stage}`; },
};
export const OS_NAME = 'Fruit X Tabby';
// Fruit X Tabby and GlassPanes RT alternate by local day (see core/os.ts).
export const OS_ALTERNATION_ENABLED = true;
export const GP_VERSION = { marketing: '2002', stage: 'Alpha', build: '2600.alpha', get label() { return `Version ${this.marketing} ${this.stage}`; } };
