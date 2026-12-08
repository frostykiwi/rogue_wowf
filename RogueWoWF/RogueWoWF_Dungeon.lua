-- RogueWoWF_Dungeon.lua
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
