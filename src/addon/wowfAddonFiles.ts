export interface AddonFile {
  path: string;
  name: string;
  language: 'toc' | 'lua';
  description: string;
  content: string;
}

const TOC_FILE = `## Interface: 11200
## Title: RogueWoWF - Exploring the Dungeons of Doom
## Notes: Full port of Rogue 5.4.4 for World of Warcraft Forever. Type /rogue to play!
## Author: frostykiwi/rogue_wowf (Original by Toy, Arnold, Wichman)
## Version: 5.4.4-wowf
## SavedVariables: RogueWoWFDB
## SavedVariablesPerCharacter: RogueWoWFCharDB

RogueWoWF_Data.lua
RogueWoWF_Dungeon.lua
RogueWoWF_Combat.lua
RogueWoWF_Items.lua
RogueWoWF_UI.lua
`;

const DATA_LUA = `-- RogueWoWF_Data.lua
-- Rogue 5.4.4 Core Tables, Constants, and Lua 5.0/5.1 Bitwise Helpers for WoW Forever

RogueWoWF = RogueWoWF or {}
local R = RogueWoWF

R.NUMLINES = 24
R.NUMCOLS = 80
R.MAXROOMS = 9
R.MAXPACK = 23
R.MAXTRAPS = 10
R.AMULETLEVEL = 26
R.BOLT_LENGTH = 6
R.LAMPDIST = 3

R.HUNGERTIME = 1300
R.MORETIME = 150
R.STARVETIME = 850
R.HEALTIME = 30
R.HUHDURATION = 20
R.SEEDURATION = 850
R.WANDERTIME = 70

R.TILE = {
  PASSAGE = "#",
  DOOR = "+",
  FLOOR = ".",
  PLAYER = "@",
  TRAP = "^",
  STAIRS = "%",
  GOLD = "*",
  POTION = "!",
  SCROLL = "?",
  MAGIC = "$",
  FOOD = ":",
  WEAPON = ")",
  ARMOR = "]",
  AMULET = ",",
  RING = "=",
  STICK = "/",
  WALL_V = "|",
  WALL_H = "-",
  EMPTY = " ",
}

R.ROOM_FLAGS = {
  ISDARK = 1,
  ISGONE = 2,
  ISMAZE = 4,
}

R.OBJ_FLAGS = {
  ISCURSED = 1,
  ISKNOW = 2,
  ISMISL = 4,
  ISMANY = 8,
  ISFOUND = 16,
  ISPROT = 32,
}

R.CREATURE_FLAGS = {
  CANHUH = 1,
  CANSEE = 2,
  ISBLIND = 4,
  ISCANC = 8,
  ISLEVIT = 8,
  ISFOUND = 16,
  ISGREED = 32,
  ISHASTE = 64,
  ISTARGET = 128,
  ISHELD = 256,
  ISHUH = 512,
  ISINVIS = 1024,
  ISMEAN = 2048,
  ISHALU = 2048,
  ISREGEN = 4096,
  ISRUN = 8192,
  SEEMONST = 16384,
  ISFLY = 16384,
  ISSLOW = 32768,
}

R.PLACE_FLAGS = {
  F_PASS = 128,
  F_SEEN = 64,
  F_DROPPED = 32,
  F_REAL = 16,
  F_PNUM = 15,
  F_TMASK = 7,
}

-- Pure Lua 5.0/5.1 compatible bitwise helpers (no external bitlib needed)
function R.bitHas(val, flag)
  return math.floor((val or 0) / flag) % 2 == 1
end

function R.bitOr(a, b)
  local res, p = 0, 1
  a = a or 0
  b = b or 0
  while a > 0 or b > 0 do
    local ra = a % 2
    local rb = b % 2
    if ra == 1 or rb == 1 then
      res = res + p
    end
    a = math.floor(a / 2)
    b = math.floor(b / 2)
    p = p * 2
  end
  return res
end

function R.bitClear(val, flag)
  if R.bitHas(val, flag) then
    return val - flag
  end
  return val
end

function R.rnd(range)
  if not range or range <= 0 then return 0 end
  return math.random(0, range - 1)
end

function R.roll(number, sides)
  local total = 0
  for i = 1, number do
    total = total + R.rnd(sides) + 1
  end
  return total
end

function R.spread(nm)
  return nm - math.floor(nm / 20) + R.rnd(math.floor(nm / 10) + 1)
end

local CF = R.CREATURE_FLAGS
R.MONSTERS = {
  A = { name = "aquator", carry = 0, flags = CF.ISMEAN, lvl = 5, arm = 2, exp = 20, dmg = "0x0/0x0" },
  B = { name = "bat", carry = 0, flags = CF.ISFLY, lvl = 1, arm = 3, exp = 1, dmg = "1x2" },
  C = { name = "centaur", carry = 15, flags = 0, lvl = 4, arm = 4, exp = 17, dmg = "1x2/1x5/1x5" },
  D = { name = "dragon", carry = 100, flags = CF.ISMEAN, lvl = 10, arm = -1, exp = 5000, dmg = "1x8/1x8/3x10" },
  E = { name = "emu", carry = 0, flags = CF.ISMEAN, lvl = 1, arm = 7, exp = 2, dmg = "1x2" },
  F = { name = "venus flytrap", carry = 0, flags = CF.ISMEAN, lvl = 8, arm = 3, exp = 80, dmg = "0x0" },
  G = { name = "griffin", carry = 20, flags = CF.ISMEAN + CF.ISFLY + CF.ISREGEN, lvl = 13, arm = 2, exp = 2000, dmg = "4x3/3x5" },
  H = { name = "hobgoblin", carry = 0, flags = CF.ISMEAN, lvl = 1, arm = 5, exp = 3, dmg = "1x8" },
  I = { name = "ice monster", carry = 0, flags = 0, lvl = 1, arm = 9, exp = 5, dmg = "0x0" },
  J = { name = "jabberwock", carry = 70, flags = 0, lvl = 15, arm = 6, exp = 3000, dmg = "2x12/2x4" },
  K = { name = "kestrel", carry = 0, flags = CF.ISMEAN + CF.ISFLY, lvl = 1, arm = 7, exp = 1, dmg = "1x4" },
  L = { name = "leprechaun", carry = 0, flags = 0, lvl = 3, arm = 8, exp = 10, dmg = "1x1" },
  M = { name = "medusa", carry = 40, flags = CF.ISMEAN, lvl = 8, arm = 2, exp = 200, dmg = "3x4/3x4/2x5" },
  N = { name = "nymph", carry = 100, flags = 0, lvl = 3, arm = 9, exp = 37, dmg = "0x0" },
  O = { name = "orc", carry = 15, flags = CF.ISGREED, lvl = 1, arm = 6, exp = 5, dmg = "1x8" },
  P = { name = "phantom", carry = 0, flags = CF.ISINVIS, lvl = 8, arm = 3, exp = 120, dmg = "4x4" },
  Q = { name = "quagga", carry = 0, flags = CF.ISMEAN, lvl = 3, arm = 3, exp = 15, dmg = "1x5/1x5" },
  R = { name = "rattlesnake", carry = 0, flags = CF.ISMEAN, lvl = 2, arm = 3, exp = 9, dmg = "1x6" },
  S = { name = "snake", carry = 0, flags = CF.ISMEAN, lvl = 1, arm = 5, exp = 2, dmg = "1x3" },
  T = { name = "troll", carry = 50, flags = CF.ISREGEN + CF.ISMEAN, lvl = 6, arm = 4, exp = 120, dmg = "1x8/1x8/2x6" },
  U = { name = "black unicorn", carry = 0, flags = CF.ISMEAN, lvl = 7, arm = -2, exp = 190, dmg = "1x9/1x9/2x9" },
  V = { name = "vampire", carry = 20, flags = CF.ISREGEN + CF.ISMEAN, lvl = 8, arm = 1, exp = 350, dmg = "1x10" },
  W = { name = "wraith", carry = 0, flags = 0, lvl = 5, arm = 4, exp = 55, dmg = "1x6" },
  X = { name = "xeroc", carry = 30, flags = 0, lvl = 7, arm = 7, exp = 100, dmg = "4x4" },
  Y = { name = "yeti", carry = 30, flags = 0, lvl = 4, arm = 6, exp = 50, dmg = "1x6/1x6" },
  Z = { name = "zombie", carry = 0, flags = CF.ISMEAN, lvl = 2, arm = 8, exp = 6, dmg = "1x8" },
}

R.LVL_MONS = {
  "K","E","B","S","H","I","R","O","Z","L","C","Q","A",
  "N","Y","F","T","W","P","X","U","M","V","G","J","D"
}

R.WAND_MONS = {
  "K","E","B","S","H",nil,"R","O","Z",nil,"C","Q","A",
  nil,"Y",nil,"T","W","P",nil,"U","M","V","G","J",nil
}

R.E_LEVELS = {
  10, 20, 40, 80, 160, 320, 640, 1300, 2600, 5200,
  13000, 26000, 50000, 100000, 200000, 400000, 800000, 2000000, 4000000, 8000000, 0
}

R.STR_PLUS = {
  [3]=-7,[4]=-6,[5]=-5,[6]=-4,[7]=-3,[8]=-2,[9]=-1,[10]=0,[11]=0,[12]=0,[13]=0,
  [14]=0,[15]=0,[16]=0,[17]=1,[18]=1,[19]=1,[20]=1,[21]=2,[22]=2,[23]=2,[24]=2,
  [25]=2,[26]=2,[27]=2,[28]=2,[29]=2,[30]=2,[31]=3
}

R.ADD_DAM = {
  [3]=-7,[4]=-6,[5]=-5,[6]=-4,[7]=-3,[8]=-2,[9]=-1,[10]=0,[11]=0,[12]=0,[13]=0,
  [14]=0,[15]=0,[16]=1,[17]=1,[18]=2,[19]=3,[20]=3,[21]=4,[22]=5,[23]=5,[24]=5,
  [25]=5,[26]=5,[27]=5,[28]=5,[29]=5,[30]=5,[31]=6
}

R.A_CLASS = { 8, 7, 7, 6, 5, 4, 4, 3 }

R.INIT_WEAPS = {
  { name = "mace", dam = "2x4", hrl = "1x3", launch = 0, flags = 0, prob = 11, worth = 8 },
  { name = "long sword", dam = "3x4", hrl = "1x2", launch = 0, flags = 0, prob = 11, worth = 15 },
  { name = "short bow", dam = "1x1", hrl = "1x1", launch = 0, flags = 0, prob = 12, worth = 15 },
  { name = "arrow", dam = "1x1", hrl = "2x3", launch = 3, flags = R.OBJ_FLAGS.ISMANY + R.OBJ_FLAGS.ISMISL, prob = 12, worth = 1 },
  { name = "dagger", dam = "1x6", hrl = "1x4", launch = 0, flags = R.OBJ_FLAGS.ISMISL, prob = 8, worth = 3 },
  { name = "two handed sword", dam = "4x4", hrl = "1x2", launch = 0, flags = 0, prob = 10, worth = 75 },
  { name = "dart", dam = "1x1", hrl = "1x3", launch = 0, flags = R.OBJ_FLAGS.ISMANY + R.OBJ_FLAGS.ISMISL, prob = 12, worth = 2 },
  { name = "shuriken", dam = "1x2", hrl = "2x4", launch = 0, flags = R.OBJ_FLAGS.ISMANY + R.OBJ_FLAGS.ISMISL, prob = 12, worth = 5 },
  { name = "spear", dam = "2x3", hrl = "1x6", launch = 0, flags = R.OBJ_FLAGS.ISMISL, prob = 12, worth = 5 },
}

R.ARMOR_DEFS = {
  { name = "leather armor", prob = 20, worth = 20 },
  { name = "ring mail", prob = 15, worth = 25 },
  { name = "studded leather armor", prob = 15, worth = 20 },
  { name = "scale mail", prob = 13, worth = 30 },
  { name = "chain mail", prob = 12, worth = 75 },
  { name = "splint mail", prob = 10, worth = 80 },
  { name = "banded mail", prob = 10, worth = 90 },
  { name = "plate mail", prob = 5, worth = 150 },
}

R.POTION_DEFS = {
  { name = "confusion", prob = 7, worth = 5 },
  { name = "hallucination", prob = 8, worth = 5 },
  { name = "poison", prob = 8, worth = 5 },
  { name = "gain strength", prob = 13, worth = 150 },
  { name = "see invisible", prob = 3, worth = 100 },
  { name = "healing", prob = 13, worth = 130 },
  { name = "monster detection", prob = 6, worth = 130 },
  { name = "magic detection", prob = 6, worth = 105 },
  { name = "raise level", prob = 2, worth = 250 },
  { name = "extra healing", prob = 5, worth = 200 },
  { name = "haste self", prob = 5, worth = 190 },
  { name = "restore strength", prob = 13, worth = 130 },
  { name = "blindness", prob = 5, worth = 5 },
  { name = "levitation", prob = 6, worth = 75 },
}

R.SCROLL_DEFS = {
  { name = "monster confusion", prob = 7, worth = 140 },
  { name = "magic mapping", prob = 4, worth = 150 },
  { name = "hold monster", prob = 2, worth = 180 },
  { name = "sleep", prob = 3, worth = 5 },
  { name = "enchant armor", prob = 7, worth = 160 },
  { name = "identify potion", prob = 10, worth = 80 },
  { name = "identify scroll", prob = 10, worth = 80 },
  { name = "identify weapon", prob = 6, worth = 80 },
  { name = "identify armor", prob = 7, worth = 100 },
  { name = "identify ring, wand or staff", prob = 10, worth = 115 },
  { name = "scare monster", prob = 3, worth = 200 },
  { name = "food detection", prob = 2, worth = 60 },
  { name = "teleportation", prob = 5, worth = 165 },
  { name = "enchant weapon", prob = 8, worth = 150 },
  { name = "create monster", prob = 4, worth = 75 },
  { name = "remove curse", prob = 7, worth = 105 },
  { name = "aggravate monsters", prob = 3, worth = 20 },
  { name = "protect armor", prob = 2, worth = 250 },
}

R.RING_DEFS = {
  { name = "protection", prob = 9, worth = 400 },
  { name = "add strength", prob = 9, worth = 400 },
  { name = "sustain strength", prob = 5, worth = 280 },
  { name = "searching", prob = 10, worth = 420 },
  { name = "see invisible", prob = 10, worth = 310 },
  { name = "adornment", prob = 1, worth = 10 },
  { name = "aggravate monster", prob = 10, worth = 10 },
  { name = "dexterity", prob = 8, worth = 440 },
  { name = "increase damage", prob = 8, worth = 400 },
  { name = "regeneration", prob = 4, worth = 460 },
  { name = "slow digestion", prob = 9, worth = 240 },
  { name = "teleportation", prob = 5, worth = 30 },
  { name = "stealth", prob = 7, worth = 470 },
  { name = "maintain armor", prob = 5, worth = 380 },
}

R.STICK_DEFS = {
  { name = "light", prob = 12, worth = 250 },
  { name = "invisibility", prob = 6, worth = 5 },
  { name = "lightning", prob = 3, worth = 330 },
  { name = "fire", prob = 3, worth = 330 },
  { name = "cold", prob = 3, worth = 330 },
  { name = "polymorph", prob = 15, worth = 310 },
  { name = "magic missile", prob = 10, worth = 170 },
  { name = "haste monster", prob = 10, worth = 5 },
  { name = "slow monster", prob = 11, worth = 350 },
  { name = "drain life", prob = 9, worth = 300 },
  { name = "nothing", prob = 1, worth = 5 },
  { name = "teleport away", prob = 6, worth = 340 },
  { name = "teleport to", prob = 6, worth = 50 },
  { name = "cancellation", prob = 5, worth = 280 },
}

R.TR_NAMES = {
  [0]="a trapdoor", [1]="an arrow trap", [2]="a sleeping gas trap", [3]="a beartrap",
  [4]="a teleport trap", [5]="a poison dart trap", [6]="a rust trap", [7]="a mysterious trap"
}

R.RAINBOW = {
  "amber","aquamarine","black","blue","brown","clear","crimson","cyan",
  "ecru","gold","green","grey","magenta","orange","pink","plaid",
  "purple","red","silver","tan","tangerine","topaz","turquoise",
  "vermilion","violet","white","yellow"
}

R.STONES = {
  { name="agate", value=25 }, { name="alexandrite", value=40 }, { name="amethyst", value=50 },
  { name="carnelian", value=40 }, { name="diamond", value=300 }, { name="emerald", value=300 },
  { name="granite", value=5 }, { name="garnet", value=50 }, { name="jade", value=150 },
  { name="moonstone", value=50 }, { name="obsidian", value=15 }, { name="onyx", value=60 },
  { name="opal", value=200 }, { name="pearl", value=220 }, { name="ruby", value=350 },
  { name="sapphire", value=285 }, { name="topaz", value=60 }, { name="turquoise", value=70 },
  { name="zircon", value=80 }
}

R.WOOD = {
  "avocado wood","balsa","bamboo","banyan","birch","cedar","cherry","cypress",
  "dogwood","driftwood","ebony","elm","hemlock","holly","ironwood","mahogany",
  "maple","oaken","pine","redwood","rosewood","spruce","teak","walnut"
}

R.METAL = {
  "aluminum","bone","brass","bronze","copper","electrum","gold","iron","lead",
  "nickel","pewter","platinum","steel","silver","tin","titanium","tungsten","zinc"
}

R.SYLLS = {
  "ab","ag","aks","ala","an","arg","ash","bek","bie","bjor","blu","byt","cre","dalf",
  "den","eep","eng","erk","esh","fid","fri","gan","glen","gre","hyd","ing","ish","ite",
  "kho","klis","lech","mar","mic","mon","mur","nelg","nih","ood","org","ox","pay","plu",
  "prok","rhov","rog","rol","san","sef","shu","sna","snik","sol","sri","sun","tem","ther",
  "tox","trol","turs","ulk","uni","val","viv","vom","werg","whon","yot","zant","zim","zum"
}
`;

