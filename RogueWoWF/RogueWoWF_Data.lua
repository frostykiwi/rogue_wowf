-- RogueWoWF_Data.lua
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
