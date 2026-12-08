-- RogueWoWF_UI.lua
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
    bgFile = "Interface\\DialogFrame\\UI-DialogBox-Background",
    edgeFile = "Interface\\DialogFrame\\UI-DialogBox-Border",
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
  gridText:SetText(table.concat(lines, "\n"))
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