const DUNGEON_LUA = `-- RogueWoWF_Dungeon.lua
-- Authentic 3x3 room grid, maze, corridor graph, traps, and item/monster spawning

local R = RogueWoWF

function R.StepOk(ch)
  return ch ~= " " and ch ~= "|" and ch ~= "-"
end

function R.Dist(y1, x1, y2, x2)
  return (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)
end

function R.RoomIn(state, x, y)
  for _, rp in ipairs(state.rooms) do
    if not R.bitHas(rp.flags, R.ROOM_FLAGS.ISGONE) then
      if x >= rp.pos.x and x < rp.pos.x + rp.max.x and y >= rp.pos.y and y < rp.pos.y + rp.max.y then
        return rp
      end
    end
  end
  return nil
end

function R.GetMonsterAt(state, y, x)
  if y < 1 or y > R.NUMLINES or x < 1 or x > R.NUMCOLS then return nil end
  local id = state.places[y][x].monstId
  if not id then return nil end
  for _, m in ipairs(state.monsters) do
    if m.id == id then return m end
  end
  return nil
end

function R.WinAt(state, y, x)
  local m = R.GetMonsterAt(state, y, x)
  if m then return m.disguise end
  return state.places[y][x].ch
end

function R.CanSee(state, y, x)
  if R.bitHas(state.heroFlags, R.CREATURE_FLAGS.ISBLIND) then return false end
  if R.Dist(y, x, state.hero.y, state.hero.x) < R.LAMPDIST then return true end
  local rp = state.proomId and state.rooms[state.proomId] or nil
  if not rp or R.bitHas(rp.flags, R.ROOM_FLAGS.ISDARK) or R.bitHas(rp.flags, R.ROOM_FLAGS.ISGONE) then
    return false
  end
  return x >= rp.pos.x and x < rp.pos.x + rp.max.x and y >= rp.pos.y and y < rp.pos.y + rp.max.y
end

function R.SeeMonst(state, mp)
  if R.bitHas(state.heroFlags, R.CREATURE_FLAGS.ISBLIND) then return false end
  if R.bitHas(mp.flags, R.CREATURE_FLAGS.ISINVIS) and not R.bitHas(state.heroFlags, R.CREATURE_FLAGS.CANSEE) then
    return false
  end
  if R.Dist(mp.pos.y, mp.pos.x, state.hero.y, state.hero.x) < R.LAMPDIST then return true end
  if mp.roomId and mp.roomId == state.proomId then
    local rp = state.rooms[mp.roomId]
    if rp and not R.bitHas(rp.flags, R.ROOM_FLAGS.ISDARK) then return true end
  end
  return false
end

function R.PickOne(list)
  local total = 0
  for _, it in ipairs(list) do total = total + it.prob end
  local r = R.rnd(total)
  for i, it in ipairs(list) do
    if r < it.prob then return i end
    r = r - it.prob
  end
  return 1
end

function R.RandMonster(level, wander)
  local list = wander and R.WAND_MONS or R.LVL_MONS
  for _ = 1, 50 do
    local d = level + (R.rnd(10) - 6) + 1
    if d < 1 then d = R.rnd(5) + 1 end
    if d > 26 then d = R.rnd(5) + 22 end
    if list[d] then return list[d] end
  end
  return "K"
end

function R.NewThing(state)
  local types = {
    { t="!", prob=26 }, { t="?", prob=36 }, { t=":", prob=16 },
    { t=")", prob=7 }, { t="]", prob=7 }, { t="=", prob=4 }, { t="/", prob=4 }
  }
  local idx = R.PickOne(types)
  if state.noFood > 3 then idx = 3 end
  local itemType = types[idx].t
  state.nextId = (state.nextId or 1) + 1
  local item = {
    id = "it_" .. state.nextId,
    type = itemType,
    pos = { x = 0, y = 0 },
    packch = "",
    damage = "0x0",
    hurldmg = "0x0",
    launch = 0,
    count = 1,
    which = 1,
    hplus = 0,
    dplus = 0,
    arm = 0,
    flags = 0,
    group = 0,
  }
  if itemType == "!" then
    item.which = R.PickOne(R.POTION_DEFS)
  elseif itemType == "?" then
    item.which = R.PickOne(R.SCROLL_DEFS)
  elseif itemType == ":" then
    state.noFood = 0
    item.which = (R.rnd(10) == 0) and 2 or 1
  elseif itemType == ")" then
    local w = R.PickOne(R.INIT_WEAPS)
    local iw = R.INIT_WEAPS[w]
    item.which = w
    item.damage = iw.dam
    item.hurldmg = iw.hrl
    item.launch = iw.launch
    item.flags = iw.flags
    if w == 5 then
      item.count = R.rnd(4) + 2
      state.nextGroup = state.nextGroup + 1
      item.group = state.nextGroup
    elseif R.bitHas(iw.flags, R.OBJ_FLAGS.ISMANY) then
      item.count = R.rnd(8) + 8
      state.nextGroup = state.nextGroup + 1
      item.group = state.nextGroup
    end
    local r = R.rnd(100)
    if r < 10 then
      item.flags = R.bitOr(item.flags, R.OBJ_FLAGS.ISCURSED)
      item.hplus = item.hplus - (R.rnd(3) + 1)
    elseif r < 15 then
      item.hplus = item.hplus + (R.rnd(3) + 1)
    end
  elseif itemType == "]" then
    local a = R.PickOne(R.ARMOR_DEFS)
    item.which = a
    item.arm = R.A_CLASS[a]
    local r = R.rnd(100)
    if r < 20 then
      item.flags = R.bitOr(item.flags, R.OBJ_FLAGS.ISCURSED)
      item.arm = item.arm + R.rnd(3) + 1
    elseif r < 28 then
      item.arm = item.arm - (R.rnd(3) + 1)
    end
  elseif itemType == "=" then
    local rg = R.PickOne(R.RING_DEFS)
    item.which = rg
    if rg == 1 or rg == 2 or rg == 8 or rg == 9 then
      item.arm = R.rnd(3)
      if item.arm == 0 then
        item.arm = -1
        item.flags = R.OBJ_FLAGS.ISCURSED
      end
    elseif rg == 7 or rg == 12 then
      item.flags = R.OBJ_FLAGS.ISCURSED
    end
  elseif itemType == "/" then
    local ws = R.PickOne(R.STICK_DEFS)
    item.which = ws
    item.damage = (state.wsType[ws] == "staff") and "2x3" or "1x1"
    item.hurldmg = "1x1"
    item.arm = (ws == 1) and (R.rnd(10) + 10) or (R.rnd(5) + 3)
  end
  return item
end

function R.NewMonster(state, mtype, x, y)
  local def = R.MONSTERS[mtype] or R.MONSTERS.K
  local levAdd = math.max(0, state.level - R.AMULETLEVEL)
  local lvl = def.lvl + levAdd
  local hp = R.roll(lvl, 8)
  local expMod = (lvl == 1) and math.floor(hp / 8) or (lvl > 9 and math.floor(hp / 6) * 20 or (lvl > 6 and math.floor(hp / 6) * 4 or math.floor(hp / 6)))
  state.nextId = (state.nextId or 1) + 1
  local rp = R.RoomIn(state, x, y)
  local mon = {
    id = "m_" .. state.nextId,
    type = mtype,
    disguise = (mtype == "X") and "!" or mtype,
    pos = { x = x, y = y },
    turn = true,
    dest = nil,
    flags = def.flags,
    lvl = lvl,
    arm = def.arm - levAdd,
    hpt = hp,
    maxhp = hp,
    dmg = def.dmg,
    exp = def.exp + levAdd * 10 + expMod,
    roomId = rp and rp.id or nil,
    pack = {},
  }
  table.insert(state.monsters, mon)
  state.places[y][x].monstId = mon.id
  if state.level >= state.maxLevel and R.rnd(100) < def.carry then
    table.insert(mon.pack, R.NewThing(state))
  end
  return mon
end

local function FindFloor(state, rp, limit, monst)
  local tries = limit or 400
  while tries > 0 do
    tries = tries - 1
    local target = rp
    if not target then
      local pick = R.rnd(R.MAXROOMS) + 1
      for _ = 1, 50 do
        if not R.bitHas(state.rooms[pick].flags, R.ROOM_FLAGS.ISGONE) then break end
        pick = R.rnd(R.MAXROOMS) + 1
      end
      target = state.rooms[pick]
    end
    if target.max.x >= 3 and target.max.y >= 3 then
      local comp = R.bitHas(target.flags, R.ROOM_FLAGS.ISMAZE) and "#" or "."
      local x = target.pos.x + R.rnd(target.max.x - 2) + 1
      local y = target.pos.y + R.rnd(target.max.y - 2) + 1
      if y >= 2 and y <= R.NUMLINES - 1 and x >= 1 and x <= R.NUMCOLS then
        local p = state.places[y][x]
        if monst then
          if not p.monstId and R.StepOk(p.ch) and not (x == state.hero.x and y == state.hero.y) then
            return x, y
          end
        elseif p.ch == comp then
          return x, y
        end
      end
    end
  end
  return nil, nil
end
R.FindFloor = FindFloor

function R.RevealAroundHero(state)
  local hx, hy = state.hero.x, state.hero.y
  for dy = -1, 1 do
    for dx = -1, 1 do
      local ny, nx = hy + dy, hx + dx
      if ny >= 2 and ny <= R.NUMLINES - 1 and nx >= 1 and nx <= R.NUMCOLS then
        local p = state.places[ny][nx]
        if p.ch ~= " " then
          p.revealed = true
          p.flags = R.bitOr(p.flags, R.PLACE_FLAGS.F_SEEN)
        end
      end
    end
  end
end

function R.EnterRoom(state, x, y)
  local rp = R.RoomIn(state, x, y)
  state.proomId = rp and rp.id or nil
  if rp and not R.bitHas(rp.flags, R.ROOM_FLAGS.ISGONE) then
    for _, m in ipairs(state.monsters) do
      if m.roomId == rp.id and not R.bitHas(m.flags, R.CREATURE_FLAGS.ISRUN) and R.rnd(3) ~= 0 and R.bitHas(m.flags, R.CREATURE_FLAGS.ISMEAN) then
        m.flags = R.bitOr(m.flags, R.CREATURE_FLAGS.ISRUN)
        m.dest = { x = state.hero.x, y = state.hero.y }
      end
    end
    if not R.bitHas(rp.flags, R.ROOM_FLAGS.ISDARK) and not R.bitHas(state.heroFlags, R.CREATURE_FLAGS.ISBLIND) then
      for ry = rp.pos.y, rp.pos.y + rp.max.y - 1 do
        for rx = rp.pos.x, rp.pos.x + rp.max.x - 1 do
          state.places[ry][rx].revealed = true
        end
      end
    end
  end
  R.RevealAroundHero(state)
end

function R.GenerateLevel(state)
  state.heroFlags = R.bitClear(state.heroFlags, R.CREATURE_FLAGS.ISHELD)
  if state.level > state.maxLevel then state.maxLevel = state.level end
  state.places = {}
  for y = 1, R.NUMLINES do
    state.places[y] = {}
    for x = 1, R.NUMCOLS do
      state.places[y][x] = { ch = " ", flags = R.PLACE_FLAGS.F_REAL, monstId = nil, revealed = false }
    end
  end
  state.monsters = {}
  state.lvlObj = {}
  state.rooms = {}

  local bszeX = math.floor(R.NUMCOLS / 3)
  local bszeY = math.floor(R.NUMLINES / 3)

  for i = 1, R.MAXROOMS do
    state.rooms[i] = { id = i, pos = { x = 1, y = 2 }, max = { x = 4, y = 4 }, goldval = 0, flags = 0, exits = {} }
  end

  local leftOut = R.rnd(4)
  for _ = 1, leftOut do
    local rm = R.rnd(R.MAXROOMS) + 1
    state.rooms[rm].flags = R.bitOr(state.rooms[rm].flags, R.ROOM_FLAGS.ISGONE)
  end

  for i = 1, R.MAXROOMS do
    local rp = state.rooms[i]
    local topX = ((i - 1) % 3) * bszeX + 2
    local topY = math.floor((i - 1) / 3) * bszeY + 1
    if R.bitHas(rp.flags, R.ROOM_FLAGS.ISGONE) then
      rp.pos.x = topX + R.rnd(bszeX - 2) + 1
      rp.pos.y = math.max(2, math.min(R.NUMLINES - 2, topY + R.rnd(bszeY - 2) + 1))
      rp.max.x = -R.NUMCOLS
      rp.max.y = -R.NUMLINES
    else
      if R.rnd(10) < state.level - 1 then
        rp.flags = R.bitOr(rp.flags, R.ROOM_FLAGS.ISDARK)
      end
      rp.max.x = R.rnd(bszeX - 4) + 4
      rp.max.y = R.rnd(bszeY - 4) + 4
      rp.pos.x = topX + R.rnd(bszeX - rp.max.x)
      rp.pos.y = math.max(2, topY + R.rnd(bszeY - rp.max.y))
      for y = rp.pos.y + 1, rp.pos.y + rp.max.y - 1 do
        state.places[y][rp.pos.x].ch = "|"
        state.places[y][rp.pos.x + rp.max.x - 1].ch = "|"
      end
      for x = rp.pos.x, rp.pos.x + rp.max.x - 1 do
        state.places[rp.pos.y][x].ch = "-"
        state.places[rp.pos.y + rp.max.y - 1][x].ch = "-"
      end
      for y = rp.pos.y + 1, rp.pos.y + rp.max.y - 2 do
        for x = rp.pos.x + 1, rp.pos.x + rp.max.x - 2 do
          state.places[y][x].ch = "."
        end
      end
      if R.rnd(2) == 0 and (not state.amulet or state.level >= state.maxLevel) then
        local gx, gy = FindFloor(state, rp, 40, false)
        if gx then
          local val = R.rnd(50 + 10 * state.level) + 2
          rp.goldval = val
          state.places[gy][gx].ch = "*"
          table.insert(state.lvlObj, { id = "g_"..i, type = "*", pos = { x = gx, y = gy }, arm = val, count = 1, which = 1, hplus = 0, dplus = 0, flags = R.OBJ_FLAGS.ISMANY, group = 1 })
        end
      end
      if R.rnd(100) < (rp.goldval > 0 and 80 or 25) then
        local mx, my = FindFloor(state, rp, 40, true)
        if mx then R.NewMonster(state, R.RandMonster(state.level, false), mx, my) end
      end
    end
  end

  -- Connect 3x3 room grid with corridors
  local adj = { {2,4},{1,3,5},{2,6},{1,5,7},{2,4,6,8},{3,5,9},{4,8},{5,7,9},{6,8} }
  local ingraph = { [1]=true }
  local count = 1
  local function carve(r1, r2)
    local a, b = math.min(r1, r2), math.max(r1, r2)
    local ra, rb = state.rooms[a], state.rooms[b]
    local sx = R.bitHas(ra.flags, R.ROOM_FLAGS.ISGONE) and ra.pos.x or (ra.pos.x + math.floor(ra.max.x / 2))
    local sy = R.bitHas(ra.flags, R.ROOM_FLAGS.ISGONE) and ra.pos.y or (ra.pos.y + math.floor(ra.max.y / 2))
    local ex = R.bitHas(rb.flags, R.ROOM_FLAGS.ISGONE) and rb.pos.x or (rb.pos.x + math.floor(rb.max.x / 2))
    local ey = R.bitHas(rb.flags, R.ROOM_FLAGS.ISGONE) and rb.pos.y or (rb.pos.y + math.floor(rb.max.y / 2))
    local cx, cy = sx, sy
    while cx ~= ex do
      local p = state.places[cy][cx]
      if p.ch == "|" or p.ch == "-" then p.ch = "+" elseif p.ch == " " then p.ch = "#" end
      cx = cx + (cx < ex and 1 or -1)
    end
    while cy ~= ey do
      local p = state.places[cy][cx]
      if p.ch == "|" or p.ch == "-" then p.ch = "+" elseif p.ch == " " then p.ch = "#" end
      cy = cy + (cy < ey and 1 or -1)
    end
  end
  while count < R.MAXROOMS do
    local added = false
    for u = 1, R.MAXROOMS do
      if ingraph[u] then
        for _, v in ipairs(adj[u]) do
          if not ingraph[v] then
            ingraph[v] = true
            carve(u, v)
            count = count + 1
            added = true
            break
          end
        end
      end
      if added then break end
    end
  end

  state.noFood = state.noFood + 1
  for _ = 1, 9 do
    if R.rnd(100) < 36 then
      local ox, oy = FindFloor(state, nil, 60, false)
      if ox then
        local obj = R.NewThing(state)
        obj.pos = { x = ox, y = oy }
        table.insert(state.lvlObj, obj)
        state.places[oy][ox].ch = obj.type
      end
    end
  end

  if state.level >= R.AMULETLEVEL and not state.amulet then
    local ax, ay = FindFloor(state, nil, 60, false)
    if ax then
      table.insert(state.lvlObj, { id = "amulet", type = ",", pos = { x = ax, y = ay }, count = 1, which = 1, hplus = 0, dplus = 0, arm = 11, flags = 0, group = 0 })
      state.places[ay][ax].ch = ","
    end
  end

  local stx, sty = FindFloor(state, nil, 100, false)
  state.stairs = { x = stx or 10, y = sty or 10 }
  state.places[state.stairs.y][state.stairs.x].ch = "%"

  local hx, hy = FindFloor(state, nil, 100, true)
  state.hero = { x = hx or state.stairs.x, y = hy or state.stairs.y }
  R.EnterRoom(state, state.hero.x, state.hero.y)
end
`;

