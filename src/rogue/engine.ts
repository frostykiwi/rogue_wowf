import {
  ADD_DAM,
  A_CLASS,
  BASE_ARM_INFO,
  BASE_POT_INFO,
  BASE_RING_INFO,
  BASE_SCR_INFO,
  BASE_WEAP_INFO,
  BASE_WS_INFO,
  E_LEVELS,
  METAL,
  MONSTERS,
  POTION_TYPES,
  RAINBOW,
  RING_TYPES,
  SCROLL_TYPES,
  STICK_TYPES,
  STONES,
  STR_PLUS,
  SYLLS,
  TRAP_TYPES,
  TR_NAMES,
  WOOD,
  nextId,
  rnd,
  roll,
  spread,
} from './data';
import {
  canSee,
  createEmptyPlaces,
  dist,
  enterRoom,
  findFloor,
  generateLevel,
  getMonsterAt,
  initWeapon,
  newMonster,
  randMonster,
  revealAroundHero,
  roomIn,
  seeMonst,
  stepOk,
  winAt,
} from './dungeon';
import {
  BOLT_LENGTH,
  CREATURE_FLAGS,
  Coord,
  GameState,
  HEALTIME,
  HUHDURATION,
  HUNGERTIME,
  Item,
  ItemType,
  MAXPACK,
  MORETIME,
  Monster,
  NUMLINES,
  NUMCOLS,
  OBJ_FLAGS,
  PLACE_FLAGS,
  ROOM_FLAGS,
  SEEDURATION,
  STARVETIME,
  ScoreEntry,
  TILE,
  WANDERTIME,
} from './types';

export const SCOREBOARD_KEY = 'RogueWoWFDB_Scores';
export const SAVEGAME_KEY = 'RogueWoWFCharDB_Save';

function cloneInfo<T>(arr: T[]): T[] {
  return arr.map((x) => ({ ...x }));
}

function initColors(): string[] {
  const pool = [...RAINBOW];
  const res: string[] = [];
  for (let i = 0; i < BASE_POT_INFO.length; i++) {
    const idx = rnd(pool.length);
    res.push(pool.splice(idx, 1)[0]);
  }
  return res;
}

function initScrollNames(): string[] {
  const res: string[] = [];
  for (let i = 0; i < BASE_SCR_INFO.length; i++) {
    const words: string[] = [];
    const nwords = rnd(3) + 2;
    for (let w = 0; w < nwords; w++) {
      let word = '';
      const nsyl = rnd(3) + 1;
      for (let s = 0; s < nsyl; s++) {
        word += SYLLS[rnd(SYLLS.length)];
      }
      words.push(word);
    }
    res.push(words.join(' ').slice(0, 38));
  }
  return res;
}

function initStones(ringInfo: typeof BASE_RING_INFO): string[] {
  const pool = [...STONES];
  const res: string[] = [];
  for (let i = 0; i < ringInfo.length; i++) {
    const idx = rnd(pool.length);
    const st = pool.splice(idx, 1)[0];
    res.push(st.name);
    ringInfo[i].worth += st.value;
  }
  return res;
}

function initMaterials(): { wsMade: string[]; wsType: ('wand' | 'staff')[] } {
  const woodPool = [...WOOD];
  const metalPool = [...METAL];
  const wsMade: string[] = [];
  const wsType: ('wand' | 'staff')[] = [];
  for (let i = 0; i < BASE_WS_INFO.length; i++) {
    if (rnd(2) === 0 && metalPool.length > 0) {
      wsType.push('wand');
      wsMade.push(metalPool.splice(rnd(metalPool.length), 1)[0]);
    } else {
      wsType.push('staff');
      wsMade.push(woodPool.splice(rnd(woodPool.length), 1)[0]);
    }
  }
  return { wsMade, wsType };
}

export function createNewGame(playerName = 'Adventurer'): GameState {
  const ringInfo = cloneInfo(BASE_RING_INFO);
  const { wsMade, wsType } = initMaterials();

  const state: GameState = {
    playerName,
    playing: true,
    won: false,
    deathCause: null,
    level: 1,
    maxLevel: 1,
    purse: 0,
    amulet: false,
    foodLeft: HUNGERTIME,
    noFood: 0,
    hungryState: 0,
    noCommand: 0,
    noMove: 0,
    quiet: 0,
    vfHit: 0,
    turns: 0,
    between: 0,
    wanderTimer: WANDERTIME,
    nextGroup: 2,
    hero: { x: 10, y: 10 },
    heroStats: { str: 16, exp: 0, lvl: 1, arm: 10, hpt: 12, dmg: '1x4', maxhp: 12 },
    maxStr: 16,
    heroFlags: 0,
    proomId: null,
    curWeaponId: null,
    curArmorId: null,
    curRingLeftId: null,
    curRingRightId: null,
    pack: [],
    places: createEmptyPlaces(),
    rooms: [],
    lvlObj: [],
    monsters: [],
    stairs: { x: 10, y: 10 },
    seenStairs: false,
    potColors: initColors(),
    potInfo: cloneInfo(BASE_POT_INFO),
    scrNames: initScrollNames(),
    scrInfo: cloneInfo(BASE_SCR_INFO),
    ringStones: initStones(ringInfo),
    ringInfo,
    wsMade,
    wsType,
    wsInfo: cloneInfo(BASE_WS_INFO),
    weapInfo: cloneInfo(BASE_WEAP_INFO),
    armInfo: cloneInfo(BASE_ARM_INFO),
    fuses: [],
    messages: [
      `Welcome to RogueWoWF, ${playerName}. Descend to level 26 for the Amulet of Yendor!`,
    ],
    lastMsg: `Welcome to RogueWoWF, ${playerName}.`,
    pendingPrompt: null,
    overlay: 'none',
    detectOverlay: null,
  };

  // Starting equipment matching init_player()
  const food: Item = {
    id: nextId('item'),
    type: ':',
    pos: { x: 0, y: 0 },
    packch: 'a',
    damage: '0x0',
    hurldmg: '0x0',
    launch: -1,
    count: 1,
    which: 0,
    hplus: 0,
    dplus: 0,
    arm: 0,
    flags: 0,
    group: 0,
    label: null,
  };
  addToPack(state, food, true);

  const armor: Item = {
    id: nextId('item'),
    type: ']',
    pos: { x: 0, y: 0 },
    packch: 'b',
    damage: '0x0',
    hurldmg: '0x0',
    launch: -1,
    count: 1,
    which: 1, // RING_MAIL
    hplus: 0,
    dplus: 0,
    arm: A_CLASS[1] - 1, // +1 ring mail (AC 6)
    flags: OBJ_FLAGS.ISKNOW,
    group: 0,
    label: null,
  };
  addToPack(state, armor, true);
  state.curArmorId = armor.id;

  const mace = initWeapon(state, 0); // +1,+1 mace
  mace.hplus = 1;
  mace.dplus = 1;
  mace.flags |= OBJ_FLAGS.ISKNOW;
  addToPack(state, mace, true);
  state.curWeaponId = mace.id;

  const bow = initWeapon(state, 2); // +1 short bow
  bow.hplus = 1;
  bow.flags |= OBJ_FLAGS.ISKNOW;
  addToPack(state, bow, true);

  const arrows = initWeapon(state, 3); // 25-39 arrows
  arrows.count = rnd(15) + 25;
  arrows.flags |= OBJ_FLAGS.ISKNOW;
  addToPack(state, arrows, true);

  generateLevel(state);
  return state;
}

export function addMsg(state: GameState, text: string): void {
  const clean = text.charAt(0).toUpperCase() + text.slice(1);
  state.lastMsg = clean;
  state.messages = [...state.messages.slice(-49), clean];
}

export function getCurArmor(state: GameState): Item | null {
  return state.pack.find((i) => i.id === state.curArmorId) ?? null;
}

export function getCurWeapon(state: GameState): Item | null {
  return state.pack.find((i) => i.id === state.curWeaponId) ?? null;
}

export function getCurRing(state: GameState, hand: 0 | 1): Item | null {
  const id = hand === 0 ? state.curRingLeftId : state.curRingRightId;
  return state.pack.find((i) => i.id === id) ?? null;
}

export function isWearingRing(state: GameState, which: number): boolean {
  const l = getCurRing(state, 0);
  const r = getCurRing(state, 1);
  return (l !== null && l.which === which) || (r !== null && r.which === which);
}

export function getEffectiveAC(state: GameState): number {
  const arm = getCurArmor(state);
  let ac = arm ? arm.arm : state.heroStats.arm;
  const l = getCurRing(state, 0);
  const r = getCurRing(state, 1);
  if (l && l.which === RING_TYPES.R_PROTECT) ac -= l.arm;
  if (r && r.which === RING_TYPES.R_PROTECT) ac -= r.arm;
  return ac;
}

function nextPackChar(pack: Item[]): string {
  const used = new Set(pack.map((p) => p.packch));
  for (let i = 0; i < 26; i++) {
    const ch = String.fromCharCode(97 + i);
    if (!used.has(ch)) return ch;
  }
  return '?';
}

export function addToPack(state: GameState, obj: Item, silent = false): boolean {
  if (obj.type === TILE.AMULET) {
    state.amulet = true;
  }
  // Stackable items
  if (obj.type === '!' || obj.type === '?' || obj.type === ':') {
    const match = state.pack.find((p) => p.type === obj.type && p.which === obj.which);
    if (match) {
      match.count += obj.count;
      if (!silent) addMsg(state, `You now have ${invName(state, match)}.`);
      return true;
    }
  } else if (obj.group > 0) {
    const match = state.pack.find((p) => p.group === obj.group && p.type === obj.type && p.which === obj.which);
    if (match) {
      match.count += obj.count;
      if (!silent) addMsg(state, `You now have ${invName(state, match)}.`);
      return true;
    }
  }

  if (state.pack.length >= MAXPACK) {
    if (!silent) addMsg(state, "You can't carry anything else.");
    return false;
  }
  obj.packch = nextPackChar(state.pack);
  state.pack.push(obj);
  state.pack.sort((a, b) => a.packch.localeCompare(b.packch));
  if (!silent) addMsg(state, `You now have ${invName(state, obj)} (${obj.packch}).`);
  return true;
}

