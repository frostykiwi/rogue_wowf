import {
  AMULETLEVEL,
  CREATURE_FLAGS,
  GameState,
  Item,
  ItemType,
  LAMPDIST,
  MAXROOMS,
  MAXTRAPS,
  Monster,
  NUMLINES,
  NUMCOLS,
  OBJ_FLAGS,
  PLACE_FLAGS,
  Place,
  Room,
  ROOM_FLAGS,
  TILE,
} from './types';
import {
  A_CLASS,
  INIT_WEAPS,
  LVL_MONS,
  MONSTERS,
  THINGS_PROBS,
  WAND_MONS,
  nextId,
  rnd,
  roll,
} from './data';

export function createEmptyPlaces(): Place[][] {
  const grid: Place[][] = [];
  for (let y = 0; y < NUMLINES; y++) {
    const row: Place[] = [];
    for (let x = 0; x < NUMCOLS; x++) {
      row.push({ ch: TILE.EMPTY, flags: PLACE_FLAGS.F_REAL, monstId: null, revealed: false });
    }
    grid.push(row);
  }
  return grid;
}

export function stepOk(ch: string): boolean {
  return ch !== TILE.EMPTY && ch !== TILE.WALL_V && ch !== TILE.WALL_H;
}

export function dist(y1: number, x1: number, y2: number, x2: number): number {
  return (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
}

export function roomIn(state: GameState, cp: { x: number; y: number }): Room | null {
  for (const rp of state.rooms) {
    if (rp.flags & ROOM_FLAGS.ISGONE) continue;
    if (
      cp.x >= rp.pos.x &&
      cp.x < rp.pos.x + rp.max.x &&
      cp.y >= rp.pos.y &&
      cp.y < rp.pos.y + rp.max.y
    ) {
      return rp;
    }
  }
  return null;
}

export function getMonsterAt(state: GameState, y: number, x: number): Monster | null {
  if (y < 0 || y >= NUMLINES || x < 0 || x >= NUMCOLS) return null;
  const id = state.places[y][x].monstId;
  if (!id) return null;
  return state.monsters.find((m) => m.id === id) ?? null;
}

export function winAt(state: GameState, y: number, x: number): string {
  const m = getMonsterAt(state, y, x);
  if (m) return m.disguise;
  return state.places[y][x].ch;
}

export function canSee(state: GameState, y: number, x: number): boolean {
  if (state.heroFlags & CREATURE_FLAGS.ISBLIND) return false;
  if (dist(y, x, state.hero.y, state.hero.x) < LAMPDIST) return true;
  const rp = state.proomId !== null ? state.rooms[state.proomId] : null;
  if (!rp || (rp.flags & ROOM_FLAGS.ISDARK) || (rp.flags & ROOM_FLAGS.ISGONE)) return false;
  return (
    x >= rp.pos.x &&
    x < rp.pos.x + rp.max.x &&
    y >= rp.pos.y &&
    y < rp.pos.y + rp.max.y
  );
}

export function seeMonst(state: GameState, mp: Monster): boolean {
  if (state.heroFlags & CREATURE_FLAGS.ISBLIND) return false;
  if ((mp.flags & CREATURE_FLAGS.ISINVIS) && !(state.heroFlags & CREATURE_FLAGS.CANSEE)) {
    return false;
  }
  if (dist(mp.pos.y, mp.pos.x, state.hero.y, state.hero.x) < LAMPDIST) return true;
  if (mp.roomId !== null && mp.roomId === state.proomId) {
    const rp = state.rooms[mp.roomId];
    if (rp && !(rp.flags & ROOM_FLAGS.ISDARK)) return true;
  }
  return false;
}

export function pickOne(items: { prob: number }[]): number {
  const total = items.reduce((s, it) => s + it.prob, 0);
  let r = rnd(total);
  for (let i = 0; i < items.length; i++) {
    if (r < items[i].prob) return i;
    r -= items[i].prob;
  }
  return 0;
}

export function randMonster(level: number, wander: boolean): string {
  const list = wander ? WAND_MONS : LVL_MONS;
  let d = 0;
  for (let tries = 0; tries < 50; tries++) {
    d = level + (rnd(10) - 6);
    if (d < 0) d = rnd(5);
    if (d > 25) d = rnd(5) + 21;
    const m = list[d];
    if (m) return m;
  }
  return 'K';
}

export function rndThing(level: number): string {
  if (level >= AMULETLEVEL) {
    const arr = ['!', '?', ':', ')', ']', '=', '/', ',', '*'];
    return arr[rnd(arr.length)];
  }
  const arr = ['!', '?', ':', ')', ']', '=', '/'];
  return arr[rnd(arr.length)];
}

export function initWeapon(state: GameState, which: number): Item {
  const iw = INIT_WEAPS[which];
  let count = 1;
  let group = 0;
  if (which === 4) {
    count = rnd(4) + 2;
    group = state.nextGroup++;
  } else if (iw.flags & OBJ_FLAGS.ISMANY) {
    count = rnd(8) + 8;
    group = state.nextGroup++;
  }
  return {
    id: nextId('item'),
    type: ')',
    pos: { x: 0, y: 0 },
    packch: '',
    damage: iw.dam,
    hurldmg: iw.hrl,
    launch: iw.launch,
    count,
    which,
    hplus: 0,
    dplus: 0,
    arm: 0,
    flags: iw.flags,
    group,
    label: null,
  };
}

export function newThing(state: GameState): Item {
  let typeIdx = pickOne(THINGS_PROBS);
  if (state.noFood > 3) {
    typeIdx = 2; // FOOD
  }
  const itemType: ItemType = THINGS_PROBS[typeIdx].type;
  const item: Item = {
    id: nextId('item'),
    type: itemType,
    pos: { x: 0, y: 0 },
    packch: '',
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

  switch (itemType) {
    case '!':
      item.which = pickOne(state.potInfo);
      break;
    case '?':
      item.which = pickOne(state.scrInfo);
      break;
    case ':':
      state.noFood = 0;
      item.which = rnd(10) === 0 ? 1 : 0; // 1 = slime-mold/fruit
      break;
    case ')': {
      const w = pickOne(state.weapInfo);
      const weap = initWeapon(state, w);
      const r = rnd(100);
      if (r < 10) {
        weap.flags |= OBJ_FLAGS.ISCURSED;
        weap.hplus -= rnd(3) + 1;
      } else if (r < 15) {
        weap.hplus += rnd(3) + 1;
      }
      return weap;
    }
    case ']': {
      const a = pickOne(state.armInfo);
      item.which = a;
      item.arm = A_CLASS[a];
      const r = rnd(100);
      if (r < 20) {
        item.flags |= OBJ_FLAGS.ISCURSED;
        item.arm += rnd(3) + 1;
      } else if (r < 28) {
        item.arm -= rnd(3) + 1;
      }
      break;
    }
    case '=': {
      const rg = pickOne(state.ringInfo);
      item.which = rg;
      switch (rg) {
        case 0: // R_PROTECT
        case 1: // R_ADDSTR
        case 7: // R_ADDHIT
        case 8: // R_ADDDAM
          item.arm = rnd(3);
          if (item.arm === 0) {
            item.arm = -1;
            item.flags |= OBJ_FLAGS.ISCURSED;
          }
          break;
        case 6: // R_AGGR
        case 11: // R_TELEPORT
          item.flags |= OBJ_FLAGS.ISCURSED;
          break;
      }
      break;
    }
    case '/': {
      const ws = pickOne(state.wsInfo);
      item.which = ws;
      if (state.wsType[ws] === 'staff') {
        item.damage = '2x3';
      } else {
        item.damage = '1x1';
      }
      item.hurldmg = '1x1';
      item.arm = ws === 0 ? rnd(10) + 10 : rnd(5) + 3; // charges
      break;
    }
  }
  return item;
}

export function newMonster(state: GameState, type: string, cp: { x: number; y: number }): Monster {
  const levAdd = Math.max(0, state.level - AMULETLEVEL);
  const def = MONSTERS[type] ?? MONSTERS.K;
  const lvl = def.stats.lvl + levAdd;
  const hp = roll(lvl, 8);
  const monster: Monster = {
    id: nextId('mon'),
    type,
    disguise: type === 'X' ? rndThing(state.level) : type,
    pos: { x: cp.x, y: cp.y },
    turn: true,
    dest: null,
    flags: def.flags | (state.level > 29 ? CREATURE_FLAGS.ISHASTE : 0),
    stats: {
      str: def.stats.str,
      lvl,
      arm: def.stats.arm - levAdd,
      hpt: hp,
      maxhp: hp,
      dmg: def.stats.dmg,
      exp: 0,
    },
    roomId: roomIn(state, cp)?.id ?? null,
    pack: [],
  };
  const expMod =
    lvl === 1
      ? Math.floor(hp / 8)
      : lvl > 9
        ? Math.floor(hp / 6) * 20
        : lvl > 6
          ? Math.floor(hp / 6) * 4
          : Math.floor(hp / 6);
  monster.stats.exp = def.stats.exp + levAdd * 10 + expMod;

  state.monsters.push(monster);
  state.places[cp.y][cp.x].monstId = monster.id;

  // Give pack if deserving
  if (state.level >= state.maxLevel && rnd(100) < def.carry) {
    monster.pack.push(newThing(state));
  }

  return monster;
}

function rndRoom(rooms: Room[]): number {
  for (let tries = 0; tries < 100; tries++) {
    const rm = rnd(MAXROOMS);
    if (!(rooms[rm].flags & ROOM_FLAGS.ISGONE)) return rm;
  }
  return 0;
}

export function findFloor(
  state: GameState,
  rp: Room | null,
  limit: number,
  monst: boolean
): { x: number; y: number } | null {
  const pickroom = rp === null;
  let tries = limit || 500;
  while (tries-- > 0) {
    const targetRoom = pickroom ? state.rooms[rndRoom(state.rooms)] : rp!;
    if (targetRoom.max.x < 3 || targetRoom.max.y < 3) continue;
    const compchar = targetRoom.flags & ROOM_FLAGS.ISMAZE ? TILE.PASSAGE : TILE.FLOOR;
    const x = targetRoom.pos.x + rnd(targetRoom.max.x - 2) + 1;
    const y = targetRoom.pos.y + rnd(targetRoom.max.y - 2) + 1;
    if (y < 1 || y >= NUMLINES - 1 || x < 0 || x >= NUMCOLS) continue;
    const place = state.places[y][x];
    if (monst) {
      if (!place.monstId && stepOk(place.ch) && !(x === state.hero.x && y === state.hero.y)) {
        return { x, y };
      }
    } else if (place.ch === compchar) {
      return { x, y };
    }
  }
  return null;
}

function doMaze(state: GameState, rp: Room): void {
  const maxY = rp.max.y;
  const maxX = rp.max.x;
  const startY = rp.pos.y;
  const startX = rp.pos.x;

  const putPass = (y: number, x: number) => {
    if (y < 1 || y >= NUMLINES - 1 || x < 0 || x >= NUMCOLS) return;
    state.places[y][x].flags |= PLACE_FLAGS.F_PASS;
    state.places[y][x].ch = TILE.PASSAGE;
  };

  const sy = Math.floor(rnd(maxY) / 2) * 2;
  const sx = Math.floor(rnd(maxX) / 2) * 2;
  putPass(sy + startY, sx + startX);

  const stack: { y: number; x: number }[] = [{ y: sy, x: sx }];
  const deltas = [
    { y: 2, x: 0 },
    { y: -2, x: 0 },
    { y: 0, x: 2 },
    { y: 0, x: -2 },
  ];

  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const candidates: { ny: number; nx: number }[] = [];
    for (const d of deltas) {
      const ny = cur.y + d.y;
      const nx = cur.x + d.x;
      if (ny < 0 || ny >= maxY || nx < 0 || nx >= maxX) continue;
      if (state.places[ny + startY][nx + startX].flags & PLACE_FLAGS.F_PASS) continue;
      candidates.push({ ny, nx });
    }
    if (candidates.length === 0) {
      stack.pop();
      continue;
    }
    const pick = candidates[rnd(candidates.length)];
    const midY = pick.ny === cur.y ? cur.y + startY : (pick.ny < cur.y ? pick.ny + startY + 1 : pick.ny + startY - 1);
    const midX = pick.nx === cur.x ? cur.x + startX : (pick.nx < cur.x ? pick.nx + startX + 1 : pick.nx + startX - 1);
    putPass(midY, midX);
    putPass(pick.ny + startY, pick.nx + startX);
    stack.push({ y: pick.ny, x: pick.nx });
  }
}

function drawRoom(state: GameState, rp: Room): void {
  if (rp.flags & ROOM_FLAGS.ISMAZE) {
    doMaze(state, rp);
    return;
  }
  for (let y = rp.pos.y + 1; y <= rp.pos.y + rp.max.y - 1; y++) {
    state.places[y][rp.pos.x].ch = TILE.WALL_V;
    state.places[y][rp.pos.x + rp.max.x - 1].ch = TILE.WALL_V;
  }
  for (let x = rp.pos.x; x <= rp.pos.x + rp.max.x - 1; x++) {
    state.places[rp.pos.y][x].ch = TILE.WALL_H;
    state.places[rp.pos.y + rp.max.y - 1][x].ch = TILE.WALL_H;
  }
  for (let y = rp.pos.y + 1; y < rp.pos.y + rp.max.y - 1; y++) {
    for (let x = rp.pos.x + 1; x < rp.pos.x + rp.max.x - 1; x++) {
      state.places[y][x].ch = TILE.FLOOR;
    }
  }
}

function addDoor(state: GameState, rm: Room, cp: { x: number; y: number }): void {
  rm.exits.push({ x: cp.x, y: cp.y });
  if (rm.flags & ROOM_FLAGS.ISMAZE) return;
  const p = state.places[cp.y][cp.x];
  if (rnd(10) + 1 < state.level && rnd(5) === 0) {
    p.ch = cp.y === rm.pos.y || cp.y === rm.pos.y + rm.max.y - 1 ? TILE.WALL_H : TILE.WALL_V;
    p.flags &= ~PLACE_FLAGS.F_REAL;
  } else {
    p.ch = TILE.DOOR;
  }
}

function putPass(state: GameState, cp: { x: number; y: number }): void {
  if (cp.y < 1 || cp.y >= NUMLINES - 1 || cp.x < 0 || cp.x >= NUMCOLS) return;
  const p = state.places[cp.y][cp.x];
  p.flags |= PLACE_FLAGS.F_PASS;
  if (rnd(10) + 1 < state.level && rnd(40) === 0) {
    p.flags &= ~PLACE_FLAGS.F_REAL;
  } else {
    p.ch = TILE.PASSAGE;
  }
}

function conn(state: GameState, r1: number, r2: number): void {
  const rm = Math.min(r1, r2);
  const direc = rm + 1 === Math.max(r1, r2) ? 'r' : 'd';
  const rpf = state.rooms[rm];
  const rpt = state.rooms[direc === 'r' ? rm + 1 : rm + 3];

  const spos = { x: rpf.pos.x, y: rpf.pos.y };
  const epos = { x: rpt.pos.x, y: rpt.pos.y };
  const del = { x: 0, y: 0 };
  const turnDelta = { x: 0, y: 0 };
  let distance = 0;
  let turnDistance = 0;

  if (direc === 'd') {
    del.y = 1;
    if (!(rpf.flags & ROOM_FLAGS.ISGONE)) {
      for (let t = 0; t < 20; t++) {
        spos.x = rpf.pos.x + rnd(rpf.max.x - 2) + 1;
        spos.y = rpf.pos.y + rpf.max.y - 1;
        if (!(rpf.flags & ROOM_FLAGS.ISMAZE) || (state.places[spos.y][spos.x].flags & PLACE_FLAGS.F_PASS)) break;
      }
    }
    if (!(rpt.flags & ROOM_FLAGS.ISGONE)) {
      for (let t = 0; t < 20; t++) {
        epos.x = rpt.pos.x + rnd(rpt.max.x - 2) + 1;
        if (!(rpt.flags & ROOM_FLAGS.ISMAZE) || (state.places[epos.y][epos.x].flags & PLACE_FLAGS.F_PASS)) break;
      }
    }
    distance = Math.abs(spos.y - epos.y) - 1;
    turnDelta.x = spos.x < epos.x ? 1 : -1;
    turnDistance = Math.abs(spos.x - epos.x);
  } else {
    del.x = 1;
    if (!(rpf.flags & ROOM_FLAGS.ISGONE)) {
      for (let t = 0; t < 20; t++) {
        spos.x = rpf.pos.x + rpf.max.x - 1;
        spos.y = rpf.pos.y + rnd(rpf.max.y - 2) + 1;
        if (!(rpf.flags & ROOM_FLAGS.ISMAZE) || (state.places[spos.y][spos.x].flags & PLACE_FLAGS.F_PASS)) break;
      }
    }
    if (!(rpt.flags & ROOM_FLAGS.ISGONE)) {
      for (let t = 0; t < 20; t++) {
        epos.y = rpt.pos.y + rnd(rpt.max.y - 2) + 1;
        if (!(rpt.flags & ROOM_FLAGS.ISMAZE) || (state.places[epos.y][epos.x].flags & PLACE_FLAGS.F_PASS)) break;
      }
    }
    distance = Math.abs(spos.x - epos.x) - 1;
    turnDelta.y = spos.y < epos.y ? 1 : -1;
    turnDistance = Math.abs(spos.y - epos.y);
  }

  const turnSpot = distance > 1 ? rnd(distance - 1) + 1 : 1;

  if (!(rpf.flags & ROOM_FLAGS.ISGONE)) addDoor(state, rpf, spos);
  else putPass(state, spos);
  if (!(rpt.flags & ROOM_FLAGS.ISGONE)) addDoor(state, rpt, epos);
  else putPass(state, epos);

  const curr = { x: spos.x, y: spos.y };
  while (distance > 0) {
    curr.x += del.x;
    curr.y += del.y;
    if (distance === turnSpot) {
      let td = turnDistance;
      while (td-- > 0) {
        putPass(state, curr);
        curr.x += turnDelta.x;
        curr.y += turnDelta.y;
      }
    }
    putPass(state, curr);
    distance--;
  }
}

function doPassages(state: GameState): void {
  const adj: number[][] = [
    [1, 3],
    [0, 2, 4],
    [1, 5],
    [0, 4, 6],
    [1, 3, 5, 7],
    [2, 4, 8],
    [3, 7],
    [4, 6, 8],
    [5, 7],
  ];
  const ingraph = new Array(MAXROOMS).fill(false);
  const isconn = Array.from({ length: MAXROOMS }, () => new Array(MAXROOMS).fill(false));

  let cur = rnd(MAXROOMS);
  ingraph[cur] = true;
  let roomCount = 1;

  while (roomCount < MAXROOMS) {
    const candidates = adj[cur].filter((n) => !ingraph[n]);
    if (candidates.length === 0) {
      const inNodes = ingraph.map((v, idx) => (v ? idx : -1)).filter((v) => v >= 0);
      cur = inNodes[rnd(inNodes.length)];
    } else {
      const next = candidates[rnd(candidates.length)];
      ingraph[next] = true;
      conn(state, cur, next);
      isconn[cur][next] = true;
      isconn[next][cur] = true;
      roomCount++;
    }
  }

  for (let extra = rnd(5); extra > 0; extra--) {
    const r1 = rnd(MAXROOMS);
    const candidates = adj[r1].filter((n) => !isconn[r1][n]);
    if (candidates.length > 0) {
      const r2 = candidates[rnd(candidates.length)];
      conn(state, r1, r2);
      isconn[r1][r2] = true;
      isconn[r2][r1] = true;
    }
  }
}

export function generateLevel(state: GameState): void {
  state.heroFlags &= ~CREATURE_FLAGS.ISHELD;
  if (state.level > state.maxLevel) state.maxLevel = state.level;

  state.places = createEmptyPlaces();
  state.monsters = [];
  state.lvlObj = [];
  state.rooms = [];

  const bszeX = Math.floor(NUMCOLS / 3); // 26
  const bszeY = Math.floor(NUMLINES / 3); // 8

  for (let i = 0; i < MAXROOMS; i++) {
    state.rooms.push({
      id: i,
      pos: { x: 0, y: 0 },
      max: { x: 0, y: 0 },
      gold: { x: 0, y: 0 },
      goldval: 0,
      flags: 0,
      exits: [],
    });
  }

  const leftOut = rnd(4);
  for (let i = 0; i < leftOut; i++) {
    state.rooms[rndRoom(state.rooms)].flags |= ROOM_FLAGS.ISGONE;
  }

  for (let i = 0; i < MAXROOMS; i++) {
    const rp = state.rooms[i];
    const topX = (i % 3) * bszeX + 1;
    const topY = Math.floor(i / 3) * bszeY;

    if (rp.flags & ROOM_FLAGS.ISGONE) {
      do {
        rp.pos.x = topX + rnd(bszeX - 2) + 1;
        rp.pos.y = topY + rnd(bszeY - 2) + 1;
        rp.max.x = -NUMCOLS;
        rp.max.y = -NUMLINES;
      } while (!(rp.pos.y > 0 && rp.pos.y < NUMLINES - 1));
      continue;
    }

    if (rnd(10) < state.level - 1) {
      rp.flags |= ROOM_FLAGS.ISDARK;
      if (rnd(15) === 0) rp.flags = ROOM_FLAGS.ISMAZE;
    }

    if (rp.flags & ROOM_FLAGS.ISMAZE) {
      rp.max.x = bszeX - 1;
      rp.max.y = bszeY - 1;
      rp.pos.x = topX === 1 ? 0 : topX;
      rp.pos.y = topY;
      if (rp.pos.y === 0) {
        rp.pos.y++;
        rp.max.y--;
      }
    } else {
      do {
        rp.max.x = rnd(bszeX - 4) + 4;
        rp.max.y = rnd(bszeY - 4) + 4;
        rp.pos.x = topX + rnd(bszeX - rp.max.x);
        rp.pos.y = topY + rnd(bszeY - rp.max.y);
      } while (rp.pos.y === 0);
    }

    drawRoom(state, rp);

    // Gold
    if (rnd(2) === 0 && (!state.amulet || state.level >= state.maxLevel)) {
      const gpos = findFloor(state, rp, 50, false);
      if (gpos) {
        const val = rnd(50 + 10 * state.level) + 2;
        rp.goldval = val;
        rp.gold = { ...gpos };
        state.places[gpos.y][gpos.x].ch = TILE.GOLD;
        state.lvlObj.push({
          id: nextId('gold'),
          type: TILE.GOLD,
          pos: gpos,
          packch: '',
          damage: '0x0',
          hurldmg: '0x0',
          launch: -1,
          count: 1,
          which: 0,
          hplus: 0,
          dplus: 0,
          arm: val,
          flags: OBJ_FLAGS.ISMANY,
          group: 1,
          label: null,
        });
      }
    }

    // Monster
    if (rnd(100) < (rp.goldval > 0 ? 80 : 25)) {
      const mpos = findFloor(state, rp, 50, true);
      if (mpos) {
        newMonster(state, randMonster(state.level, false), mpos);
      }
    }
  }

  doPassages(state);
  state.noFood++;

  // Put things
  if (!state.amulet || state.level >= state.maxLevel) {
    // Treasure room chance (1 in 20)
    if (rnd(20) === 0) {
      const rp = state.rooms[rndRoom(state.rooms)];
      const spots = Math.min(8, Math.max(2, (rp.max.y - 2) * (rp.max.x - 2) - 2));
      const numItems = rnd(spots) + 2;
      for (let i = 0; i < numItems; i++) {
        const pos = findFloor(state, rp, 20, false);
        if (pos) {
          const obj = newThing(state);
          obj.pos = pos;
          state.lvlObj.push(obj);
          state.places[pos.y][pos.x].ch = obj.type;
        }
      }
      const numMon = Math.min((rp.max.y - 2) * (rp.max.x - 2), Math.max(numItems + 2, rnd(spots) + 2));
      for (let i = 0; i < numMon; i++) {
        const mp = findFloor(state, rp, 10, true);
        if (mp) {
          const mon = newMonster(state, randMonster(state.level + 1, false), mp);
          mon.flags |= CREATURE_FLAGS.ISMEAN;
        }
      }
    }

    for (let i = 0; i < 9; i++) {
      if (rnd(100) < 36) {
        const pos = findFloor(state, null, 80, false);
        if (pos) {
          const obj = newThing(state);
          obj.pos = pos;
          state.lvlObj.push(obj);
          state.places[pos.y][pos.x].ch = obj.type;
        }
      }
    }

    if (state.level >= AMULETLEVEL && !state.amulet) {
      const pos = findFloor(state, null, 80, false);
      if (pos) {
        state.lvlObj.push({
          id: nextId('amulet'),
          type: TILE.AMULET,
          pos,
          packch: '',
          damage: '0x0',
          hurldmg: '0x0',
          launch: -1,
          count: 1,
          which: 0,
          hplus: 0,
          dplus: 0,
          arm: 11,
          flags: 0,
          group: 0,
          label: null,
        });
        state.places[pos.y][pos.x].ch = TILE.AMULET;
      }
    }
  }

  // Traps
  if (rnd(10) < state.level) {
    const ntraps = Math.min(MAXTRAPS, rnd(Math.floor(state.level / 4)) + 1);
    for (let i = 0; i < ntraps; i++) {
      for (let t = 0; t < 40; t++) {
        const tp = findFloor(state, null, 40, false);
        if (tp && state.places[tp.y][tp.x].ch === TILE.FLOOR) {
          state.places[tp.y][tp.x].flags &= ~PLACE_FLAGS.F_REAL;
          state.places[tp.y][tp.x].flags |= rnd(8);
          break;
        }
      }
    }
  }

  // Stairs
  const st = findFloor(state, null, 100, false) ?? { x: 10, y: 10 };
  state.stairs = st;
  state.places[st.y][st.x].ch = TILE.STAIRS;
  state.seenStairs = false;

  // Place hero
  const hpos = findFloor(state, null, 100, true) ?? st;
  state.hero = hpos;
  enterRoom(state, hpos);
}

export function revealAroundHero(state: GameState): void {
  const { x: hx, y: hy } = state.hero;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const ny = hy + dy;
      const nx = hx + dx;
      if (ny >= 1 && ny < NUMLINES - 1 && nx >= 0 && nx < NUMCOLS) {
        const p = state.places[ny][nx];
        if (p.ch !== TILE.EMPTY) {
          p.revealed = true;
          p.flags |= PLACE_FLAGS.F_SEEN;
          if (p.ch === TILE.STAIRS) state.seenStairs = true;
        }
      }
    }
  }
}