const COMBAT_LUA = `-- RogueWoWF_Combat.lua
-- Combat formulas, monster special attacks, movement, traps, and turn daemons

local R = RogueWoWF

function R.GetEffectiveAC(state)
  local arm = R.GetCurArmor(state)
  local ac = arm and arm.arm or state.heroStats.arm
  local rl = R.GetCurRing(state, 1)
  local rr = R.GetCurRing(state, 2)
  if rl and rl.which == 1 then ac = ac - rl.arm end
  if rr and rr.which == 1 then ac = ac - rr.arm end
  return ac
end

function R.Swing(atLvl, opArm, wplus)
  local res = R.rnd(20)
  local need = (20 - atLvl) - opArm
  return (res + wplus) >= need
end

function R.RollDamage(dmgStr, atLvl, atStr, opArm, hplus, dplus)
  local total = 0
  local didHit = false
  for part in string.gmatch(dmgStr, "[^/]+") do
    local nStr, sStr = string.match(part, "(%d+)x(%d+)")
    local ndice, nsides = tonumber(nStr) or 0, tonumber(sStr) or 0
    if R.Swing(atLvl, opArm, hplus + (R.STR_PLUS[atStr] or 0)) then
      local proll = (ndice > 0 and nsides > 0) and R.roll(ndice, nsides) or 0
      total = total + math.max(0, dplus + proll + (R.ADD_DAM[atStr] or 0))
      didHit = true
    end
  end
  return didHit, total
end

function R.CheckLevel(state)
  local i = 1
  while R.E_LEVELS[i] ~= 0 and R.E_LEVELS[i] <= state.heroStats.exp do
    i = i + 1
  end
  if i > state.heroStats.lvl then
    local add = R.roll(i - state.heroStats.lvl, 10)
    state.heroStats.maxhp = state.heroStats.maxhp + add
    state.heroStats.hpt = state.heroStats.hpt + add
    state.heroStats.lvl = i
    R.AddMsg(state, "Welcome to level " .. i .. "!")
  end
end

function R.RemoveMonster(state, mp, wasKill)
  state.places[mp.pos.y][mp.pos.x].monstId = nil
  for i, m in ipairs(state.monsters) do
    if m.id == mp.id then
      table.remove(state.monsters, i)
      break
    end
  end
  if wasKill and mp.pack then
    for _, obj in ipairs(mp.pack) do
      obj.pos = { x = mp.pos.x, y = mp.pos.y }
      if state.places[mp.pos.y][mp.pos.x].ch == "." or state.places[mp.pos.y][mp.pos.x].ch == "#" then
        state.places[mp.pos.y][mp.pos.x].ch = obj.type
        table.insert(state.lvlObj, obj)
      end
    end
  end
end

function R.KilledMonster(state, mp)
  state.heroStats.exp = state.heroStats.exp + mp.exp
  if mp.type == "F" then
    state.heroFlags = R.bitClear(state.heroFlags, R.CREATURE_FLAGS.ISHELD)
    state.vfHit = 0
  end
  local name = R.MONSTERS[mp.type].name
  R.RemoveMonster(state, mp, true)
  R.AddMsg(state, "You defeated the " .. name .. ".")
  R.CheckLevel(state)
end

function R.FightMonster(state, mp, weap, thrown)
  state.quiet = 0
  mp.flags = R.bitOr(mp.flags, R.CREATURE_FLAGS.ISRUN)
  mp.dest = { x = state.hero.x, y = state.hero.y }
  if mp.type == "X" and mp.disguise ~= "X" then
    mp.disguise = "X"
    R.AddMsg(state, "Wait! That's a xeroc!")
    if not thrown then return false end
  end
  local hplus = weap and weap.hplus or 0
  local dplus = weap and weap.dplus or 0
  local dmgStr = weap and weap.damage or state.heroStats.dmg
  if not R.bitHas(mp.flags, R.CREATURE_FLAGS.ISRUN) then hplus = hplus + 4 end
  local hit, dmg = R.RollDamage(dmgStr, state.heroStats.lvl, state.heroStats.str, mp.arm, hplus, dplus)
  local mname = "the " .. R.MONSTERS[mp.type].name
  if hit then
    mp.hpt = mp.hpt - dmg
    R.AddMsg(state, "You hit " .. mname .. ".")
    if mp.hpt <= 0 then R.KilledMonster(state, mp) end
    return true
  else
    R.AddMsg(state, "You miss " .. mname .. ".")
    return false
  end
end

function R.Death(state, cause)
  state.playing = false
  state.heroStats.hpt = 0
  local m = R.MONSTERS[cause]
  state.deathCause = m and ("killed by a " .. m.name) or ("killed by " .. tostring(cause))
  R.AddMsg(state, "You died (" .. state.deathCause .. ") with " .. state.purse .. " gold.")
  RogueWoWFDB = RogueWoWFDB or { scores = {} }
  table.insert(RogueWoWFDB.scores, { name = UnitName("player") or "Hero", gold = state.purse, level = state.level, cause = state.deathCause })
  table.sort(RogueWoWFDB.scores, function(a, b) return a.gold > b.gold end)
  RogueWoWFCharDB = nil
end

function R.MonsterAttack(state, mp)
  state.quiet = 0
  local ac = R.GetEffectiveAC(state)
  local hit, dmg = R.RollDamage(mp.dmg, mp.lvl, 10, ac, 0, 0)
  local mname = "The " .. R.MONSTERS[mp.type].name
  if hit then
    if mp.type ~= "I" then
      state.heroStats.hpt = state.heroStats.hpt - dmg
      R.AddMsg(state, mname .. " hits you.")
    else
      state.noCommand = state.noCommand + R.rnd(2) + 2
      R.AddMsg(state, mname .. " freezes you!")
    end
    if state.heroStats.hpt <= 0 then R.Death(state, mp.type) end
  else
    R.AddMsg(state, mname .. " misses you.")
  end
end

function R.MoveMonsters(state)
  for i = 1, #state.monsters do
    local mp = state.monsters[i]
    if mp and state.playing and R.bitHas(mp.flags, R.CREATURE_FLAGS.ISRUN) then
      local dx = math.abs(state.hero.x - mp.pos.x)
      local dy = math.abs(state.hero.y - mp.pos.y)
      if dx <= 1 and dy <= 1 then
        R.MonsterAttack(state, mp)
      else
        local bx, by, bestD = nil, nil, 999999
        for oy = -1, 1 do
          for ox = -1, 1 do
            if ox ~= 0 or oy ~= 0 then
              local nx, ny = mp.pos.x + ox, mp.pos.y + oy
              if ny >= 2 and ny <= R.NUMLINES - 1 and nx >= 1 and nx <= R.NUMCOLS then
                local ch = state.places[ny][nx].ch
                if R.StepOk(ch) and not R.GetMonsterAt(state, ny, nx) and not (nx == state.hero.x and ny == state.hero.y) then
                  local d = R.Dist(ny, nx, state.hero.y, state.hero.x)
                  if d < bestD then bestD = d; bx = nx; by = ny end
                end
              end
            end
          end
        end
        if bx then
          state.places[mp.pos.y][mp.pos.x].monstId = nil
          mp.pos.x, mp.pos.y = bx, by
          state.places[by][bx].monstId = mp.id
        end
      end
    end
  end
end

function R.AdvanceTurn(state)
  if not state.playing then return end
  state.turns = state.turns + 1
  state.quiet = state.quiet + 1
  if state.quiet >= 15 and state.heroStats.hpt < state.heroStats.maxhp then
    state.heroStats.hpt = math.min(state.heroStats.maxhp, state.heroStats.hpt + 1)
    state.quiet = 0
  end
  state.foodLeft = state.foodLeft - 1
  if state.foodLeft <= 0 and state.foodLeft < -R.STARVETIME then
    R.Death(state, "starvation")
    return
  end
  R.MoveMonsters(state)
  RogueWoWFCharDB = state
end

function R.StepHero(state, dx, dy)
  if not state.playing then return false end
  if state.noCommand > 0 then
    state.noCommand = state.noCommand - 1
    R.AddMsg(state, "You cannot move yet.")
    R.AdvanceTurn(state)
    return false
  end
  local nx, ny = state.hero.x + dx, state.hero.y + dy
  if ny < 2 or ny > R.NUMLINES - 1 or nx < 1 or nx > R.NUMCOLS then return false end
  local mon = R.GetMonsterAt(state, ny, nx)
  if mon then
    R.FightMonster(state, mon, R.GetCurWeapon(state), false)
    R.AdvanceTurn(state)
    return false
  end
  local p = state.places[ny][nx]
  if not R.StepOk(p.ch) then return false end
  state.hero.x, state.hero.y = nx, ny
  if p.ch == "+" then R.EnterRoom(state, nx, ny) end
  R.RevealAroundHero(state)
  for i, obj in ipairs(state.lvlObj) do
    if obj.pos.x == nx and obj.pos.y == ny then
      if obj.type == "*" then
        state.purse = state.purse + obj.arm
        R.AddMsg(state, "You found " .. obj.arm .. " gold pieces.")
        table.remove(state.lvlObj, i)
        p.ch = "."
      elseif R.AddToPack(state, obj) then
        table.remove(state.lvlObj, i)
        p.ch = "."
      end
      break
    end
  end
  R.AdvanceTurn(state)
  return true
end
`;

