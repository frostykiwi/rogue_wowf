import { CREATURE_FLAGS, OBJ_FLAGS, ObjInfo, Stats } from './types';

export interface MonsterDef {
  letter: string;
  name: string;
  carry: number;
  flags: number;
  stats: Stats;
}

const F = CREATURE_FLAGS;

export const MONSTERS: Record<string, MonsterDef> = {
  A: { letter: 'A', name: 'aquator', carry: 0, flags: F.ISMEAN, stats: { str: 10, exp: 20, lvl: 5, arm: 2, hpt: 1, dmg: '0x0/0x0', maxhp: 1 } },
  B: { letter: 'B', name: 'bat', carry: 0, flags: F.ISFLY, stats: { str: 10, exp: 1, lvl: 1, arm: 3, hpt: 1, dmg: '1x2', maxhp: 1 } },
  C: { letter: 'C', name: 'centaur', carry: 15, flags: 0, stats: { str: 10, exp: 17, lvl: 4, arm: 4, hpt: 1, dmg: '1x2/1x5/1x5', maxhp: 1 } },
  D: { letter: 'D', name: 'dragon', carry: 100, flags: F.ISMEAN, stats: { str: 10, exp: 5000, lvl: 10, arm: -1, hpt: 1, dmg: '1x8/1x8/3x10', maxhp: 1 } },
  E: { letter: 'E', name: 'emu', carry: 0, flags: F.ISMEAN, stats: { str: 10, exp: 2, lvl: 1, arm: 7, hpt: 1, dmg: '1x2', maxhp: 1 } },
  F: { letter: 'F', name: 'venus flytrap', carry: 0, flags: F.ISMEAN, stats: { str: 10, exp: 80, lvl: 8, arm: 3, hpt: 1, dmg: '0x0', maxhp: 1 } },
  G: { letter: 'G', name: 'griffin', carry: 20, flags: F.ISMEAN | F.ISFLY | F.ISREGEN, stats: { str: 10, exp: 2000, lvl: 13, arm: 2, hpt: 1, dmg: '4x3/3x5', maxhp: 1 } },
  H: { letter: 'H', name: 'hobgoblin', carry: 0, flags: F.ISMEAN, stats: { str: 10, exp: 3, lvl: 1, arm: 5, hpt: 1, dmg: '1x8', maxhp: 1 } },
  I: { letter: 'I', name: 'ice monster', carry: 0, flags: 0, stats: { str: 10, exp: 5, lvl: 1, arm: 9, hpt: 1, dmg: '0x0', maxhp: 1 } },
  J: { letter: 'J', name: 'jabberwock', carry: 70, flags: 0, stats: { str: 10, exp: 3000, lvl: 15, arm: 6, hpt: 1, dmg: '2x12/2x4', maxhp: 1 } },
  K: { letter: 'K', name: 'kestrel', carry: 0, flags: F.ISMEAN | F.ISFLY, stats: { str: 10, exp: 1, lvl: 1, arm: 7, hpt: 1, dmg: '1x4', maxhp: 1 } },
  L: { letter: 'L', name: 'leprechaun', carry: 0, flags: 0, stats: { str: 10, exp: 10, lvl: 3, arm: 8, hpt: 1, dmg: '1x1', maxhp: 1 } },
  M: { letter: 'M', name: 'medusa', carry: 40, flags: F.ISMEAN, stats: { str: 10, exp: 200, lvl: 8, arm: 2, hpt: 1, dmg: '3x4/3x4/2x5', maxhp: 1 } },
  N: { letter: 'N', name: 'nymph', carry: 100, flags: 0, stats: { str: 10, exp: 37, lvl: 3, arm: 9, hpt: 1, dmg: '0x0', maxhp: 1 } },
  O: { letter: 'O', name: 'orc', carry: 15, flags: F.ISGREED, stats: { str: 10, exp: 5, lvl: 1, arm: 6, hpt: 1, dmg: '1x8', maxhp: 1 } },
  P: { letter: 'P', name: 'phantom', carry: 0, flags: F.ISINVIS, stats: { str: 10, exp: 120, lvl: 8, arm: 3, hpt: 1, dmg: '4x4', maxhp: 1 } },
  Q: { letter: 'Q', name: 'quagga', carry: 0, flags: F.ISMEAN, stats: { str: 10, exp: 15, lvl: 3, arm: 3, hpt: 1, dmg: '1x5/1x5', maxhp: 1 } },
  R: { letter: 'R', name: 'rattlesnake', carry: 0, flags: F.ISMEAN, stats: { str: 10, exp: 9, lvl: 2, arm: 3, hpt: 1, dmg: '1x6', maxhp: 1 } },
  S: { letter: 'S', name: 'snake', carry: 0, flags: F.ISMEAN, stats: { str: 10, exp: 2, lvl: 1, arm: 5, hpt: 1, dmg: '1x3', maxhp: 1 } },
  T: { letter: 'T', name: 'troll', carry: 50, flags: F.ISREGEN | F.ISMEAN, stats: { str: 10, exp: 120, lvl: 6, arm: 4, hpt: 1, dmg: '1x8/1x8/2x6', maxhp: 1 } },
  U: { letter: 'U', name: 'black unicorn', carry: 0, flags: F.ISMEAN, stats: { str: 10, exp: 190, lvl: 7, arm: -2, hpt: 1, dmg: '1x9/1x9/2x9', maxhp: 1 } },
  V: { letter: 'V', name: 'vampire', carry: 20, flags: F.ISREGEN | F.ISMEAN, stats: { str: 10, exp: 350, lvl: 8, arm: 1, hpt: 1, dmg: '1x10', maxhp: 1 } },
  W: { letter: 'W', name: 'wraith', carry: 0, flags: 0, stats: { str: 10, exp: 55, lvl: 5, arm: 4, hpt: 1, dmg: '1x6', maxhp: 1 } },
  X: { letter: 'X', name: 'xeroc', carry: 30, flags: 0, stats: { str: 10, exp: 100, lvl: 7, arm: 7, hpt: 1, dmg: '4x4', maxhp: 1 } },
  Y: { letter: 'Y', name: 'yeti', carry: 30, flags: 0, stats: { str: 10, exp: 50, lvl: 4, arm: 6, hpt: 1, dmg: '1x6/1x6', maxhp: 1 } },
  Z: { letter: 'Z', name: 'zombie', carry: 0, flags: F.ISMEAN, stats: { str: 10, exp: 6, lvl: 2, arm: 8, hpt: 1, dmg: '1x8', maxhp: 1 } },
};