export function enterRoom(state: GameState, cp: { x: number; y: number }): void {
  const rp = roomIn(state, cp);
  state.proomId = rp ? rp.id : null;
  if (rp && !(rp.flags & ROOM_FLAGS.ISGONE)) {
    // Wake mean monsters in room
    for (const m of state.monsters) {
      if (m.roomId === rp.id) {
        if (!(m.flags & CREATURE_FLAGS.ISRUN) && rnd(3) !== 0 && (m.flags & CREATURE_FLAGS.ISMEAN) && !(m.flags & CREATURE_FLAGS.ISHELD)) {
          m.flags |= CREATURE_FLAGS.ISRUN;
          m.dest = { ...state.hero };
        }
      }
    }
    if (!(rp.flags & ROOM_FLAGS.ISDARK) && !(state.heroFlags & CREATURE_FLAGS.ISBLIND)) {
      for (let y = rp.pos.y; y < rp.pos.y + rp.max.y; y++) {
        for (let x = rp.pos.x; x < rp.pos.x + rp.max.x; x++) {
          state.places[y][x].revealed = true;
          state.places[y][x].flags |= PLACE_FLAGS.F_SEEN;
          if (state.places[y][x].ch === TILE.STAIRS) state.seenStairs = true;
        }
      }
    }
  }
  revealAroundHero(state);
}