export function removeFromPack(state: GameState, obj: Item, all = false): Item {
  if (!all && obj.count > 1 && (obj.type === '!' || obj.type === '?' || obj.type === ':' || (obj.flags & OBJ_FLAGS.ISMANY))) {
    obj.count -= 1;
    return { ...obj, count: 1, id: nextId('item') };
  }
  state.pack = state.pack.filter((i) => i.id !== obj.id);
  if (state.curWeaponId === obj.id) state.curWeaponId = null;
  if (state.curArmorId === obj.id) state.curArmorId = null;
  if (state.curRingLeftId === obj.id) state.curRingLeftId = null;
  if (state.curRingRightId === obj.id) state.curRingRightId = null;
  return obj;
}

export function invName(state: GameState, obj: Item): string {
  const numStr = (n1: number, n2?: number) => {
    const s1 = n1 < 0 ? `${n1}` : `+${n1}`;
    if (n2 === undefined) return s1;
    return `${s1},${n2 < 0 ? `${n2}` : `+${n2}`}`;
  };
  let s = '';
  switch (obj.type) {
    case '!': {
      const info = state.potInfo[obj.which];
      const col = state.potColors[obj.which];
      if (info.know) {
        s = `${obj.count === 1 ? 'a' : obj.count} potion${obj.count === 1 ? '' : 's'} of ${info.name}`;
      } else if (info.guess) {
        s = `${obj.count === 1 ? 'a' : obj.count} ${col} potion${obj.count === 1 ? '' : 's'} called ${info.guess}`;
      } else {
        s = `${obj.count === 1 ? 'a' : obj.count} ${col} potion${obj.count === 1 ? '' : 's'}`;
      }
      break;
    }
    case '?': {
      const info = state.scrInfo[obj.which];
      const titled = state.scrNames[obj.which];
      if (info.know) {
        s = `${obj.count === 1 ? 'a' : obj.count} scroll${obj.count === 1 ? '' : 's'} of ${info.name}`;
      } else if (info.guess) {
        s = `${obj.count === 1 ? 'a' : obj.count} scroll${obj.count === 1 ? '' : 's'} called ${info.guess}`;
      } else {
        s = `${obj.count === 1 ? 'a' : obj.count} scroll${obj.count === 1 ? '' : 's'} titled '${titled}'`;
      }
      break;
    }
    case ':': {
      if (obj.which === 1) {
        s = obj.count === 1 ? 'a slime-mold' : `${obj.count} slime-molds`;
      } else {
        s = obj.count === 1 ? 'some food' : `${obj.count} rations of food`;
      }
      break;
    }
    case ')': {
      const name = state.weapInfo[obj.which].name;
      const plus = obj.flags & OBJ_FLAGS.ISKNOW ? `${numStr(obj.hplus, obj.dplus)} ` : '';
      s = obj.count === 1 ? `a ${plus}${name}` : `${obj.count} ${plus}${name}s`;
      if (obj.id === state.curWeaponId) s += ' (weapon in hand)';
      break;
    }
    case ']': {
      const name = state.armInfo[obj.which].name;
      if (obj.flags & OBJ_FLAGS.ISKNOW) {
        const bonus = A_CLASS[obj.which] - obj.arm;
        s = `${numStr(bonus)} ${name} [armor class ${obj.arm}]`;
      } else {
        s = name;
      }
      if (obj.id === state.curArmorId) s += ' (being worn)';
      break;
    }
    case '=': {
      const info = state.ringInfo[obj.which];
      const stone = state.ringStones[obj.which];
      if (info.know) {
        let bon = '';
        if ((obj.flags & OBJ_FLAGS.ISKNOW) && [0, 1, 7, 8].includes(obj.which)) {
          bon = ` [${numStr(obj.arm)}]`;
        }
        s = `a ring of ${info.name}${bon}`;
      } else if (info.guess) {
        s = `a ${stone} ring called ${info.guess}`;
      } else {
        s = `a ${stone} ring`;
      }
      if (obj.id === state.curRingLeftId) s += ' (on left hand)';
      if (obj.id === state.curRingRightId) s += ' (on right hand)';
      break;
    }
    case '/': {
      const info = state.wsInfo[obj.which];
      const wtype = state.wsType[obj.which];
      const made = state.wsMade[obj.which];
      const chg = obj.flags & OBJ_FLAGS.ISKNOW ? ` [${obj.arm} charges]` : '';
      if (info.know) {
        s = `a ${wtype} of ${info.name}${chg}`;
      } else if (info.guess) {
        s = `a ${made} ${wtype} called ${info.guess}`;
      } else {
        s = `a ${made} ${wtype}`;
      }
      break;
    }
    case ',':
      s = 'The Amulet of Yendor';
      break;
    default:
      s = 'an unknown object';
  }
  if (obj.label) s += ` {${obj.label}}`;
  return s;
}

function chgStr(state: GameState, amt: number): void {
  state.heroStats.str = Math.max(3, Math.min(31, state.heroStats.str + amt));
  if (state.heroStats.str > state.maxStr) state.maxStr = state.heroStats.str;
}

function checkLevel(state: GameState): void {
  let i = 0;
  while (E_LEVELS[i] !== 0 && E_LEVELS[i] <= state.heroStats.exp) i++;
  const newLvl = i + 1;
  if (newLvl > state.heroStats.lvl) {
    const add = roll(newLvl - state.heroStats.lvl, 10);
    state.heroStats.maxhp += add;
    state.heroStats.hpt += add;
    state.heroStats.lvl = newLvl;
    addMsg(state, `Welcome to level ${newLvl}!`);
  }
}

function saveThrow(which: number, lvl: number, bonus = 0): boolean {
  const need = 14 + which - Math.floor(lvl / 2) - bonus;
  return roll(1, 20) >= need;
}

function heroSave(state: GameState, which: number): boolean {
  let mod = 0;
  if (which === 3) {
    const l = getCurRing(state, 0);
    const r = getCurRing(state, 1);
    if (l && l.which === RING_TYPES.R_PROTECT) mod += l.arm;
    if (r && r.which === RING_TYPES.R_PROTECT) mod += r.arm;
  }
  return saveThrow(which, state.heroStats.lvl, mod);
}

function swing(atLvl: number, opArm: number, wplus: number): boolean {
  const res = rnd(20);
  const need = 20 - atLvl - opArm;
  return res + wplus >= need;
}

function rollDamageStr(dmgStr: string, attLvl: number, attStr: number, opArm: number, hplus: number, dplus: number): { hit: boolean; dmg: number } {
  const parts = dmgStr.split('/');
  let total = 0;
  let didHit = false;
  for (const part of parts) {
    const [nStr, sStr] = part.split('x');
    const ndice = parseInt(nStr, 10) || 0;
    const nsides = parseInt(sStr, 10) || 0;
    if (swing(attLvl, opArm, hplus + (STR_PLUS[attStr] ?? 0))) {
      const proll = ndice > 0 && nsides > 0 ? roll(ndice, nsides) : 0;
      total += Math.max(0, dplus + proll + (ADD_DAM[attStr] ?? 0));
      didHit = true;
    }
  }
  return { hit: didHit, dmg: total };
}

function monsterName(state: GameState, mp: Monster): string {
  if (!seeMonst(state, mp) && !(state.heroFlags & CREATURE_FLAGS.SEEMONST)) return 'something';
  const def = MONSTERS[mp.type];
  return `the ${def ? def.name : 'monster'}`;
}

function recordScore(state: GameState, cause: string, won: boolean): void {
  try {
    const raw = localStorage.getItem(SCOREBOARD_KEY);
    const scores: ScoreEntry[] = raw ? JSON.parse(raw) : [];
    const entry: ScoreEntry = {
      id: nextId('scr'),
      name: state.playerName,
      gold: won ? state.purse + 1000 : state.purse,
      level: state.level,
      maxLevel: state.maxLevel,
      cause,
      won,
      date: new Date().toLocaleDateString(),
    };
    scores.push(entry);
    scores.sort((a, b) => b.gold - a.gold);
    localStorage.setItem(SCOREBOARD_KEY, JSON.stringify(scores.slice(0, 20)));
  } catch {
    // ignore storage errors
  }
}