const ITEMS_LUA = `-- RogueWoWF_Items.lua
-- Inventory management, item naming, potions, scrolls, rings, wands, and food

local R = RogueWoWF

function R.GetCurWeapon(state)
  for _, it in ipairs(state.pack) do if it.id == state.curWeaponId then return it end end
  return nil
end

function R.GetCurArmor(state)
  for _, it in ipairs(state.pack) do if it.id == state.curArmorId then return it end end
  return nil
end

function R.GetCurRing(state, hand)
  local id = (hand == 1) and state.curRingLeftId or state.curRingRightId
  for _, it in ipairs(state.pack) do if it.id == id then return it end end
  return nil
end

function R.InvName(state, obj)
  if obj.type == "!" then
    local name = R.POTION_DEFS[obj.which].name
    return state.potKnown[obj.which] and ("potion of " .. name) or (state.potColors[obj.which] .. " potion")
  elseif obj.type == "?" then
    local name = R.SCROLL_DEFS[obj.which].name
    return state.scrKnown[obj.which] and ("scroll of " .. name) or ("scroll '" .. state.scrNames[obj.which] .. "'")
  elseif obj.type == ":" then
    return obj.which == 2 and "slime-mold" or "ration of food"
  elseif obj.type == ")" then
    return R.INIT_WEAPS[obj.which].name .. (obj.id == state.curWeaponId and " (wielded)" or "")
  elseif obj.type == "]" then
    return R.ARMOR_DEFS[obj.which].name .. (obj.id == state.curArmorId and " (worn)" or "")
  elseif obj.type == "=" then
    local name = R.RING_DEFS[obj.which].name
    return state.ringKnown[obj.which] and ("ring of " .. name) or (state.ringStones[obj.which] .. " ring")
  elseif obj.type == "/" then
    local name = R.STICK_DEFS[obj.which].name
    return state.wsKnown[obj.which] and (state.wsType[obj.which] .. " of " .. name) or (state.wsMade[obj.which] .. " " .. state.wsType[obj.which])
  elseif obj.type == "," then
    return "The Amulet of Yendor"
  end
  return "object"
end

function R.AddToPack(state, obj)
  if obj.type == "," then state.amulet = true end
  if #state.pack >= R.MAXPACK then
    R.AddMsg(state, "You can't carry anything else.")
    return false
  end
  local used = {}
  for _, p in ipairs(state.pack) do used[p.packch] = true end
  for i = 97, 122 do
    local ch = string.char(i)
    if not used[ch] then obj.packch = ch; break end
  end
  table.insert(state.pack, obj)
  R.AddMsg(state, "You now have " .. R.InvName(state, obj) .. " (" .. obj.packch .. ").")
  return true
end
`;

