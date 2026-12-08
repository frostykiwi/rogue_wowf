-- RogueWoWF_Combat.lua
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