export function loadScores(): ScoreEntry[] {
  try {
    const raw = localStorage.getItem(SCOREBOARD_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function death(state: GameState, causeCode: string): void {
  state.playing = false;
  state.won = false;
  state.heroStats.hpt = 0;
  const causeMap: Record<string, string> = {
    s: 'starvation',
    a: 'an arrow',
    d: 'a poison dart',
    b: 'a bolt of lightning',
    q: 'quit',
  };
  const mdef = MONSTERS[causeCode];
  const cause = mdef ? `a ${mdef.name}` : causeMap[causeCode] ?? 'misadventure';
  state.deathCause = cause;
  state.overlay = 'tombstone';
  addMsg(state, `You died — killed by ${cause} on level ${state.level} with ${state.purse} gold.`);
  recordScore(state, `Killed by ${cause}`, false);
  try {
    localStorage.removeItem(SAVEGAME_KEY);
  } catch {
    // ignore
  }
}

function totalWinner(state: GameState): void {
  state.playing = false;
  state.won = true;
  let worth = 0;
  for (const item of state.pack) {
    if (item.type === ',') worth += 1000;
    else if (item.type === '!') worth += state.potInfo[item.which].worth * item.count;
    else if (item.type === '?') worth += state.scrInfo[item.which].worth * item.count;
    else if (item.type === '=') worth += state.ringInfo[item.which].worth;
    else if (item.type === '/') worth += state.wsInfo[item.which].worth + item.arm * 20;
    else if (item.type === ')') worth += state.weapInfo[item.which].worth * item.count;
    else if (item.type === ']') worth += state.armInfo[item.which].worth;
  }
  state.purse += worth;
  state.deathCause = 'Total Winner!';
  state.overlay = 'tombstone';
  addMsg(state, `You made it out of the Dungeons of Doom with the Amulet of Yendor! Total gold: ${state.purse}`);
  recordScore(state, 'Escaped with the Amulet of Yendor', true);
  try {
    localStorage.removeItem(SAVEGAME_KEY);
  } catch {
    // ignore
  }
}

function removeMonster(state: GameState, mp: Monster, wasKill: boolean): void {
  state.places[mp.pos.y][mp.pos.x].monstId = null;
  state.monsters = state.monsters.filter((m) => m.id !== mp.id);
  if (wasKill && mp.pack.length > 0) {
    for (const obj of mp.pack) {
      dropItemOnFloor(state, obj, mp.pos);
    }
  }
}

function dropItemOnFloor(state: GameState, obj: Item, pos: Coord): boolean {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const ny = pos.y + dy;
      const nx = pos.x + dx;
      if (ny === state.hero.y && nx === state.hero.x && dy !== 0 && dx !== 0) continue;
      if (ny < 1 || ny >= NUMLINES - 1 || nx < 0 || nx >= NUMCOLS) continue;
      const ch = state.places[ny][nx].ch;
      if (ch === TILE.FLOOR || ch === TILE.PASSAGE) {
        obj.pos = { x: nx, y: ny };
        state.places[ny][nx].ch = obj.type;
        state.lvlObj.push(obj);
        return true;
      }
    }
  }
  return false;
}

function killedMonster(state: GameState, mp: Monster, pr = true): void {
  state.heroStats.exp += mp.stats.exp;
  if (mp.type === 'F') {
    state.heroFlags &= ~CREATURE_FLAGS.ISHELD;
    state.vfHit = 0;
  }
  if (mp.type === 'L' && state.level >= state.maxLevel) {
    const gold: Item = {
      id: nextId('gold'),
      type: '*',
      pos: { ...mp.pos },
      packch: '',
      damage: '0x0',
      hurldmg: '0x0',
      launch: -1,
      count: 1,
      which: 0,
      hplus: 0,
      dplus: 0,
      arm: rnd(50 + 10 * state.level) + 2 + (heroSave(state, 3) ? (rnd(50 + 10 * state.level) + 2) * 4 : 0),
      flags: OBJ_FLAGS.ISMANY,
      group: 1,
      label: null,
    };
    mp.pack.push(gold);
  }
  const mname = monsterName(state, mp);
  removeMonster(state, mp, true);
  if (pr) addMsg(state, `You defeated ${mname}.`);
  checkLevel(state);
}

function fightMonster(state: GameState, mp: Monster, weap: Item | null, thrown: boolean): boolean {
  state.quiet = 0;
  mp.flags |= CREATURE_FLAGS.ISRUN;
  mp.dest = { ...state.hero };

  if (mp.type === 'X' && mp.disguise !== 'X' && !(state.heroFlags & CREATURE_FLAGS.ISBLIND)) {
    mp.disguise = 'X';
    addMsg(state, "Wait! That's a xeroc!");
    if (!thrown) return false;
  }

  let hplus = weap ? weap.hplus : 0;
  let dplus = weap ? weap.dplus : 0;
  let dmgStr = weap ? weap.damage : state.heroStats.dmg;

  if (weap && weap.id === state.curWeaponId) {
    const l = getCurRing(state, 0);
    const r = getCurRing(state, 1);
    if (l && l.which === RING_TYPES.R_ADDDAM) dplus += l.arm;
    if (l && l.which === RING_TYPES.R_ADDHIT) hplus += l.arm;
    if (r && r.which === RING_TYPES.R_ADDDAM) dplus += r.arm;
    if (r && r.which === RING_TYPES.R_ADDHIT) hplus += r.arm;
  }
  if (thrown && weap) {
    const cw = getCurWeapon(state);
    if ((weap.flags & OBJ_FLAGS.ISMISL) && cw && cw.which === weap.launch) {
      dmgStr = weap.hurldmg;
      hplus += cw.hplus;
      dplus += cw.dplus;
    } else if (weap.launch < 0) {
      dmgStr = weap.hurldmg;
    }
  }
  if (!(mp.flags & CREATURE_FLAGS.ISRUN)) hplus += 4;

  const { hit, dmg } = rollDamageStr(dmgStr, state.heroStats.lvl, state.heroStats.str, mp.stats.arm, hplus, dplus);
  const mname = monsterName(state, mp);

  if (hit) {
    mp.stats.hpt -= dmg;
    if (thrown) addMsg(state, `The ${state.weapInfo[weap!.which]?.name ?? 'missile'} hits ${mname}.`);
    else addMsg(state, `You hit ${mname}.`);

    if (state.heroFlags & CREATURE_FLAGS.CANHUH) {
      mp.flags |= CREATURE_FLAGS.ISHUH;
      state.heroFlags &= ~CREATURE_FLAGS.CANHUH;
      addMsg(state, 'Your hands stop glowing red.');
    }
    if (mp.stats.hpt <= 0) {
      killedMonster(state, mp, true);
    } else if (mp.flags & CREATURE_FLAGS.ISHUH) {
      addMsg(state, `${mname} appears confused.`);
    }
    return true;
  } else {
    if (thrown) addMsg(state, `The ${state.weapInfo[weap!.which]?.name ?? 'missile'} misses ${mname}.`);
    else addMsg(state, `You miss ${mname}.`);
    return false;
  }
}

function rustArmor(state: GameState): void {
  const arm = getCurArmor(state);
  if (!arm || arm.which === 0 || arm.arm >= 9) return;
  if ((arm.flags & OBJ_FLAGS.ISPROT) || isWearingRing(state, RING_TYPES.R_SUSTARM)) {
    addMsg(state, 'The rust vanishes instantly.');
  } else {
    arm.arm += 1;
    addMsg(state, 'Your armor appears to be weaker now. Oh my!');
  }
}

function monsterAttack(state: GameState, mp: Monster): void {
  state.quiet = 0;
  if (mp.type === 'X' && mp.disguise !== 'X') {
    mp.disguise = 'X';
  }
  const mname = monsterName(state, mp);
  const ac = getEffectiveAC(state);
  const dmgStr = mp.type === 'F' ? `${state.vfHit}x1` : mp.stats.dmg;
  const { hit, dmg } = rollDamageStr(dmgStr, mp.stats.lvl, mp.stats.str, ac, 0, 0);

  if (hit) {
    if (mp.type !== 'I') {
      state.heroStats.hpt -= dmg;
      addMsg(state, `${mname} hits you.`);
    }
    if (state.heroStats.hpt <= 0) {
      death(state, mp.type);
      return;
    }
    if (!(mp.flags & CREATURE_FLAGS.ISCANC)) {
      switch (mp.type) {
        case 'A':
          rustArmor(state);
          break;
        case 'I':
          state.noCommand += rnd(2) + 2;
          addMsg(state, `You are frozen by ${mname}!`);
          break;
        case 'R':
          if (!heroSave(state, 0)) {
            if (!isWearingRing(state, RING_TYPES.R_SUSTSTR)) {
              chgStr(state, -1);
              addMsg(state, 'You feel a bite in your leg and now feel weaker.');
            } else {
              addMsg(state, 'A bite momentarily weakens you.');
            }
          }
          break;
        case 'W':
        case 'V':
          if (rnd(100) < (mp.type === 'W' ? 15 : 30)) {
            let fewer = 0;
            if (mp.type === 'W') {
              if (state.heroStats.exp === 0) {
                death(state, 'W');
                return;
              }
              state.heroStats.lvl = Math.max(1, state.heroStats.lvl - 1);
              state.heroStats.exp = state.heroStats.lvl === 1 ? 0 : E_LEVELS[state.heroStats.lvl - 1] + 1;
              fewer = roll(1, 10);
            } else {
              fewer = roll(1, 3);
            }
            state.heroStats.hpt = Math.max(1, state.heroStats.hpt - fewer);
            state.heroStats.maxhp -= fewer;
            if (state.heroStats.maxhp <= 0) {
              death(state, mp.type);
              return;
            }
            addMsg(state, 'You suddenly feel weaker.');
          }
          break;
        case 'F':
          state.heroFlags |= CREATURE_FLAGS.ISHELD;
          state.vfHit++;
          state.heroStats.hpt -= 1;
          if (state.heroStats.hpt <= 0) {
            death(state, 'F');
            return;
          }
          break;
        case 'L': {
          const last = state.purse;
          state.purse -= rnd(50 + 10 * state.level) + 2;
          if (!heroSave(state, 3)) state.purse -= (rnd(50 + 10 * state.level) + 2) * 4;
          if (state.purse < 0) state.purse = 0;
          removeMonster(state, mp, false);
          if (state.purse !== last) addMsg(state, 'Your purse feels lighter.');
          break;
        }
        case 'N': {
          const magicItems = state.pack.filter(
            (o) =>
              o.id !== state.curArmorId &&
              o.id !== state.curWeaponId &&
              o.id !== state.curRingLeftId &&
              o.id !== state.curRingRightId &&
              (o.type === '!' || o.type === '?' || o.type === '/' || o.type === '=' || o.hplus !== 0 || o.dplus !== 0)
          );
          if (magicItems.length > 0) {
            const steal = magicItems[rnd(magicItems.length)];
            removeMonster(state, mp, false);
            removeFromPack(state, steal, false);
            addMsg(state, `She stole ${invName(state, steal)}!`);
          }
          break;
        }
      }
    }
  } else if (mp.type !== 'I') {
    if (mp.type === 'F') {
      state.heroStats.hpt -= state.vfHit;
      if (state.heroStats.hpt <= 0) {
        death(state, 'F');
        return;
      }
    }
    addMsg(state, `${mname} misses you.`);
  }
}

function diagOk(sp: Coord, ep: Coord, state: GameState): boolean {
  if (ep.x < 0 || ep.x >= NUMCOLS || ep.y <= 0 || ep.y >= NUMLINES - 1) return false;
  if (ep.x === sp.x || ep.y === sp.y) return true;
  return stepOk(state.places[ep.y][sp.x].ch) && stepOk(state.places[sp.y][ep.x].ch);
}

function moveMonsters(state: GameState): void {
  const snapshot = [...state.monsters];
  for (const mp of snapshot) {
    if (!state.playing) return;
    if (!state.monsters.includes(mp)) continue;

    if (mp.flags & CREATURE_FLAGS.ISHELD) continue;
    if (mp.flags & CREATURE_FLAGS.ISSLOW) {
      mp.turn = !mp.turn;
      if (!mp.turn) continue;
    }

    const steps = mp.flags & CREATURE_FLAGS.ISHASTE ? 2 : 1;
    for (let s = 0; s < steps; s++) {
      if (!state.monsters.includes(mp) || !state.playing) break;

      // Medusa gaze check when close
      if (mp.type === 'M' && !(mp.flags & CREATURE_FLAGS.ISFOUND) && (mp.flags & CREATURE_FLAGS.ISRUN) && !(mp.flags & CREATURE_FLAGS.ISCANC) && canSee(state, mp.pos.y, mp.pos.x)) {
        mp.flags |= CREATURE_FLAGS.ISFOUND;
        if (!heroSave(state, 3)) {
          addFuse(state, 'unconfuse', spread(HUHDURATION));
          state.heroFlags |= CREATURE_FLAGS.ISHUH;
          addMsg(state, "The medusa's gaze has confused you.");
        }
      }

      if (!(mp.flags & CREATURE_FLAGS.ISRUN)) continue;

      // Adjacent to hero? Attack!
      const dx = state.hero.x - mp.pos.x;
      const dy = state.hero.y - mp.pos.y;
      if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && diagOk(mp.pos, state.hero, state)) {
        monsterAttack(state, mp);
        continue;
      }

      // Move towards hero or random if confused/bat
      let best: Coord | null = null;
      let bestDist = Infinity;
      const target = mp.dest ?? state.hero;

      if ((mp.flags & CREATURE_FLAGS.ISHUH) && rnd(5) !== 0) {
        const dirs = [
          { x: -1, y: 0 }, { x: 1, y: 0 }, { x: 0, y: -1 }, { x: 0, y: 1 },
          { x: -1, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 },
        ];
        const d = dirs[rnd(dirs.length)];
        const np = { x: mp.pos.x + d.x, y: mp.pos.y + d.y };
        if (diagOk(mp.pos, np, state) && stepOk(winAt(state, np.y, np.x)) && !getMonsterAt(state, np.y, np.x) && !(np.x === state.hero.x && np.y === state.hero.y)) {
          best = np;
        }
      } else {
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            if (ox === 0 && oy === 0) continue;
            const np = { x: mp.pos.x + ox, y: mp.pos.y + oy };
            if (!diagOk(mp.pos, np, state)) continue;
            const ch = state.places[np.y][np.x].ch;
            if (!stepOk(ch)) continue;
            if (getMonsterAt(state, np.y, np.x)) continue;
            if (np.x === state.hero.x && np.y === state.hero.y) continue;
            // Monsters avoid scare monster scrolls
            if (ch === TILE.SCROLL) {
              const obj = state.lvlObj.find((o) => o.pos.x === np.x && o.pos.y === np.y);
              if (obj && obj.which === SCROLL_TYPES.S_SCARE) continue;
            }
            const d = dist(np.y, np.x, target.y, target.x);
            if (d < bestDist) {
              bestDist = d;
              best = np;
            }
          }
        }
      }

      if (best) {
        state.places[mp.pos.y][mp.pos.x].monstId = null;
        mp.pos = best;
        mp.roomId = roomIn(state, best)?.id ?? null;
        state.places[best.y][best.x].monstId = mp.id;
      }
    }
  }
}