export const LVL_MONS = [
  'K', 'E', 'B', 'S', 'H', 'I', 'R', 'O', 'Z', 'L', 'C', 'Q', 'A',
  'N', 'Y', 'F', 'T', 'W', 'P', 'X', 'U', 'M', 'V', 'G', 'J', 'D',
];

export const WAND_MONS = [
  'K', 'E', 'B', 'S', 'H', null, 'R', 'O', 'Z', null, 'C', 'Q', 'A',
  null, 'Y', null, 'T', 'W', 'P', null, 'U', 'M', 'V', 'G', 'J', null,
];

export const E_LEVELS = [
  10, 20, 40, 80, 160, 320, 640, 1300, 2600, 5200,
  13000, 26000, 50000, 100000, 200000, 400000, 800000, 2000000, 4000000, 8000000, 0,
];

export const STR_PLUS = [
  -7, -6, -5, -4, -3, -2, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1,
  1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3,
];

export const ADD_DAM = [
  -7, -6, -5, -4, -3, -2, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3,
  3, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6,
];

export const A_CLASS = [8, 7, 7, 6, 5, 4, 4, 3];

export const WEAPON_TYPES = {
  MACE: 0,
  SWORD: 1,
  BOW: 2,
  ARROW: 3,
  DAGGER: 4,
  TWOSWORD: 5,
  DART: 6,
  SHURIKEN: 7,
  SPEAR: 8,
} as const;