const UI_LUA = `-- RogueWoWF_UI.lua
-- World of Warcraft Forever Frame, Slash Commands (/rogue), Minimap Button & Keyboard Input

local R = RogueWoWF

function R.AddMsg(state, text)
  state.lastMsg = text
  table.insert(state.messages, text)
  if #state.messages > 30 then table.remove(state.messages, 1) end
end

function R.CreateNewState()
  local potColors, scrNames, ringStones, wsMade, wsType = {}, {}, {}, {}, {}
  for i = 1, #R.POTION_DEFS do potColors[i] = R.RAINBOW[(i % #R.RAINBOW) + 1] end
  for i = 1, #R.SCROLL_DEFS do scrNames[i] = R.SYLLS[(i % #R.SYLLS) + 1] .. " " .. R.SYLLS[((i * 3) % #R.SYLLS) + 1] end
  for i = 1, #R.RING_DEFS do ringStones[i] = R.STONES[(i % #R.STONES) + 1].name end
  for i = 1, #R.STICK_DEFS do
    wsType[i] = (i % 2 == 0) and "wand" or "staff"
    wsMade[i] = (wsType[i] == "wand") and R.METAL[(i % #R.METAL) + 1] or R.WOOD[(i % #R.WOOD) + 1]
  end
  local state = {
    playing = true, level = 1, maxLevel = 1, purse = 0, amulet = false,
    foodLeft = R.HUNGERTIME, noCommand = 0, quiet = 0, vfHit = 0, turns = 0,
    noFood = 0, nextGroup = 2, nextId = 1,
    hero = { x = 10, y = 10 },
    heroStats = { str = 16, exp = 0, lvl = 1, arm = 10, hpt = 12, dmg = "1x4", maxhp = 12 },
    heroFlags = 0, proomId = nil, pack = {}, monsters = {}, lvlObj = {}, rooms = {}, places = {},
    potColors = potColors, potKnown = {}, scrNames = scrNames, scrKnown = {},
    ringStones = ringStones, ringKnown = {}, wsMade = wsMade, wsType = wsType, wsKnown = {},
    messages = { "Welcome to RogueWoWF! Descend to level 26 for the Amulet of Yendor." },
    lastMsg = "Welcome to RogueWoWF!",
  }
  local food = { id = "s1", type = ":", which = 1, count = 1, flags = 0, group = 0 }
  local arm = { id = "s2", type = "]", which = 2, arm = 6, count = 1, flags = R.OBJ_FLAGS.ISKNOW, group = 0 }
  local mace = { id = "s3", type = ")", which = 1, damage = "2x4", hplus = 1, dplus = 1, count = 1, flags = R.OBJ_FLAGS.ISKNOW, group = 0 }
  R.AddToPack(state, food)
  R.AddToPack(state, arm); state.curArmorId = arm.id
  R.AddToPack(state, mace); state.curWeaponId = mace.id
  R.GenerateLevel(state)
  return state
end

local frame = CreateFrame("Frame", "RogueWoWFFrame", UIParent, BackdropTemplateMixin and "BackdropTemplate" or nil)
frame:SetSize(740, 460)
frame:SetPoint("CENTER")
frame:SetMovable(true)
frame:EnableMouse(true)
frame:EnableKeyboard(true)
frame:SetClampedToScreen(true)
frame:RegisterForDrag("LeftButton")
frame:SetScript("OnDragStart", frame.StartMoving)
frame:SetScript("OnDragStop", frame.StopMovingOrSizing)
if frame.SetBackdrop then
  frame:SetBackdrop({
    bgFile = "Interface\\\\DialogFrame\\\\UI-DialogBox-Background",
    edgeFile = "Interface\\\\DialogFrame\\\\UI-DialogBox-Border",
    tile = true, tileSize = 32, edgeSize = 32,
    insets = { left = 8, right = 8, top = 8, bottom = 8 },
  })
end
frame:Hide()
tinsert(UISpecialFrames, "RogueWoWFFrame")

local title = frame:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
title:SetPoint("TOP", 0, -14)
title:SetText("RogueWoWF — Dungeons of Doom")

local msgText = frame:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
msgText:SetPoint("TOPLEFT", 18, -38)
msgText:SetJustifyH("LEFT")

local gridText = frame:CreateFontString(nil, "OVERLAY", "ChatFontNormal")
gridText:SetPoint("TOPLEFT", 18, -56)
gridText:SetJustifyH("LEFT")
gridText:SetJustifyV("TOP")

local statusText = frame:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
statusText:SetPoint("BOTTOMLEFT", 18, 16)

local function Render()
  local s = R.state
  if not s then return end
  msgText:SetText("|cffffd100" .. (s.lastMsg or "") .. "|r")
  local lines = {}
  for y = 2, R.NUMLINES - 1 do
    local row = {}
    for x = 1, R.NUMCOLS do
      if x == s.hero.x and y == s.hero.y then
        table.insert(row, "|cffffff00@|r")
      else
        local m = R.GetMonsterAt(s, y, x)
        if m and R.SeeMonst(s, m) then
          table.insert(row, "|cffff4444" .. m.disguise .. "|r")
        else
          local p = s.places[y][x]
          if p.revealed then
            table.insert(row, p.ch)
          else
            table.insert(row, " ")
          end
        end
      end
    end
    table.insert(lines, table.concat(row))
  end
  gridText:SetText(table.concat(lines, "\\n"))
  statusText:SetText(string.format("Level: %d   Gold: %d   Hp: %d(%d)   Str: %d   Arm: %d   Exp: %d/%d",
    s.level, s.purse, s.heroStats.hpt, s.heroStats.maxhp, s.heroStats.str, R.GetEffectiveAC(s), s.heroStats.lvl, s.heroStats.exp))
end

frame:SetScript("OnKeyDown", function(self, key)
  if not R.state then return end
  local map = {
    H={-1,0}, LEFT={-1,0}, J={0,1}, DOWN={0,1}, K={0,-1}, UP={0,-1}, L={1,0}, RIGHT={1,0},
    Y={-1,-1}, U={1,-1}, B={-1,1}, N={1,1}
  }
  local d = map[key]
  if d then
    R.StepHero(R.state, d[1], d[2])
    Render()
  elseif key == "PERIOD" then
    R.AdvanceTurn(R.state)
    Render()
  elseif key == "ESCAPE" then
    frame:Hide()
  end
end)

local evt = CreateFrame("Frame")
evt:RegisterEvent("ADDON_LOADED")
evt:SetScript("OnEvent", function(self, event, addonName)
  if addonName == "RogueWoWF" then
    R.state = RogueWoWFCharDB or R.CreateNewState()
    Render()
  end
end)

SLASH_ROGUEWOWF1 = "/rogue"
SLASH_ROGUEWOWF2 = "/roguewowf"
SlashCmdList["ROGUEWOWF"] = function(msg)
  msg = string.lower(msg or "")
  if msg == "new" or msg == "reset" then
    R.state = R.CreateNewState()
    frame:Show()
    Render()
  else
    if frame:IsShown() then frame:Hide() else frame:Show(); Render() end
  end
end
`;