export function addFuse(state: GameState, id: string, remaining: number): void {
  const existing = state.fuses.find((f) => f.id === id);
  if (existing) existing.remaining += remaining;
  else state.fuses.push({ id, remaining });
}

function ringEat(state: GameState, hand: 0 | 1): number {
  const ring = getCurRing(state, hand);
  if (!ring) return 0;
  const uses = [1, 1, 1, -3, -5, 0, 0, -3, -3, 2, -2, 0, 1, 1];
  let eat = uses[ring.which] ?? 0;
  if (eat < 0) eat = rnd(-eat) === 0 ? 1 : 0;
  if (ring.which === RING_TYPES.R_DIGEST) eat = -eat;
  return eat;
}

function advanceTurn(state: GameState): void {
  if (!state.playing) return;
  state.turns++;

  // Wandering monster check
  if (state.wanderTimer > 0) {
    state.wanderTimer--;
  } else {
    state.between++;
    if (state.between >= 4) {
      state.between = 0;
      if (roll(1, 6) === 4) {
        const pos = findFloor(state, null, 40, true);
        if (pos && roomIn(state, pos)?.id !== state.proomId) {
          const wm = newMonster(state, randMonster(state.level, true), pos);
          wm.flags |= CREATURE_FLAGS.ISRUN;
          wm.dest = { ...state.hero };
        }
        state.wanderTimer = spread(WANDERTIME);
      }
    }
  }

  // Doctor (HP regen)
  state.quiet++;
  const lv = state.heroStats.lvl;
  const oldHp = state.heroStats.hpt;
  if (lv < 8) {
    if (state.quiet + (lv << 1) > 20) state.heroStats.hpt++;
  } else if (state.quiet >= 3) {
    state.heroStats.hpt += rnd(lv - 7) + 1;
  }
  if (getCurRing(state, 0)?.which === RING_TYPES.R_REGEN) state.heroStats.hpt++;
  if (getCurRing(state, 1)?.which === RING_TYPES.R_REGEN) state.heroStats.hpt++;
  if (oldHp !== state.heroStats.hpt) {
    if (state.heroStats.hpt > state.heroStats.maxhp) state.heroStats.hpt = state.heroStats.maxhp;
    state.quiet = 0;
  }

  // Stomach (Hunger)
  if (state.foodLeft <= 0) {
    state.foodLeft--;
    if (state.foodLeft < -STARVETIME) {
      death(state, 's');
      return;
    }
    if (!state.noCommand && rnd(5) === 0) {
      state.noCommand += rnd(8) + 4;
      state.hungryState = 3;
      addMsg(state, 'You feel too weak from lack of food. You faint!');
    }
  } else {
    const oldFood = state.foodLeft;
    state.foodLeft -= ringEat(state, 0) + ringEat(state, 1) + 1 - (state.amulet ? 1 : 0);
    if (state.foodLeft < MORETIME && oldFood >= MORETIME) {
      state.hungryState = 2;
      addMsg(state, 'You are starting to feel weak.');
    } else if (state.foodLeft < 2 * MORETIME && oldFood >= 2 * MORETIME) {
      state.hungryState = 1;
      addMsg(state, 'You are starting to get hungry.');
    }
  }

  // Random teleport ring
  if (isWearingRing(state, RING_TYPES.R_TELEPORT) && rnd(50) === 0) {
    teleportHero(state);
  }

  // Ring of searching
  if (isWearingRing(state, RING_TYPES.R_SEARCH)) {
    searchArea(state, true);
  }

  // Fuses
  const expired: string[] = [];
  for (const f of state.fuses) {
    f.remaining--;
    if (f.remaining <= 0) expired.push(f.id);
  }
  state.fuses = state.fuses.filter((f) => f.remaining > 0);
  for (const id of expired) {
    switch (id) {
      case 'unconfuse':
        state.heroFlags &= ~CREATURE_FLAGS.ISHUH;
        addMsg(state, 'You feel less confused now.');
        break;
      case 'unsee':
        state.heroFlags &= ~CREATURE_FLAGS.CANSEE;
        break;
      case 'sight':
        state.heroFlags &= ~CREATURE_FLAGS.ISBLIND;
        enterRoom(state, state.hero);
        addMsg(state, 'The veil of darkness lifts.');
        break;
      case 'nohaste':
        state.heroFlags &= ~CREATURE_FLAGS.ISHASTE;
        addMsg(state, 'You feel yourself slowing down.');
        break;
      case 'come_down':
        state.heroFlags &= ~CREATURE_FLAGS.ISHALU;
        addMsg(state, 'Everything looks SO boring now.');
        break;
      case 'land':
        state.heroFlags &= ~CREATURE_FLAGS.ISLEVIT;
        addMsg(state, 'You float gently to the ground.');
        break;
      case 'turn_see':
        state.heroFlags &= ~CREATURE_FLAGS.SEEMONST;
        break;
    }
  }

  moveMonsters(state);
  saveGameToStorage(state);
}

export function teleportHero(state: GameState): void {
  const pos = findFloor(state, null, 80, true);
  if (!pos) return;
  state.hero = pos;
  enterRoom(state, pos);
}