export const INIT_WEAPS = [
  { dam: '2x4', hrl: '1x3', launch: -1, flags: 0 },
  { dam: '3x4', hrl: '1x2', launch: -1, flags: 0 },
  { dam: '1x1', hrl: '1x1', launch: -1, flags: 0 },
  { dam: '1x1', hrl: '2x3', launch: 2, flags: OBJ_FLAGS.ISMANY | OBJ_FLAGS.ISMISL },
  { dam: '1x6', hrl: '1x4', launch: -1, flags: OBJ_FLAGS.ISMISL },
  { dam: '4x4', hrl: '1x2', launch: -1, flags: 0 },
  { dam: '1x1', hrl: '1x3', launch: -1, flags: OBJ_FLAGS.ISMANY | OBJ_FLAGS.ISMISL },
  { dam: '1x2', hrl: '2x4', launch: -1, flags: OBJ_FLAGS.ISMANY | OBJ_FLAGS.ISMISL },
  { dam: '2x3', hrl: '1x6', launch: -1, flags: OBJ_FLAGS.ISMISL },
];

export const TR_NAMES = [
  'a trapdoor',
  'an arrow trap',
  'a sleeping gas trap',
  'a beartrap',
  'a teleport trap',
  'a poison dart trap',
  'a rust trap',
  'a mysterious trap',
];

export const TRAP_TYPES = {
  T_DOOR: 0,
  T_ARROW: 1,
  T_SLEEP: 2,
  T_BEAR: 3,
  T_TELEP: 4,
  T_DART: 5,
  T_RUST: 6,
  T_MYST: 7,
} as const;

export const POTION_TYPES = {
  P_CONFUSE: 0, P_LSD: 1, P_POISON: 2, P_STRENGTH: 3, P_SEEINVIS: 4,
  P_HEALING: 5, P_MFIND: 6, P_TFIND: 7, P_RAISE: 8, P_XHEAL: 9,
  P_HASTE: 10, P_RESTORE: 11, P_BLIND: 12, P_LEVIT: 13,
} as const;

export const SCROLL_TYPES = {
  S_CONFUSE: 0, S_MAP: 1, S_HOLD: 2, S_SLEEP: 3, S_ARMOR: 4,
  S_ID_POTION: 5, S_ID_SCROLL: 6, S_ID_WEAPON: 7, S_ID_ARMOR: 8, S_ID_R_OR_S: 9,
  S_SCARE: 10, S_FDET: 11, S_TELEP: 12, S_ENCH: 13, S_CREATE: 14,
  S_REMOVE: 15, S_AGGR: 16, S_PROTECT: 17,
} as const;

export const RING_TYPES = {
  R_PROTECT: 0, R_ADDSTR: 1, R_SUSTSTR: 2, R_SEARCH: 3, R_SEEINVIS: 4,
  R_NOP: 5, R_AGGR: 6, R_ADDHIT: 7, R_ADDDAM: 8, R_REGEN: 9,
  R_DIGEST: 10, R_TELEPORT: 11, R_STEALTH: 12, R_SUSTARM: 13,
} as const;

export const STICK_TYPES = {
  WS_LIGHT: 0, WS_INVIS: 1, WS_ELECT: 2, WS_FIRE: 3, WS_COLD: 4,
  WS_POLYMORPH: 5, WS_MISSILE: 6, WS_HASTE_M: 7, WS_SLOW_M: 8, WS_DRAIN: 9,
  WS_NOP: 10, WS_TELAWAY: 11, WS_TELTO: 12, WS_CANCEL: 13,
} as const;

export const THINGS_PROBS = [
  { type: '!' as const, prob: 26 },
  { type: '?' as const, prob: 36 },
  { type: ':' as const, prob: 16 },
  { type: ')' as const, prob: 7 },
  { type: ']' as const, prob: 7 },
  { type: '=' as const, prob: 4 },
  { type: '/' as const, prob: 4 },
];