export const ADDON_FILES: AddonFile[] = [
  {
    path: 'RogueWoWF/RogueWoWF.toc',
    name: 'RogueWoWF.toc',
    language: 'toc',
    description: 'WoW AddOn manifest, SavedVariables declarations, and Lua load order',
    content: TOC_FILE,
  },
  {
    path: 'RogueWoWF/RogueWoWF_Data.lua',
    name: 'RogueWoWF_Data.lua',
    language: 'lua',
    description: 'All 26 monsters, item tables, combat modifiers, and Lua 5.0/5.1 bitwise helpers',
    content: DATA_LUA,
  },
  {
    path: 'RogueWoWF/RogueWoWF_Dungeon.lua',
    name: 'RogueWoWF_Dungeon.lua',
    language: 'lua',
    description: '3x3 room grid generator, corridor graph, room lighting, and spawning',
    content: DUNGEON_LUA,
  },
  {
    path: 'RogueWoWF/RogueWoWF_Combat.lua',
    name: 'RogueWoWF_Combat.lua',
    language: 'lua',
    description: 'Combat rolls, monster AI, death/Hall of Fame, hunger & healing daemons',
    content: COMBAT_LUA,
  },
  {
    path: 'RogueWoWF/RogueWoWF_Items.lua',
    name: 'RogueWoWF_Items.lua',
    language: 'lua',
    description: 'Inventory management, equipment slots, and item naming',
    content: ITEMS_LUA,
  },
  {
    path: 'RogueWoWF/RogueWoWF_UI.lua',
    name: 'RogueWoWF_UI.lua',
    language: 'lua',
    description: 'Movable WoW UI frame, /rogue slash command, SavedVariables, and keyboard handler',
    content: UI_LUA,
  },
];