function beTrapped(state: GameState, tc: Coord): number {
  if (state.heroFlags & CREATURE_FLAGS.ISLEVIT) return TRAP_TYPES.T_RUST;
  const place = state.places[tc.y][tc.x];
  place.ch = TILE.TRAP;
  place.flags |= PLACE_FLAGS.F_SEEN | PLACE_FLAGS.F_REAL;
  place.revealed = true;
  const tr = place.flags & PLACE_FLAGS.F_TMASK;

  switch (tr) {
    case TRAP_TYPES.T_DOOR:
      state.level++;
      generateLevel(state);
      addMsg(state, 'You fell into a trapdoor!');
      break;
    case TRAP_TYPES.T_BEAR:
      state.noMove += spread(3);
      addMsg(state, 'You are caught in a bear trap.');
      break;
    case TRAP_TYPES.T_SLEEP:
      state.noCommand += spread(5);
      addMsg(state, 'A strange white mist envelops you and you fall asleep.');
      break;
    case TRAP_TYPES.T_ARROW:
      if (swing(state.heroStats.lvl - 1, getEffectiveAC(state), 1)) {
        state.heroStats.hpt -= roll(1, 6);
        if (state.heroStats.hpt <= 0) death(state, 'a');
        else addMsg(state, 'Oh no! An arrow shot you.');
      } else {
        addMsg(state, 'An arrow shoots past you.');
      }
      break;
    case TRAP_TYPES.T_TELEP:
      teleportHero(state);
      addMsg(state, 'You stepped on a teleport trap!');
      break;
    case TRAP_TYPES.T_DART:
      if (!swing(state.heroStats.lvl + 1, getEffectiveAC(state), 1)) {
        addMsg(state, 'A small dart whizzes by your ear and vanishes.');
      } else {
        state.heroStats.hpt -= roll(1, 4);
        if (state.heroStats.hpt <= 0) death(state, 'd');
        else {
          if (!isWearingRing(state, RING_TYPES.R_SUSTSTR) && !heroSave(state, 0)) chgStr(state, -1);
          addMsg(state, 'A small dart just hit you in the shoulder.');
        }
      }
      break;
    case TRAP_TYPES.T_RUST:
      addMsg(state, 'A gush of water hits you on the head.');
      rustArmor(state);
      break;
    case TRAP_TYPES.T_MYST:
      addMsg(state, 'Multi-colored lines swirl around you, then fade.');
      break;
  }
  return tr;
}

function pickUpAtHero(state: GameState): void {
  const { x, y } = state.hero;
  const obj = state.lvlObj.find((o) => o.pos.x === x && o.pos.y === y);
  if (!obj) return;

  if (obj.type === TILE.GOLD) {
    state.purse += obj.arm;
    state.lvlObj = state.lvlObj.filter((o) => o.id !== obj.id);
    const rp = roomIn(state, state.hero);
    state.places[y][x].ch = rp ? (rp.flags & ROOM_FLAGS.ISMAZE ? TILE.PASSAGE : TILE.FLOOR) : TILE.PASSAGE;
    addMsg(state, `You found ${obj.arm} gold pieces.`);
    return;
  }

  if (addToPack(state, obj, false)) {
    state.lvlObj = state.lvlObj.filter((o) => o.id !== obj.id);
    const rp = roomIn(state, state.hero);
    state.places[y][x].ch = rp ? (rp.flags & ROOM_FLAGS.ISMAZE ? TILE.PASSAGE : TILE.FLOOR) : TILE.PASSAGE;
  }
}

export function searchArea(state: GameState, silent = false): void {
  let found = false;
  for (let y = state.hero.y - 1; y <= state.hero.y + 1; y++) {
    for (let x = state.hero.x - 1; x <= state.hero.x + 1; x++) {
      if (y < 1 || y >= NUMLINES - 1 || x < 0 || x >= NUMCOLS) continue;
      const p = state.places[y][x];
      if (!(p.flags & PLACE_FLAGS.F_REAL)) {
        if (rnd(5) === 0) {
          if (p.ch === TILE.WALL_H || p.ch === TILE.WALL_V) {
            p.ch = TILE.DOOR;
            p.flags |= PLACE_FLAGS.F_REAL;
            p.revealed = true;
            addMsg(state, 'A secret door!');
            found = true;
          } else if (p.ch === TILE.FLOOR) {
            p.ch = TILE.TRAP;
            p.flags |= PLACE_FLAGS.F_REAL | PLACE_FLAGS.F_SEEN;
            p.revealed = true;
            addMsg(state, `You found ${TR_NAMES[p.flags & PLACE_FLAGS.F_TMASK]}.`);
            found = true;
          } else if (p.flags & PLACE_FLAGS.F_PASS) {
            p.ch = TILE.PASSAGE;
            p.flags |= PLACE_FLAGS.F_REAL;
            p.revealed = true;
            found = true;
          }
        }
      }
    }
  }
  if (!found && !silent) {
    addMsg(state, 'You search around you.');
  }
}

export function stepHero(state: GameState, dx: number, dy: number, autoPickup = true): boolean {
  if (!state.playing) return false;
  state.detectOverlay = null;

  if (state.noCommand > 0) {
    state.noCommand--;
    addMsg(state, 'You cannot move yet.');
    advanceTurn(state);
    return false;
  }
  if (state.noMove > 0) {
    state.noMove--;
    addMsg(state, 'You are still stuck in the bear trap.');
    advanceTurn(state);
    return false;
  }

  let nx = state.hero.x + dx;
  let ny = state.hero.y + dy;

  if ((state.heroFlags & CREATURE_FLAGS.ISHUH) && rnd(5) !== 0) {
    nx = state.hero.x + rnd(3) - 1;
    ny = state.hero.y + rnd(3) - 1;
    if (nx === state.hero.x && ny === state.hero.y) {
      advanceTurn(state);
      return false;
    }
  }

  if (nx < 0 || nx >= NUMCOLS || ny < 1 || ny >= NUMLINES - 1) return false;
  if (!diagOk(state.hero, { x: nx, y: ny }, state)) return false;

  const mon = getMonsterAt(state, ny, nx);
  if (mon) {
    fightMonster(state, mon, getCurWeapon(state), false);
    if (!(state.heroFlags & CREATURE_FLAGS.ISHASTE) || state.turns % 2 === 1) {
      advanceTurn(state);
    } else {
      state.turns++;
    }
    return false;
  }

  if (state.heroFlags & CREATURE_FLAGS.ISHELD) {
    addMsg(state, 'You are being held!');
    advanceTurn(state);
    return false;
  }

  const place = state.places[ny][nx];
  if (!stepOk(place.ch)) return false;

  const wasPass = (state.places[state.hero.y][state.hero.x].flags & PLACE_FLAGS.F_PASS) !== 0;
  state.hero = { x: nx, y: ny };

  if (place.ch === TILE.DOOR && wasPass) {
    enterRoom(state, state.hero);
  } else if (place.ch === TILE.FLOOR && !(place.flags & PLACE_FLAGS.F_REAL)) {
    beTrapped(state, state.hero);
  } else if (place.ch === TILE.TRAP) {
    beTrapped(state, state.hero);
  } else if (place.ch === TILE.PASSAGE) {
    state.proomId = roomIn(state, state.hero)?.id ?? null;
  }

  revealAroundHero(state);

  if (autoPickup && state.places[state.hero.y][state.hero.x].ch !== TILE.STAIRS && state.places[state.hero.y][state.hero.x].ch !== TILE.TRAP) {
    pickUpAtHero(state);
  }

  if (!(state.heroFlags & CREATURE_FLAGS.ISHASTE) || state.turns % 2 === 1) {
    advanceTurn(state);
  } else {
    state.turns++;
  }
  return true;
}

export function runHero(state: GameState, dx: number, dy: number): void {
  for (let steps = 0; steps < 40; steps++) {
    if (!state.playing) break;
    const nx = state.hero.x + dx;
    const ny = state.hero.y + dy;
    if (nx < 0 || nx >= NUMCOLS || ny < 1 || ny >= NUMLINES - 1) break;
    if (getMonsterAt(state, ny, nx)) break;
    const nextCh = state.places[ny][nx].ch;
    if (!stepOk(nextCh)) break;
    const moved = stepHero(state, dx, dy, true);
    if (!moved) break;
    const curCh = state.places[state.hero.y][state.hero.x].ch;
    if (curCh === TILE.DOOR || curCh === TILE.STAIRS || curCh === TILE.TRAP) break;
    if (state.lvlObj.some((o) => o.pos.x === state.hero.x && o.pos.y === state.hero.y)) break;
    // Stop if monster becomes adjacent
    const adjMon = state.monsters.some(
      (m) => Math.abs(m.pos.x - state.hero.x) <= 1 && Math.abs(m.pos.y - state.hero.y) <= 1 && seeMonst(state, m)
    );
    if (adjMon) break;
  }
}

export function restTurn(state: GameState): void {
  if (!state.playing) return;
  state.detectOverlay = null;
  advanceTurn(state);
}

export function descendStairs(state: GameState): void {
  if (state.places[state.hero.y][state.hero.x].ch !== TILE.STAIRS) {
    addMsg(state, 'I see no way down.');
    return;
  }
  state.level++;
  generateLevel(state);
  addMsg(state, `You descend to dungeon level ${state.level}.`);
  saveGameToStorage(state);
}

export function ascendStairs(state: GameState): void {
  if (state.places[state.hero.y][state.hero.x].ch !== TILE.STAIRS) {
    addMsg(state, 'I see no way up.');
    return;
  }
  if (!state.amulet) {
    addMsg(state, 'Your way is magically blocked.');
    return;
  }
  state.level--;
  if (state.level <= 0) {
    totalWinner(state);
    return;
  }
  generateLevel(state);
  addMsg(state, `You ascend to dungeon level ${state.level}.`);
  saveGameToStorage(state);
}