export const BASE_ARM_INFO: ObjInfo[] = [
  { name: 'leather armor', prob: 20, worth: 20, guess: null, know: false },
  { name: 'ring mail', prob: 15, worth: 25, guess: null, know: false },
  { name: 'studded leather armor', prob: 15, worth: 20, guess: null, know: false },
  { name: 'scale mail', prob: 13, worth: 30, guess: null, know: false },
  { name: 'chain mail', prob: 12, worth: 75, guess: null, know: false },
  { name: 'splint mail', prob: 10, worth: 80, guess: null, know: false },
  { name: 'banded mail', prob: 10, worth: 90, guess: null, know: false },
  { name: 'plate mail', prob: 5, worth: 150, guess: null, know: false },
];

export const BASE_POT_INFO: ObjInfo[] = [
  { name: 'confusion', prob: 7, worth: 5, guess: null, know: false },
  { name: 'hallucination', prob: 8, worth: 5, guess: null, know: false },
  { name: 'poison', prob: 8, worth: 5, guess: null, know: false },
  { name: 'gain strength', prob: 13, worth: 150, guess: null, know: false },
  { name: 'see invisible', prob: 3, worth: 100, guess: null, know: false },
  { name: 'healing', prob: 13, worth: 130, guess: null, know: false },
  { name: 'monster detection', prob: 6, worth: 130, guess: null, know: false },
  { name: 'magic detection', prob: 6, worth: 105, guess: null, know: false },
  { name: 'raise level', prob: 2, worth: 250, guess: null, know: false },
  { name: 'extra healing', prob: 5, worth: 200, guess: null, know: false },
  { name: 'haste self', prob: 5, worth: 190, guess: null, know: false },
  { name: 'restore strength', prob: 13, worth: 130, guess: null, know: false },
  { name: 'blindness', prob: 5, worth: 5, guess: null, know: false },
  { name: 'levitation', prob: 6, worth: 75, guess: null, know: false },
];

export const BASE_RING_INFO: ObjInfo[] = [
  { name: 'protection', prob: 9, worth: 400, guess: null, know: false },
  { name: 'add strength', prob: 9, worth: 400, guess: null, know: false },
  { name: 'sustain strength', prob: 5, worth: 280, guess: null, know: false },
  { name: 'searching', prob: 10, worth: 420, guess: null, know: false },
  { name: 'see invisible', prob: 10, worth: 310, guess: null, know: false },
  { name: 'adornment', prob: 1, worth: 10, guess: null, know: false },
  { name: 'aggravate monster', prob: 10, worth: 10, guess: null, know: false },
  { name: 'dexterity', prob: 8, worth: 440, guess: null, know: false },
  { name: 'increase damage', prob: 8, worth: 400, guess: null, know: false },
  { name: 'regeneration', prob: 4, worth: 460, guess: null, know: false },
  { name: 'slow digestion', prob: 9, worth: 240, guess: null, know: false },
  { name: 'teleportation', prob: 5, worth: 30, guess: null, know: false },
  { name: 'stealth', prob: 7, worth: 470, guess: null, know: false },
  { name: 'maintain armor', prob: 5, worth: 380, guess: null, know: false },
];

