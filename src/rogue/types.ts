export const NUMLINES = 24;
export const NUMCOLS = 80;
export const MAXROOMS = 9;
export const MAXPACK = 23;
export const MAXTRAPS = 10;
export const AMULETLEVEL = 26;
export const BOLT_LENGTH = 6;
export const LAMPDIST = 3;

export const HUNGERTIME = 1300;
export const MORETIME = 150;
export const STARVETIME = 850;
export const HEALTIME = 30;
export const HUHDURATION = 20;
export const SEEDURATION = 850;
export const WANDERTIME = 70;

export const TILE = {
  PASSAGE: '#',
  DOOR: '+',
  FLOOR: '.',
  PLAYER: '@',
  TRAP: '^',
  STAIRS: '%',
  GOLD: '*',
  POTION: '!',
  SCROLL: '?',
  MAGIC: '$',
  FOOD: ':',
  WEAPON: ')',
  ARMOR: ']',
  AMULET: ',',
  RING: '=',
  STICK: '/',
  WALL_V: '|',
  WALL_H: '-',
  EMPTY: ' ',
} as const;

export const ROOM_FLAGS = {
  ISDARK: 0x01,
  ISGONE: 0x02,
  ISMAZE: 0x04,
} as const;

export const OBJ_FLAGS = {
  ISCURSED: 0x01,
  ISKNOW: 0x02,
  ISMISL: 0x04,
  ISMANY: 0x08,
  ISFOUND: 0x10,
  ISPROT: 0x20,
} as const;

export const CREATURE_FLAGS = {
  CANHUH: 0x0001,
  CANSEE: 0x0002,
  ISBLIND: 0x0004,
  ISCANC: 0x0008,
  ISLEVIT: 0x0008,
  ISFOUND: 0x0010,
  ISGREED: 0x0020,
  ISHASTE: 0x0040,
  ISTARGET: 0x0080,
  ISHELD: 0x0100,
  ISHUH: 0x0200,
  ISINVIS: 0x0400,
  ISMEAN: 0x0800,
  ISHALU: 0x0800,
  ISREGEN: 0x1000,
  ISRUN: 0x2000,
  SEEMONST: 0x4000,
  ISFLY: 0x4000,
  ISSLOW: 0x8000,
} as const;

export const PLACE_FLAGS = {
  F_PASS: 0x80,
  F_SEEN: 0x40,
  F_DROPPED: 0x20,
  F_REAL: 0x10,
  F_PNUM: 0x0f,
  F_TMASK: 0x07,
} as const;

export type ItemType = '!' | '?' | ':' | ')' | ']' | '=' | '/' | '*' | ',';

export interface Coord {
  x: number;
  y: number;
}

export interface ObjInfo {
  name: string;
  prob: number;
  worth: number;
  guess: string | null;
  know: boolean;
}

export interface Room {
  id: number;
  pos: Coord;
  max: Coord;
  gold: Coord;
  goldval: number;
  flags: number;
  exits: Coord[];
}

export interface Stats {
  str: number;
  exp: number;
  lvl: number;
  arm: number;
  hpt: number;
  dmg: string;
  maxhp: number;
}

export interface Item {
  id: string;
  type: ItemType;
  pos: Coord;
  packch: string;
  damage: string;
  hurldmg: string;
  launch: number;
  count: number;
  which: number;
  hplus: number;
  dplus: number;
  arm: number; // also charges for sticks, goldval for gold
  flags: number;
  group: number;
  label: string | null;
}

export interface Monster {
  id: string;
  type: string; // 'A'..'Z'
  disguise: string;
  pos: Coord;
  turn: boolean;
  dest: Coord | null;
  flags: number;
  stats: Stats;
  roomId: number | null;
  pack: Item[];
}

export interface Place {
  ch: string;
  flags: number;
  monstId: string | null;
  revealed: boolean;
}

export interface Fuse {
  id: string;
  remaining: number;
}

export type PendingPrompt =
  | { kind: 'item'; action: string; filter: ItemType | 'R_OR_S' | null; pendingDir?: Coord }
  | { kind: 'dir'; action: 'throw' | 'zap' | 'identify_trap' }
  | { kind: 'hand'; itemId: string; mode: 'puton' | 'remove' }
  | { kind: 'quit' }
  | { kind: 'call'; itemId: string }
  | null;

export type OverlayMode = 'none' | 'help' | 'inventory' | 'discovered' | 'scores' | 'tombstone';

export interface ScoreEntry {
  id: string;
  name: string;
  gold: number;
  level: number;
  maxLevel: number;
  cause: string;
  won: boolean;
  date: string;
}

export interface GameState {
  playerName: string;
  playing: boolean;
  won: boolean;
  deathCause: string | null;
  level: number;
  maxLevel: number;
  purse: number;
  amulet: boolean;
  foodLeft: number;
  noFood: number;
  hungryState: number; // 0=ok, 1=hungry, 2=weak, 3=faint
  noCommand: number;
  noMove: number;
  quiet: number;
  vfHit: number;
  turns: number;
  between: number;
  wanderTimer: number;
  nextGroup: number;
  hero: Coord;
  heroStats: Stats;
  maxStr: number;
  heroFlags: number;
  proomId: number | null;
  curWeaponId: string | null;
  curArmorId: string | null;
  curRingLeftId: string | null;
  curRingRightId: string | null;
  pack: Item[];
  places: Place[][]; // [NUMLINES][NUMCOLS]
  rooms: Room[];
  lvlObj: Item[];
  monsters: Monster[];
  stairs: Coord;
  seenStairs: boolean;
  potColors: string[];
  potInfo: ObjInfo[];
  scrNames: string[];
  scrInfo: ObjInfo[];
  ringStones: string[];
  ringInfo: ObjInfo[];
  wsMade: string[];
  wsType: ('wand' | 'staff')[];
  wsInfo: ObjInfo[];
  weapInfo: ObjInfo[];
  armInfo: ObjInfo[];
  fuses: Fuse[];
  messages: string[];
  lastMsg: string;
  pendingPrompt: PendingPrompt;
  overlay: OverlayMode;
  detectOverlay: { y: number; x: number; ch: string }[] | null;
}