export function quaffPotion(state: GameState, item: Item): void {
  if (item.type !== '!') {
    addMsg(state, "Yuk! Why would you want to drink that?");
    return;
  }
  removeFromPack(state, item, false);
  const info = state.potInfo[item.which];

  switch (item.which) {
    case POTION_TYPES.P_CONFUSE:
      state.heroFlags |= CREATURE_FLAGS.ISHUH;
      addFuse(state, 'unconfuse', spread(HUHDURATION));
      info.know = true;
      addMsg(state, 'Wait, what is going on here. Huh? What? Who?');
      break;
    case POTION_TYPES.P_LSD:
      state.heroFlags |= CREATURE_FLAGS.ISHALU;
      addFuse(state, 'come_down', spread(SEEDURATION));
      info.know = true;
      addMsg(state, 'Oh, wow! Everything seems so cosmic!');
      break;
    case POTION_TYPES.P_POISON:
      info.know = true;
      if (isWearingRing(state, RING_TYPES.R_SUSTSTR)) {
        addMsg(state, 'You feel momentarily sick.');
      } else {
        chgStr(state, -(rnd(3) + 1));
        state.heroFlags &= ~CREATURE_FLAGS.ISHALU;
        addMsg(state, 'You feel very sick now.');
      }
      break;
    case POTION_TYPES.P_STRENGTH:
      info.know = true;
      chgStr(state, 1);
      addMsg(state, 'You feel stronger, now. What bulging muscles!');
      break;
    case POTION_TYPES.P_SEEINVIS:
      state.heroFlags |= CREATURE_FLAGS.CANSEE;
      state.heroFlags &= ~CREATURE_FLAGS.ISBLIND;
      addFuse(state, 'unsee', spread(SEEDURATION));
      addMsg(state, 'This potion tastes like slime-mold juice.');
      break;
    case POTION_TYPES.P_HEALING:
      info.know = true;
      state.heroStats.hpt += roll(state.heroStats.lvl, 4);
      if (state.heroStats.hpt > state.heroStats.maxhp) {
        state.heroStats.hpt = ++state.heroStats.maxhp;
      }
      state.heroFlags &= ~CREATURE_FLAGS.ISBLIND;
      addMsg(state, 'You begin to feel better.');
      break;
    case POTION_TYPES.P_MFIND:
      state.heroFlags |= CREATURE_FLAGS.SEEMONST;
      addFuse(state, 'turn_see', HUHDURATION);
      if (state.monsters.length > 0) {
        info.know = true;
        addMsg(state, 'You sense the presence of monsters!');
      } else {
        addMsg(state, 'You have a strange feeling for a moment, then it passes.');
      }
      break;
    case POTION_TYPES.P_TFIND: {
      const marks: { y: number; x: number; ch: string }[] = [];
      for (const o of state.lvlObj) {
        if (o.type === '!' || o.type === '?' || o.type === '/' || o.type === '=' || o.type === ',') {
          marks.push({ y: o.pos.y, x: o.pos.x, ch: '$' });
        }
      }
      if (marks.length > 0) {
        info.know = true;
        state.detectOverlay = marks;
        addMsg(state, 'You sense the presence of magic on this level.');
      } else {
        addMsg(state, 'You have a strange feeling for a moment, then it passes.');
      }
      break;
    }
    case POTION_TYPES.P_RAISE:
      info.know = true;
      state.heroStats.exp = E_LEVELS[state.heroStats.lvl - 1] + 1;
      addMsg(state, 'You suddenly feel much more skillful.');
      checkLevel(state);
      break;
    case POTION_TYPES.P_XHEAL:
      info.know = true;
      state.heroStats.hpt += roll(state.heroStats.lvl, 8);
      if (state.heroStats.hpt > state.heroStats.maxhp) {
        if (state.heroStats.hpt > state.heroStats.maxhp + state.heroStats.lvl + 1) state.heroStats.maxhp++;
        state.heroStats.hpt = ++state.heroStats.maxhp;
      }
      state.heroFlags &= ~CREATURE_FLAGS.ISBLIND;
      state.heroFlags &= ~CREATURE_FLAGS.ISHALU;
      addMsg(state, 'You begin to feel much better.');
      break;
    case POTION_TYPES.P_HASTE:
      info.know = true;
      state.heroFlags |= CREATURE_FLAGS.ISHASTE;
      addFuse(state, 'nohaste', rnd(4) + 4);
      addMsg(state, 'You feel yourself moving much faster.');
      break;
    case POTION_TYPES.P_RESTORE:
      if (state.heroStats.str < state.maxStr) state.heroStats.str = state.maxStr;
      info.know = true;
      addMsg(state, 'Hey, this tastes great. It makes you feel warm all over.');
      break;
    case POTION_TYPES.P_BLIND:
      info.know = true;
      state.heroFlags |= CREATURE_FLAGS.ISBLIND;
      addFuse(state, 'sight', spread(SEEDURATION));
      addMsg(state, 'A cloak of darkness falls around you.');
      break;
    case POTION_TYPES.P_LEVIT:
      info.know = true;
      state.heroFlags |= CREATURE_FLAGS.ISLEVIT;
      addFuse(state, 'land', spread(HEALTIME));
      addMsg(state, 'You start to float in the air.');
      break;
  }
  advanceTurn(state);
}

export function readScroll(state: GameState, item: Item): void {
  if (item.type !== '?') {
    addMsg(state, 'There is nothing on it to read.');
    return;
  }
  removeFromPack(state, item, false);
  const info = state.scrInfo[item.which];

  switch (item.which) {
    case SCROLL_TYPES.S_CONFUSE:
      state.heroFlags |= CREATURE_FLAGS.CANHUH;
      info.know = true;
      addMsg(state, 'Your hands begin to glow red.');
      break;
    case SCROLL_TYPES.S_MAP:
      info.know = true;
      for (let y = 1; y < NUMLINES - 1; y++) {
        for (let x = 0; x < NUMCOLS; x++) {
          const p = state.places[y][x];
          if (p.ch !== TILE.EMPTY) {
            if ((p.ch === TILE.WALL_H || p.ch === TILE.WALL_V) && !(p.flags & PLACE_FLAGS.F_REAL)) {
              p.ch = TILE.DOOR;
              p.flags |= PLACE_FLAGS.F_REAL;
            } else if (p.ch === TILE.FLOOR && !(p.flags & PLACE_FLAGS.F_REAL)) {
              p.ch = TILE.TRAP;
              p.flags |= PLACE_FLAGS.F_REAL;
            } else if (p.flags & PLACE_FLAGS.F_PASS) {
              p.ch = TILE.PASSAGE;
              p.flags |= PLACE_FLAGS.F_REAL;
            }
            p.revealed = true;
            p.flags |= PLACE_FLAGS.F_SEEN;
          }
        }
      }
      addMsg(state, 'Oh, now this scroll has a map on it.');
      break;
    case SCROLL_TYPES.S_HOLD: {
      let count = 0;
      for (const m of state.monsters) {
        if (Math.abs(m.pos.x - state.hero.x) <= 2 && Math.abs(m.pos.y - state.hero.y) <= 2) {
          m.flags &= ~CREATURE_FLAGS.ISRUN;
          m.flags |= CREATURE_FLAGS.ISHELD;
          count++;
        }
      }
      if (count > 0) {
        info.know = true;
        addMsg(state, count === 1 ? 'The monster freezes.' : 'The monsters around you freeze.');
      } else {
        addMsg(state, 'You feel a strange sense of loss.');
      }
      break;
    }
    case SCROLL_TYPES.S_SLEEP:
      info.know = true;
      state.noCommand += rnd(5) + 4;
      addMsg(state, 'You fall asleep.');
      break;
    case SCROLL_TYPES.S_ARMOR: {
      const arm = getCurArmor(state);
      if (arm) {
        arm.arm--;
        arm.flags &= ~OBJ_FLAGS.ISCURSED;
        info.know = true;
        addMsg(state, 'Your armor glows silver for a moment.');
      } else {
        addMsg(state, 'You feel a strange sense of loss.');
      }
      break;
    }
    case SCROLL_TYPES.S_ID_POTION:
    case SCROLL_TYPES.S_ID_SCROLL:
    case SCROLL_TYPES.S_ID_WEAPON:
    case SCROLL_TYPES.S_ID_ARMOR:
    case SCROLL_TYPES.S_ID_R_OR_S: {
      info.know = true;
      const filterMap: Record<number, ItemType | 'R_OR_S'> = {
        [SCROLL_TYPES.S_ID_POTION]: '!',
        [SCROLL_TYPES.S_ID_SCROLL]: '?',
        [SCROLL_TYPES.S_ID_WEAPON]: ')',
        [SCROLL_TYPES.S_ID_ARMOR]: ']',
        [SCROLL_TYPES.S_ID_R_OR_S]: 'R_OR_S',
      };
      state.pendingPrompt = { kind: 'item', action: 'identify', filter: filterMap[item.which] };
      addMsg(state, `This scroll is an ${info.name} scroll. Select an item to identify.`);
      return;
    }
    case SCROLL_TYPES.S_SCARE:
      addMsg(state, 'You hear maniacal laughter in the distance.');
      break;
    case SCROLL_TYPES.S_FDET: {
      const marks: { y: number; x: number; ch: string }[] = [];
      for (const o of state.lvlObj) {
        if (o.type === ':') marks.push({ y: o.pos.y, x: o.pos.x, ch: ':' });
      }
      if (marks.length > 0) {
        info.know = true;
        state.detectOverlay = marks;
        addMsg(state, 'Your nose tingles and you smell food.');
      } else {
        addMsg(state, 'Your nose tingles.');
      }
      break;
    }
    case SCROLL_TYPES.S_TELEP:
      info.know = true;
      teleportHero(state);
      addMsg(state, 'You vanish and reappear elsewhere!');
      break;
    case SCROLL_TYPES.S_ENCH: {
      const w = getCurWeapon(state);
      if (w) {
        w.flags &= ~OBJ_FLAGS.ISCURSED;
        if (rnd(2) === 0) w.hplus++;
        else w.dplus++;
        info.know = true;
        addMsg(state, `Your ${state.weapInfo[w.which].name} glows blue for a moment.`);
      } else {
        addMsg(state, 'You feel a strange sense of loss.');
      }
      break;
    }
    case SCROLL_TYPES.S_CREATE: {
      const pos = findFloor(state, null, 25, true);
      if (pos) {
        newMonster(state, randMonster(state.level, false), pos);
        addMsg(state, 'A monster appears nearby!');
      } else {
        addMsg(state, 'You hear a faint cry of anguish in the distance.');
      }
      break;
    }
    case SCROLL_TYPES.S_REMOVE:
      for (const id of [state.curArmorId, state.curWeaponId, state.curRingLeftId, state.curRingRightId]) {
        const it = state.pack.find((p) => p.id === id);
        if (it) it.flags &= ~OBJ_FLAGS.ISCURSED;
      }
      info.know = true;
      addMsg(state, 'You feel as if somebody is watching over you.');
      break;
    case SCROLL_TYPES.S_AGGR:
      for (const m of state.monsters) {
        m.flags |= CREATURE_FLAGS.ISRUN;
        m.dest = { ...state.hero };
      }
      addMsg(state, 'You hear a high pitched humming noise.');
      break;
    case SCROLL_TYPES.S_PROTECT: {
      const arm = getCurArmor(state);
      if (arm) {
        arm.flags |= OBJ_FLAGS.ISPROT;
        info.know = true;
        addMsg(state, 'Your armor is covered by a shimmering gold shield.');
      } else {
        addMsg(state, 'You feel a strange sense of loss.');
      }
      break;
    }
  }
  advanceTurn(state);
}