export const BASE_SCR_INFO: ObjInfo[] = [
  { name: 'monster confusion', prob: 7, worth: 140, guess: null, know: false },
  { name: 'magic mapping', prob: 4, worth: 150, guess: null, know: false },
  { name: 'hold monster', prob: 2, worth: 180, guess: null, know: false },
  { name: 'sleep', prob: 3, worth: 5, guess: null, know: false },
  { name: 'enchant armor', prob: 7, worth: 160, guess: null, know: false },
  { name: 'identify potion', prob: 10, worth: 80, guess: null, know: false },
  { name: 'identify scroll', prob: 10, worth: 80, guess: null, know: false },
  { name: 'identify weapon', prob: 6, worth: 80, guess: null, know: false },
  { name: 'identify armor', prob: 7, worth: 100, guess: null, know: false },
  { name: 'identify ring, wand or staff', prob: 10, worth: 115, guess: null, know: false },
  { name: 'scare monster', prob: 3, worth: 200, guess: null, know: false },
  { name: 'food detection', prob: 2, worth: 60, guess: null, know: false },
  { name: 'teleportation', prob: 5, worth: 165, guess: null, know: false },
  { name: 'enchant weapon', prob: 8, worth: 150, guess: null, know: false },
  { name: 'create monster', prob: 4, worth: 75, guess: null, know: false },
  { name: 'remove curse', prob: 7, worth: 105, guess: null, know: false },
  { name: 'aggravate monsters', prob: 3, worth: 20, guess: null, know: false },
  { name: 'protect armor', prob: 2, worth: 250, guess: null, know: false },
];

export const BASE_WEAP_INFO: ObjInfo[] = [
  { name: 'mace', prob: 11, worth: 8, guess: null, know: false },
  { name: 'long sword', prob: 11, worth: 15, guess: null, know: false },
  { name: 'short bow', prob: 12, worth: 15, guess: null, know: false },
  { name: 'arrow', prob: 12, worth: 1, guess: null, know: false },
  { name: 'dagger', prob: 8, worth: 3, guess: null, know: false },
  { name: 'two handed sword', prob: 10, worth: 75, guess: null, know: false },
  { name: 'dart', prob: 12, worth: 2, guess: null, know: false },
  { name: 'shuriken', prob: 12, worth: 5, guess: null, know: false },
  { name: 'spear', prob: 12, worth: 5, guess: null, know: false },
];

export const BASE_WS_INFO: ObjInfo[] = [
  { name: 'light', prob: 12, worth: 250, guess: null, know: false },
  { name: 'invisibility', prob: 6, worth: 5, guess: null, know: false },
  { name: 'lightning', prob: 3, worth: 330, guess: null, know: false },
  { name: 'fire', prob: 3, worth: 330, guess: null, know: false },
  { name: 'cold', prob: 3, worth: 330, guess: null, know: false },
  { name: 'polymorph', prob: 15, worth: 310, guess: null, know: false },
  { name: 'magic missile', prob: 10, worth: 170, guess: null, know: false },
  { name: 'haste monster', prob: 10, worth: 5, guess: null, know: false },
  { name: 'slow monster', prob: 11, worth: 350, guess: null, know: false },
  { name: 'drain life', prob: 9, worth: 300, guess: null, know: false },
  { name: 'nothing', prob: 1, worth: 5, guess: null, know: false },
  { name: 'teleport away', prob: 6, worth: 340, guess: null, know: false },
  { name: 'teleport to', prob: 6, worth: 50, guess: null, know: false },
  { name: 'cancellation', prob: 5, worth: 280, guess: null, know: false },
];

export const RAINBOW = [
  'amber', 'aquamarine', 'black', 'blue', 'brown', 'clear', 'crimson', 'cyan',
  'ecru', 'gold', 'green', 'grey', 'magenta', 'orange', 'pink', 'plaid',
  'purple', 'red', 'silver', 'tan', 'tangerine', 'topaz', 'turquoise',
  'vermilion', 'violet', 'white', 'yellow',
];

