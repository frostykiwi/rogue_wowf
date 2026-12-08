-- RogueWoWF_Items.lua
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