export function identifyItem(state: GameState, item: Item): void {
  item.flags |= OBJ_FLAGS.ISKNOW;
  if (item.type === '!') state.potInfo[item.which].know = true;
  if (item.type === '?') state.scrInfo[item.which].know = true;
  if (item.type === '=') state.ringInfo[item.which].know = true;
  if (item.type === '/') state.wsInfo[item.which].know = true;
  addMsg(state, `${item.packch}) ${invName(state, item)}.`);
  state.pendingPrompt = null;
  advanceTurn(state);
}

export function eatFood(state: GameState, item: Item): void {
  if (item.type !== ':') {
    addMsg(state, 'Ugh, you would get indigestion if you ate that!');
    return;
  }
  removeFromPack(state, item, false);
  state.foodLeft = Math.min(2000, state.foodLeft + HUNGERTIME - 200 + rnd(400));
  state.hungryState = 0;
  if (item.which === 1) {
    addMsg(state, 'My, that was a yummy slime-mold.');
  } else {
    addMsg(state, rnd(10) > 7 ? 'Yuk, this food tastes awful.' : 'Yum, that tasted good.');
  }
  advanceTurn(state);
}

export function wieldWeapon(state: GameState, item: Item): void {
  const cur = getCurWeapon(state);
  if (cur && (cur.flags & OBJ_FLAGS.ISCURSED)) {
    addMsg(state, "You can't. It appears to be cursed.");
    return;
  }
  if (item.type === ']') {
    addMsg(state, "You can't wield armor.");
    return;
  }
  state.curWeaponId = item.id;
  addMsg(state, `You are now wielding ${invName(state, item)} (${item.packch}).`);
}

export function wearArmor(state: GameState, item: Item): void {
  if (state.curArmorId) {
    addMsg(state, "You are already wearing some. You'll have to take it off first.");
    return;
  }
  if (item.type !== ']') {
    addMsg(state, "You can't wear that.");
    return;
  }
  item.flags |= OBJ_FLAGS.ISKNOW;
  state.curArmorId = item.id;
  addMsg(state, `You are now wearing ${invName(state, item)}.`);
  advanceTurn(state);
}

export function takeOffArmor(state: GameState): void {
  const arm = getCurArmor(state);
  if (!arm) {
    addMsg(state, "You aren't wearing any armor.");
    return;
  }
  if (arm.flags & OBJ_FLAGS.ISCURSED) {
    addMsg(state, "You can't. It appears to be cursed.");
    return;
  }
  state.curArmorId = null;
  addMsg(state, `You used to be wearing ${arm.packch}) ${invName(state, arm)}.`);
  advanceTurn(state);
}

export function putOnRing(state: GameState, item: Item, hand: 0 | 1): void {
  if (item.type !== '=') {
    addMsg(state, 'It would be difficult to wrap that around a finger.');
    return;
  }
  if (hand === 0) state.curRingLeftId = item.id;
  else state.curRingRightId = item.id;

  if (item.which === RING_TYPES.R_ADDSTR) chgStr(state, item.arm);
  if (item.which === RING_TYPES.R_SEEINVIS) state.heroFlags |= CREATURE_FLAGS.CANSEE;
  if (item.which === RING_TYPES.R_AGGR) {
    for (const m of state.monsters) {
      m.flags |= CREATURE_FLAGS.ISRUN;
      m.dest = { ...state.hero };
    }
  }
  addMsg(state, `You are now wearing ${invName(state, item)} (${item.packch}).`);
  advanceTurn(state);
}

export function removeRing(state: GameState, hand: 0 | 1): void {
  const ring = getCurRing(state, hand);
  if (!ring) {
    addMsg(state, 'Not wearing such a ring.');
    return;
  }
  if (ring.flags & OBJ_FLAGS.ISCURSED) {
    addMsg(state, "You can't. It appears to be cursed.");
    return;
  }
  if (ring.which === RING_TYPES.R_ADDSTR) chgStr(state, -ring.arm);
  if (hand === 0) state.curRingLeftId = null;
  else state.curRingRightId = null;
  addMsg(state, `Was wearing ${invName(state, ring)} (${ring.packch}).`);
  advanceTurn(state);
}