export const SYLLS = [
  'a', 'ab', 'ag', 'aks', 'ala', 'an', 'app', 'arg', 'arze', 'ash',
  'bek', 'bie', 'bit', 'bjor', 'blu', 'bot', 'bu', 'byt', 'comp',
  'con', 'cos', 'cre', 'dalf', 'dan', 'den', 'do', 'e', 'eep', 'el',
  'eng', 'er', 'ere', 'erk', 'esh', 'evs', 'fa', 'fid', 'fri', 'fu',
  'gan', 'gar', 'glen', 'gop', 'gre', 'ha', 'hyd', 'i', 'ing', 'ip',
  'ish', 'it', 'ite', 'iv', 'jo', 'kho', 'kli', 'klis', 'la', 'lech',
  'mar', 'me', 'mi', 'mic', 'mik', 'mon', 'mung', 'mur', 'nej',
  'nelg', 'nep', 'ner', 'nes', 'nih', 'nin', 'o', 'od', 'ood',
  'org', 'orn', 'ox', 'oxy', 'pay', 'ple', 'plu', 'po', 'pot',
  'prok', 're', 'rea', 'rhov', 'ri', 'ro', 'rog', 'rok', 'rol', 'sa',
  'san', 'sat', 'sef', 'seh', 'shu', 'ski', 'sna', 'sne', 'snik',
  'sno', 'so', 'sol', 'sri', 'sta', 'sun', 'ta', 'tab', 'tem',
  'ther', 'ti', 'tox', 'trol', 'tue', 'turs', 'u', 'ulk', 'um', 'un',
  'uni', 'ur', 'val', 'viv', 'vly', 'vom', 'wah', 'wed', 'werg',
  'wex', 'whon', 'wun', 'xo', 'y', 'yot', 'yu', 'zant', 'zeb', 'zim',
  'zok', 'zon', 'zum',
];

export const STONES = [
  { name: 'agate', value: 25 }, { name: 'alexandrite', value: 40 },
  { name: 'amethyst', value: 50 }, { name: 'carnelian', value: 40 },
  { name: 'diamond', value: 300 }, { name: 'emerald', value: 300 },
  { name: 'germanium', value: 225 }, { name: 'granite', value: 5 },
  { name: 'garnet', value: 50 }, { name: 'jade', value: 150 },
  { name: 'kryptonite', value: 300 }, { name: 'lapis lazuli', value: 50 },
  { name: 'moonstone', value: 50 }, { name: 'obsidian', value: 15 },
  { name: 'onyx', value: 60 }, { name: 'opal', value: 200 },
  { name: 'pearl', value: 220 }, { name: 'peridot', value: 63 },
  { name: 'ruby', value: 350 }, { name: 'sapphire', value: 285 },
  { name: 'stibotantalite', value: 200 }, { name: 'tiger eye', value: 50 },
  { name: 'topaz', value: 60 }, { name: 'turquoise', value: 70 },
  { name: 'taaffeite', value: 300 }, { name: 'zircon', value: 80 },
];

export const WOOD = [
  'avocado wood', 'balsa', 'bamboo', 'banyan', 'birch', 'cedar', 'cherry',
  'cinnibar', 'cypress', 'dogwood', 'driftwood', 'ebony', 'elm', 'eucalyptus',
  'fall', 'hemlock', 'holly', 'ironwood', 'kukui wood', 'mahogany',
  'manzanita', 'maple', 'oaken', 'persimmon wood', 'pecan', 'pine', 'poplar',
  'redwood', 'rosewood', 'spruce', 'teak', 'walnut', 'zebrawood',
];

export const METAL = [
  'aluminum', 'beryllium', 'bone', 'brass', 'bronze', 'copper', 'electrum',
  'gold', 'iron', 'lead', 'magnesium', 'mercury', 'nickel', 'pewter',
  'platinum', 'steel', 'silver', 'silicon', 'tin', 'titanium', 'tungsten', 'zinc',
];

export function rnd(range: number): number {
  if (range <= 0) return 0;
  return Math.floor(Math.random() * range);
}

export function roll(number: number, sides: number): number {
  let total = 0;
  for (let i = 0; i < number; i++) {
    total += rnd(sides) + 1;
  }
  return total;
}

export function spread(nm: number): number {
  return nm - Math.floor(nm / 20) + rnd(Math.floor(nm / 10) + 1);
}

let idSeq = 1;
export function nextId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${(idSeq++).toString(36)}`;
}