export function zapWand(state: GameState, item: Item, dir: Coord): void {
  if (item.type !== '/') {
    addMsg(state, "You can't zap with that!");
    return;
  }
  if (item.arm <= 0) {
    addMsg(state, 'Nothing happens.');
    return;
  }
  item.arm--;
  const info = state.wsInfo[item.which];

  switch (item.which) {
    case STICK_TYPES.WS_LIGHT: {
      info.know = true;
      const rp = state.proomId !== null ? state.rooms[state.proomId] : null;
      if (!rp || (rp.flags & ROOM_FLAGS.ISGONE)) {
        addMsg(state, 'The corridor glows and then fades.');
      } else {
        rp.flags &= ~ROOM_FLAGS.ISDARK;
        enterRoom(state, state.hero);
        addMsg(state, 'The room is lit by a shimmering blue light.');
      }
      break;
    }
    case STICK_TYPES.WS_DRAIN: {
      if (state.heroStats.hpt < 2) {
        addMsg(state, 'You are too weak to use it.');
        return;
      }
      const targets = state.monsters.filter((m) => m.roomId === state.proomId || dist(m.pos.y, m.pos.x, state.hero.y, state.hero.x) <= 4);
      if (targets.length === 0) {
        addMsg(state, 'You have a tingling feeling.');
      } else {
        state.heroStats.hpt = Math.floor(state.heroStats.hpt / 2);
        const dmg = Math.max(1, Math.floor(state.heroStats.hpt / targets.length));
        for (const m of targets) {
          m.stats.hpt -= dmg;
          if (m.stats.hpt <= 0) killedMonster(state, m, seeMonst(state, m));
          else m.flags |= CREATURE_FLAGS.ISRUN;
        }
        addMsg(state, 'You drain life into the monsters nearby!');
      }
      break;
    }
    case STICK_TYPES.WS_ELECT:
    case STICK_TYPES.WS_FIRE:
    case STICK_TYPES.WS_COLD: {
      info.know = true;
      const bname = item.which === STICK_TYPES.WS_ELECT ? 'bolt' : item.which === STICK_TYPES.WS_FIRE ? 'flame' : 'ice';
      let pos = { ...state.hero };
      let d = { ...dir };
      let hitHero = false;
      for (let i = 0; i < BOLT_LENGTH; i++) {
        pos = { x: pos.x + d.x, y: pos.y + d.y };
        if (pos.y < 1 || pos.y >= NUMLINES - 1 || pos.x < 0 || pos.x >= NUMCOLS) break;
        const ch = state.places[pos.y][pos.x].ch;
        if (!stepOk(ch) || ch === TILE.DOOR) {
          d = { x: -d.x, y: -d.y };
          hitHero = !hitHero;
          addMsg(state, `The ${bname} bounces!`);
          continue;
        }
        const m = getMonsterAt(state, pos.y, pos.x);
        if (!hitHero && m) {
          if (!saveThrow(3, m.stats.lvl)) {
            if (m.type === 'D' && bname === 'flame') {
              addMsg(state, 'The flame bounces off the dragon.');
            } else {
              const dmg = roll(6, 6);
              m.stats.hpt -= dmg;
              addMsg(state, `The ${bname} hits ${monsterName(state, m)}!`);
              if (m.stats.hpt <= 0) killedMonster(state, m, true);
              else m.flags |= CREATURE_FLAGS.ISRUN;
            }
            break;
          } else {
            addMsg(state, `The ${bname} whizzes past ${monsterName(state, m)}.`);
          }
        } else if (hitHero && pos.x === state.hero.x && pos.y === state.hero.y) {
          if (!heroSave(state, 3)) {
            state.heroStats.hpt -= roll(6, 6);
            addMsg(state, `You are hit by the ${bname}!`);
            if (state.heroStats.hpt <= 0) {
              death(state, 'b');
              return;
            }
            break;
          }
        }
      }
      break;
    }
    case STICK_TYPES.WS_MISSILE: {
      info.know = true;
      let pos = { ...state.hero };
      while (true) {
        pos = { x: pos.x + dir.x, y: pos.y + dir.y };
        if (pos.y < 1 || pos.y >= NUMLINES - 1 || pos.x < 0 || pos.x >= NUMCOLS) break;
        const m = getMonsterAt(state, pos.y, pos.x);
        if (m) {
          if (!saveThrow(3, m.stats.lvl)) {
            const dmg = roll(1, 4) + 1;
            m.stats.hpt -= dmg;
            addMsg(state, `The magic missile hits ${monsterName(state, m)}.`);
            if (m.stats.hpt <= 0) killedMonster(state, m, true);
            else m.flags |= CREATURE_FLAGS.ISRUN;
          } else {
            addMsg(state, 'The missile vanishes with a puff of smoke.');
          }
          break;
        }
        if (!stepOk(state.places[pos.y][pos.x].ch)) {
          addMsg(state, 'The missile vanishes with a puff of smoke.');
          break;
        }
      }
      break;
    }
    default: {
      let pos = { ...state.hero };
      let hitMon: Monster | null = null;
      while (true) {
        pos = { x: pos.x + dir.x, y: pos.y + dir.y };
        if (pos.y < 1 || pos.y >= NUMLINES - 1 || pos.x < 0 || pos.x >= NUMCOLS) break;
        const m = getMonsterAt(state, pos.y, pos.x);
        if (m) {
          hitMon = m;
          break;
        }
        if (!stepOk(state.places[pos.y][pos.x].ch)) break;
      }
      if (hitMon) {
        if (hitMon.type === 'F') state.heroFlags &= ~CREATURE_FLAGS.ISHELD;
        if (item.which === STICK_TYPES.WS_INVIS) {
          hitMon.flags |= CREATURE_FLAGS.ISINVIS;
          addMsg(state, `${monsterName(state, hitMon)} vanishes!`);
        } else if (item.which === STICK_TYPES.WS_CANCEL) {
          hitMon.flags |= CREATURE_FLAGS.ISCANC;
          hitMon.flags &= ~(CREATURE_FLAGS.ISINVIS | CREATURE_FLAGS.CANHUH);
          hitMon.disguise = hitMon.type;
          addMsg(state, `${monsterName(state, hitMon)} looks mundane.`);
        } else if (item.which === STICK_TYPES.WS_HASTE_M) {
          hitMon.flags |= CREATURE_FLAGS.ISHASTE;
          hitMon.flags |= CREATURE_FLAGS.ISRUN;
        } else if (item.which === STICK_TYPES.WS_SLOW_M) {
          hitMon.flags |= CREATURE_FLAGS.ISSLOW;
          hitMon.flags |= CREATURE_FLAGS.ISRUN;
        } else if (item.which === STICK_TYPES.WS_POLYMORPH) {
          const p = hitMon.pos;
          removeMonster(state, hitMon, false);
          const nm = newMonster(state, String.fromCharCode(65 + rnd(26)), p);
          info.know = seeMonst(state, nm);
          addMsg(state, 'The monster transforms!');
        } else if (item.which === STICK_TYPES.WS_TELAWAY) {
          const dest = findFloor(state, null, 50, true);
          if (dest) {
            state.places[hitMon.pos.y][hitMon.pos.x].monstId = null;
            hitMon.pos = dest;
            state.places[dest.y][dest.x].monstId = hitMon.id;
            addMsg(state, 'The monster teleports away.');
          }
        } else if (item.which === STICK_TYPES.WS_TELTO) {
          const adj = { x: state.hero.x + dir.x, y: state.hero.y + dir.y };
          if (stepOk(state.places[adj.y][adj.x].ch) && !getMonsterAt(state, adj.y, adj.x)) {
            state.places[hitMon.pos.y][hitMon.pos.x].monstId = null;
            hitMon.pos = adj;
            hitMon.flags |= CREATURE_FLAGS.ISRUN;
            state.places[adj.y][adj.x].monstId = hitMon.id;
          }
        }
      } else {
        addMsg(state, 'Nothing seems to happen.');
      }
    }
  }
  advanceTurn(state);
}

export function throwItem(state: GameState, item: Item, dir: Coord): void {
  if (
    (item.id === state.curWeaponId || item.id === state.curArmorId || item.id === state.curRingLeftId || item.id === state.curRingRightId) &&
    (item.flags & OBJ_FLAGS.ISCURSED)
  ) {
    addMsg(state, "You can't. It appears to be cursed.");
    return;
  }
  const thrownObj = removeFromPack(state, item, false);
  let pos = { ...state.hero };
  let prev = { ...state.hero };
  let hitMon: Monster | null = null;

  while (true) {
    const next = { x: pos.x + dir.x, y: pos.y + dir.y };
    if (next.y < 1 || next.y >= NUMLINES - 1 || next.x < 0 || next.x >= NUMCOLS) break;
    const m = getMonsterAt(state, next.y, next.x);
    if (m) {
      hitMon = m;
      pos = next;
      break;
    }
    const ch = state.places[next.y][next.x].ch;
    if (!stepOk(ch) || ch === TILE.DOOR) break;
    prev = pos;
    pos = next;
  }

  if (hitMon) {
    const hit = fightMonster(state, hitMon, thrownObj, true);
    if (!hit) dropItemOnFloor(state, thrownObj, prev);
  } else {
    dropItemOnFloor(state, thrownObj, pos);
    addMsg(state, `The ${thrownObj.type === ')' ? state.weapInfo[thrownObj.which].name : 'object'} lands on the floor.`);
  }
  advanceTurn(state);
}

export function dropItem(state: GameState, item: Item): void {
  if (
    (item.id === state.curWeaponId || item.id === state.curArmorId || item.id === state.curRingLeftId || item.id === state.curRingRightId) &&
    (item.flags & OBJ_FLAGS.ISCURSED)
  ) {
    addMsg(state, "You can't. It appears to be cursed.");
    return;
  }
  const ch = state.places[state.hero.y][state.hero.x].ch;
  if (ch !== TILE.FLOOR && ch !== TILE.PASSAGE) {
    addMsg(state, 'There is something there already.');
    return;
  }
  const dropped = removeFromPack(state, item, false);
  dropped.pos = { ...state.hero };
  state.places[state.hero.y][state.hero.x].ch = dropped.type;
  state.lvlObj.push(dropped);
  addMsg(state, `Dropped ${invName(state, dropped)}.`);
  advanceTurn(state);
}

export function saveGameToStorage(state: GameState): void {
  if (!state.playing) return;
  try {
    localStorage.setItem(SAVEGAME_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function loadGameFromStorage(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVEGAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (parsed && parsed.places && parsed.hero) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function getDisplayChar(state: GameState, y: number, x: number): { ch: string; kind: string } {
  if (y === state.hero.y && x === state.hero.x) {
    return { ch: TILE.PLAYER, kind: 'hero' };
  }
  if (state.detectOverlay) {
    const mark = state.detectOverlay.find((m) => m.y === y && m.x === x);
    if (mark) return { ch: mark.ch, kind: 'magic' };
  }
  const p = state.places[y][x];
  const m = getMonsterAt(state, y, x);
  const hallu = (state.heroFlags & CREATURE_FLAGS.ISHALU) !== 0;

  if (m) {
    const visible = seeMonst(state, m) || (state.heroFlags & CREATURE_FLAGS.SEEMONST) !== 0;
    if (visible) {
      const ch = hallu ? String.fromCharCode(65 + ((y * 7 + x * 13 + state.turns) % 26)) : m.disguise;
      return { ch, kind: (state.heroFlags & CREATURE_FLAGS.SEEMONST) && !seeMonst(state, m) ? 'detect' : 'monster' };
    }
  }

  if (!p.revealed) return { ch: ' ', kind: 'empty' };

  const visibleNow = canSee(state, y, x);
  if (p.ch === TILE.FLOOR && !visibleNow) return { ch: ' ', kind: 'empty' };
  if (p.ch === TILE.WALL_H || p.ch === TILE.WALL_V) return { ch: p.ch, kind: 'wall' };
  if (p.ch === TILE.DOOR) return { ch: p.ch, kind: 'door' };
  if (p.ch === TILE.PASSAGE) return { ch: p.ch, kind: 'passage' };
  if (p.ch === TILE.STAIRS) return { ch: p.ch, kind: 'stairs' };
  if (p.ch === TILE.TRAP) return { ch: p.ch, kind: 'trap' };
  if (p.ch === TILE.GOLD) return { ch: p.ch, kind: 'gold' };
  if (p.ch === TILE.AMULET) return { ch: p.ch, kind: 'amulet' };
  if (['!', '?', ':', ')', ']', '=', '/'].includes(p.ch)) {
    return { ch: hallu ? ['!', '?', ':', ')', ']', '=', '/'][(y + x + state.turns) % 7] : p.ch, kind: 'item' };
  }
  return { ch: p.ch, kind: 'floor' };
}

export function getRenderGrid(state: GameState): { ch: string; kind: string }[][] {
  const rows: { ch: string; kind: string }[][] = [];
  for (let y = 1; y < NUMLINES - 1; y++) {
    const row: { ch: string; kind: string }[] = [];
    for (let x = 0; x < NUMCOLS; x++) {
      row.push(getDisplayChar(state, y, x));
    }
    rows.push(row);
  }
  return rows;
}
