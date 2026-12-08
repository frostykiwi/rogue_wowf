import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpLeft,
  ArrowUpRight,
  Backpack,
  BookOpen,
  Compass,
  FlaskConical,
  HelpCircle,
  RotateCcw,
  ScrollText,
  Shield,
  Skull,
  Sword,
  Trophy,
  Utensils,
  Wand2,
} from 'lucide-react';
import {
  addMsg,
  ascendStairs,
  createNewGame,
  descendStairs,
  dropItem,
  eatFood,
  getCurArmor,
  getCurRing,
  getCurWeapon,
  getEffectiveAC,
  getRenderGrid,
  identifyItem,
  invName,
  loadGameFromStorage,
  loadScores,
  putOnRing,
  quaffPotion,
  readScroll,
  removeRing,
  restTurn,
  runHero,
  saveGameToStorage,
  searchArea,
  stepHero,
  takeOffArmor,
  throwItem,
  wearArmor,
  wieldWeapon,
  zapWand,
} from '../rogue/engine';
import { CREATURE_FLAGS, Coord, GameState, Item, ItemType } from '../rogue/types';

function cloneState(s: GameState): GameState {
  return structuredClone(s);
}

const CHAR_COLOR: Record<string, string> = {
  hero: 'text-yellow-300 font-bold',
  monster: 'text-rose-400 font-bold',
  detect: 'text-fuchsia-300 bg-fuchsia-950/60 font-bold',
  wall: 'text-amber-600/90',
  door: 'text-amber-300 font-bold',
  passage: 'text-stone-400',
  floor: 'text-stone-600',
  stairs: 'text-sky-300 font-bold',
  trap: 'text-orange-400 font-bold',
  gold: 'text-amber-300 font-bold',
  amulet: 'text-fuchsia-400 font-bold',
  item: 'text-cyan-300',
  magic: 'text-violet-300 font-bold',
  empty: 'text-transparent',
};

const DIR_KEY_MAP: Record<string, Coord> = {
  h: { x: -1, y: 0 },
  ArrowLeft: { x: -1, y: 0 },
  j: { x: 0, y: 1 },
  ArrowDown: { x: 0, y: 1 },
  k: { x: 0, y: -1 },
  ArrowUp: { x: 0, y: -1 },
  l: { x: 1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  y: { x: -1, y: -1 },
  u: { x: 1, y: -1 },
  b: { x: -1, y: 1 },
  n: { x: 1, y: 1 },
};

export const RogueWoWSimulator: React.FC = () => {
  const [game, setGame] = useState<GameState>(() => loadGameFromStorage() ?? createNewGame('Azerothian'));
  const [slashInput, setSlashInput] = useState('');
  const [frameOpen, setFrameOpen] = useState(true);
  const [callLabel, setCallLabel] = useState('');
  const gridRef = useRef<HTMLDivElement>(null);

  const mutate = useCallback((fn: (draft: GameState) => void) => {
    setGame((prev) => {
      const next = cloneState(prev);
      fn(next);
      return next;
    });
  }, []);

  const startNewRun = useCallback(() => {
    const fresh = createNewGame(game.playerName);
    saveGameToStorage(fresh);
    setGame(fresh);
    setFrameOpen(true);
  }, [game.playerName]);

  const handleItemChoice = useCallback(
    (item: Item) => {
      mutate((s) => {
        const prompt = s.pendingPrompt;
        if (!prompt || prompt.kind !== 'item') return;
        const action = prompt.action;
        const dir = prompt.pendingDir;
        s.pendingPrompt = null;

        if (action === 'quaff') quaffPotion(s, item);
        else if (action === 'read') readScroll(s, item);
        else if (action === 'eat') eatFood(s, item);
        else if (action === 'wield') wieldWeapon(s, item);
        else if (action === 'wear') wearArmor(s, item);
        else if (action === 'drop') dropItem(s, item);
        else if (action === 'identify') identifyItem(s, item);
        else if (action === 'call') {
          s.pendingPrompt = { kind: 'call', itemId: item.id };
        } else if (action === 'ring_on') {
          if (!s.curRingLeftId && !s.curRingRightId) {
            s.pendingPrompt = { kind: 'hand', itemId: item.id, mode: 'puton' };
          } else if (!s.curRingLeftId) {
            putOnRing(s, item, 0);
          } else if (!s.curRingRightId) {
            putOnRing(s, item, 1);
          } else {
            addMsg(s, 'You already have a ring on each hand.');
          }
        } else if (action === 'zap' && dir) {
          zapWand(s, item, dir);
        } else if (action === 'throw' && dir) {
          throwItem(s, item, dir);
        }
      });
    },
    [mutate]
  );

  const beginAction = useCallback(
    (action: string, filter: ItemType | 'R_OR_S' | null = null) => {
      mutate((s) => {
        if (!s.playing) return;
        if (action === 'zap' || action === 'throw') {
          s.pendingPrompt = { kind: 'dir', action };
          addMsg(s, `Which direction to ${action}? (h/j/k/l/y/u/b/n)`);
          return;
        }
        if (action === 'take_off') {
          takeOffArmor(s);
          return;
        }
        if (action === 'ring_off') {
          if (!s.curRingLeftId && !s.curRingRightId) {
            addMsg(s, "You aren't wearing any rings.");
          } else if (s.curRingLeftId && !s.curRingRightId) {
            removeRing(s, 0);
          } else if (!s.curRingLeftId && s.curRingRightId) {
            removeRing(s, 1);
          } else {
            s.pendingPrompt = { kind: 'hand', itemId: '', mode: 'remove' };
          }
          return;
        }
        s.pendingPrompt = { kind: 'item', action, filter };
        addMsg(s, `Select an item (${action}) from your pack, or ESC to cancel.`);
      });
    },
    [mutate]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (!frameOpen) return;

      const key = e.key;

      // Overlay dismiss
      if (game.overlay !== 'none') {
        if (key === 'Escape' || key === ' ' || key === 'Enter') {
          e.preventDefault();
          if (game.overlay === 'tombstone') return;
          mutate((s) => {
            s.overlay = 'none';
          });
        }
        return;
      }

      if (game.pendingPrompt) {
        if (key === 'Escape') {
          e.preventDefault();
          mutate((s) => {
            s.pendingPrompt = null;
            addMsg(s, 'Cancelled.');
          });
          return;
        }
        if (game.pendingPrompt.kind === 'quit') {
          e.preventDefault();
          if (key === 'y' || key === 'Y') {
            mutate((s) => {
              s.pendingPrompt = null;
              s.playing = false;
              s.deathCause = 'quit the dungeon';
              s.overlay = 'tombstone';
            });
          } else {
            mutate((s) => {
              s.pendingPrompt = null;
              addMsg(s, 'Back to the dungeon.');
            });
          }
          return;
        }
        if (game.pendingPrompt.kind === 'hand') {
          e.preventDefault();
          if (key === 'l' || key === 'L') {
            mutate((s) => {
              const p = s.pendingPrompt;
              if (p?.kind !== 'hand') return;
              s.pendingPrompt = null;
              if (p.mode === 'puton') {
                const it = s.pack.find((x) => x.id === p.itemId);
                if (it) putOnRing(s, it, 0);
              } else {
                removeRing(s, 0);
              }
            });
          } else if (key === 'r' || key === 'R') {
            mutate((s) => {
              const p = s.pendingPrompt;
              if (p?.kind !== 'hand') return;
              s.pendingPrompt = null;
              if (p.mode === 'puton') {
                const it = s.pack.find((x) => x.id === p.itemId);
                if (it) putOnRing(s, it, 1);
              } else {
                removeRing(s, 1);
              }
            });
          }
          return;
        }
        if (game.pendingPrompt.kind === 'dir') {
          const d = DIR_KEY_MAP[key] ?? DIR_KEY_MAP[key.toLowerCase()];
          if (d) {
            e.preventDefault();
            mutate((s) => {
              const p = s.pendingPrompt;
              if (!p || p.kind !== 'dir') return;
              if (p.action === 'zap') {
                s.pendingPrompt = { kind: 'item', action: 'zap', filter: '/', pendingDir: d };
                addMsg(s, 'Select a wand or staff to zap.');
              } else if (p.action === 'throw') {
                s.pendingPrompt = { kind: 'item', action: 'throw', filter: ')', pendingDir: d };
                addMsg(s, 'Select a weapon to throw.');
              }
            });
          }
          return;
        }
        if (game.pendingPrompt.kind === 'item') {
          const matched = game.pack.find((it) => it.packch === key);
          if (matched) {
            e.preventDefault();
            handleItemChoice(matched);
          }
          return;
        }
      }

      // Running (Shift + vi key)
      if (['H', 'J', 'K', 'L', 'Y', 'U', 'B', 'N'].includes(key)) {
        e.preventDefault();
        const d = DIR_KEY_MAP[key.toLowerCase()];
        if (d) mutate((s) => runHero(s, d.x, d.y));
        return;
      }

      const dir = DIR_KEY_MAP[key];
      if (dir) {
        e.preventDefault();
        mutate((s) => {
          stepHero(s, dir.x, dir.y, true);
        });
        return;
      }

      switch (key) {
        case '.':
          e.preventDefault();
          mutate((s) => restTurn(s));
          break;
        case 's':
          e.preventDefault();
          mutate((s) => {
            searchArea(s, false);
            restTurn(s);
          });
          break;
        case '>':
          e.preventDefault();
          mutate((s) => descendStairs(s));
          break;
        case '<':
          e.preventDefault();
          mutate((s) => ascendStairs(s));
          break;
        case 'i':
          e.preventDefault();
          mutate((s) => {
            s.overlay = 'inventory';
          });
          break;
        case '?':
          e.preventDefault();
          mutate((s) => {
            s.overlay = 'help';
          });
          break;
        case 'D':
          e.preventDefault();
          mutate((s) => {
            s.overlay = 'discovered';
          });
          break;
        case 'q':
          e.preventDefault();
          beginAction('quaff', '!');
          break;
        case 'r':
          e.preventDefault();
          beginAction('read', '?');
          break;
        case 'e':
          e.preventDefault();
          beginAction('eat', ':');
          break;
        case 'w':
          e.preventDefault();
          beginAction('wield', ')');
          break;
        case 'W':
          e.preventDefault();
          beginAction('wear', ']');
          break;
        case 'T':
          e.preventDefault();
          beginAction('take_off');
          break;
        case 'P':
          e.preventDefault();
          beginAction('ring_on', '=');
          break;
        case 'R':
          e.preventDefault();
          beginAction('ring_off');
          break;
        case 'z':
          e.preventDefault();
          beginAction('zap', '/');
          break;
        case 't':
          e.preventDefault();
          beginAction('throw', ')');
          break;
        case 'd':
          e.preventDefault();
          beginAction('drop', null);
          break;
        case 'c':
          e.preventDefault();
          beginAction('call', null);
          break;
        case 'Q':
          e.preventDefault();
          mutate((s) => {
            s.pendingPrompt = { kind: 'quit' };
            addMsg(s, 'Really quit? (y/n)');
          });
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [beginAction, frameOpen, game.overlay, game.pendingPrompt, game.pack, handleItemChoice, mutate]);

  const handleSlashSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = slashInput.trim().toLowerCase();
    setSlashInput('');
    if (!cmd) return;
    if (cmd === '/rogue' || cmd === '/roguewowf') {
      setFrameOpen((v) => !v);
    } else if (cmd === '/rogue new' || cmd === '/rogue reset') {
      startNewRun();
    } else if (cmd === '/rogue scores') {
      setFrameOpen(true);
      mutate((s) => {
        s.overlay = 'scores';
      });
    } else if (cmd === '/rogue help') {
      setFrameOpen(true);
      mutate((s) => {
        s.overlay = 'help';
      });
    } else {
      mutate((s) => addMsg(s, `Unknown slash command "${cmd}". Try /rogue, /rogue new, /rogue scores, /rogue help.`));
    }
  };

  const renderGrid = useMemo(() => getRenderGrid(game), [game]);
  const ac = getEffectiveAC(game);
  const curWeapon = getCurWeapon(game);
  const curArmor = getCurArmor(game);
  const leftRing = getCurRing(game, 0);
  const rightRing = getCurRing(game, 1);
  const scores = useMemo(() => loadScores(), [game.overlay, game.playing]);

  const statusTags = [
    game.hungryState === 1 ? 'Hungry' : game.hungryState === 2 ? 'Weak' : game.hungryState === 3 ? 'Faint' : null,
    (game.heroFlags & CREATURE_FLAGS.ISHUH) ? 'Confused' : null,
    (game.heroFlags & CREATURE_FLAGS.ISBLIND) ? 'Blind' : null,
    (game.heroFlags & CREATURE_FLAGS.ISHALU) ? 'Hallucinating' : null,
    (game.heroFlags & CREATURE_FLAGS.ISLEVIT) ? 'Levitating' : null,
    (game.heroFlags & CREATURE_FLAGS.ISHASTE) ? 'Fast' : null,
    game.amulet ? 'Amulet!' : null,
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      {/* WoW Slash Command Bar & Minimap Launcher */}
      <div className="wow-panel rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={handleSlashSubmit} className="flex items-center gap-2 flex-1 min-w-[260px]">
          <span className="text-xs font-semibold text-amber-400 shrink-0">WoW Chat:</span>
          <input
            type="text"
            value={slashInput}
            onChange={(e) => setSlashInput(e.target.value)}
            placeholder="Type /rogue, /rogue new, /rogue scores, /rogue help..."
            className="w-full max-w-md bg-black/60 border border-amber-900/60 focus:border-amber-500 rounded px-2.5 py-1 text-xs font-mono text-amber-100 placeholder:text-stone-500 outline-none"
          />
          <button
            type="submit"
            className="px-3 py-1 rounded bg-amber-800/70 hover:bg-amber-700 text-amber-100 text-xs font-semibold border border-amber-600/50 cursor-pointer"
          >
            Send
          </button>
        </form>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setFrameOpen((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1 rounded bg-stone-900 hover:bg-stone-800 border border-amber-700/60 text-xs font-semibold text-amber-200 cursor-pointer"
            title="Minimap AddOn Button (/rogue)"
          >
            <Compass className="w-3.5 h-3.5 text-amber-400" />
            <span>{frameOpen ? 'Hide /rogue Frame' : 'Open /rogue Frame'}</span>
          </button>
          <button
            onClick={() =>
              mutate((s) => {
                s.overlay = s.overlay === 'scores' ? 'none' : 'scores';
              })
            }
            className="flex items-center gap-1.5 px-3 py-1 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs text-stone-200 cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Hall of Fame</span>
          </button>
          <button
            onClick={startNewRun}
            className="flex items-center gap-1.5 px-3 py-1 rounded bg-amber-950/70 hover:bg-amber-900/80 border border-amber-700/60 text-xs text-amber-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Run</span>
          </button>
        </div>
      </div>

      {!frameOpen ? (
        <div className="wow-panel wow-bevel rounded-lg p-12 text-center space-y-3">
          <p className="text-amber-300 font-semibold">RogueWoWF Frame Hidden</p>
          <p className="text-xs text-stone-400">
            Type <code className="text-amber-300">/rogue</code> in the WoW Chat bar above or click the Minimap button to reopen your dungeon run.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Main WoW AddOn Frame */}
          <div className="xl:col-span-9 wow-panel wow-bevel rounded-lg overflow-hidden">
            {/* Title Bar */}
            <div className="flex items-center justify-between px-4 py-2 bg-gradient-to-b from-[#2b2218] to-[#1a1510] border-b border-amber-800/60">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
                <span className="text-sm font-bold tracking-wide text-amber-200">
                  RogueWoWF — Dungeons of Doom
                </span>
                <span className="text-[11px] font-mono text-stone-400">({game.playerName})</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  onClick={() => mutate((s) => { s.overlay = s.overlay === 'help' ? 'none' : 'help'; })}
                  className="px-2 py-0.5 rounded bg-black/40 hover:bg-black/70 border border-amber-900/50 text-amber-200 cursor-pointer"
                >
                  ? Help
                </button>
                <button
                  onClick={() => mutate((s) => { s.overlay = s.overlay === 'discovered' ? 'none' : 'discovered'; })}
                  className="px-2 py-0.5 rounded bg-black/40 hover:bg-black/70 border border-amber-900/50 text-amber-200 cursor-pointer"
                >
                  D Discovered
                </button>
              </div>
            </div>

            {/* Message Line */}
            <div className="px-4 py-1.5 bg-[#0e0c0a] border-b border-stone-800/90 flex items-center justify-between gap-2 min-h-[30px]">
              <span className="font-mono text-xs text-amber-300 truncate">{game.lastMsg}</span>
              {game.pendingPrompt && (
                <button
                  onClick={() =>
                    mutate((s) => {
                      s.pendingPrompt = null;
                      addMsg(s, 'Cancelled.');
                    })
                  }
                  className="text-[11px] font-mono px-2 py-0.5 rounded bg-stone-800 text-stone-300 hover:bg-stone-700 shrink-0 cursor-pointer"
                >
                  ESC Cancel
                </button>
              )}
            </div>

            {/* 80x22 Terminal Dungeon Viewport + Overlays */}
            <div ref={gridRef} className="relative bg-[#070709] px-3 py-2 overflow-x-auto">
              <div className="terminal-grid text-[13px] sm:text-[14px] leading-[1.2] select-none w-max mx-auto">
                {renderGrid.map((row, rIdx) => (
                  <div key={rIdx} className="whitespace-pre">
                    {row.map((cell, cIdx) => (
                      <span key={cIdx} className={CHAR_COLOR[cell.kind] ?? 'text-stone-300'}>
                        {cell.ch}
                      </span>
                    ))}
                  </div>
                ))}
              </div>

              {/* In-frame Call Label Prompt */}
              {game.pendingPrompt?.kind === 'call' && (
                <div className="absolute inset-x-6 top-6 bg-stone-950/95 border border-amber-600 rounded-md p-4 shadow-xl max-w-md mx-auto">
                  <div className="text-xs font-semibold text-amber-300 mb-2">Call / Name Item</div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      mutate((s) => {
                        const p = s.pendingPrompt;
                        if (p?.kind !== 'call') return;
                        const item = s.pack.find((it) => it.id === p.itemId);
                        if (item && callLabel.trim()) {
                          if (item.type === '!') s.potInfo[item.which].guess = callLabel.trim();
                          else if (item.type === '?') s.scrInfo[item.which].guess = callLabel.trim();
                          else if (item.type === '=') s.ringInfo[item.which].guess = callLabel.trim();
                          else if (item.type === '/') s.wsInfo[item.which].guess = callLabel.trim();
                          else item.label = callLabel.trim();
                        }
                        s.pendingPrompt = null;
                      });
                      setCallLabel('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      autoFocus
                      value={callLabel}
                      onChange={(e) => setCallLabel(e.target.value)}
                      placeholder="Enter custom label..."
                      className="flex-1 bg-black border border-amber-800 rounded px-2 py-1 text-xs text-stone-100 outline-none"
                    />
                    <button type="submit" className="px-3 py-1 bg-amber-700 text-stone-950 font-bold text-xs rounded cursor-pointer">
                      Save
                    </button>
                  </form>
                </div>
              )}

              {/* Hand prompt */}
              {game.pendingPrompt?.kind === 'hand' && (
                <div className="absolute inset-x-6 top-8 bg-stone-950/95 border border-amber-600 rounded-md p-4 shadow-xl max-w-sm mx-auto text-center space-y-3">
                  <div className="text-xs font-semibold text-amber-300">Which hand? (L or R)</div>
                  <div className="flex justify-center gap-3">
                    <button
                      onClick={() =>
                        mutate((s) => {
                          const p = s.pendingPrompt;
                          if (p?.kind !== 'hand') return;
                          s.pendingPrompt = null;
                          if (p.mode === 'puton') {
                            const it = s.pack.find((x) => x.id === p.itemId);
                            if (it) putOnRing(s, it, 0);
                          } else removeRing(s, 0);
                        })
                      }
                      className="px-4 py-1.5 rounded bg-amber-800 hover:bg-amber-700 text-xs font-semibold text-amber-100 cursor-pointer"
                    >
                      Left Hand (L)
                    </button>
                    <button
                      onClick={() =>
                        mutate((s) => {
                          const p = s.pendingPrompt;
                          if (p?.kind !== 'hand') return;
                          s.pendingPrompt = null;
                          if (p.mode === 'puton') {
                            const it = s.pack.find((x) => x.id === p.itemId);
                            if (it) putOnRing(s, it, 1);
                          } else removeRing(s, 1);
                        })
                      }
                      className="px-4 py-1.5 rounded bg-amber-800 hover:bg-amber-700 text-xs font-semibold text-amber-100 cursor-pointer"
                    >
                      Right Hand (R)
                    </button>
                  </div>
                </div>
              )}

              {/* Overlays */}
              {game.overlay !== 'none' && (
                <div className="absolute inset-0 bg-black/90 p-5 overflow-y-auto flex flex-col justify-between">
                  {game.overlay === 'inventory' && (
                    <div className="max-w-2xl mx-auto w-full space-y-2">
                      <div className="flex items-center justify-between border-b border-amber-800/60 pb-2">
                        <h3 className="text-sm font-bold text-amber-300">Backpack Inventory ({game.pack.length}/23)</h3>
                        <button
                          onClick={() => mutate((s) => { s.overlay = 'none'; })}
                          className="text-xs text-stone-400 hover:text-stone-200 cursor-pointer"
                        >
                          [ESC / Space to close]
                        </button>
                      </div>
                      {game.pack.length === 0 ? (
                        <p className="text-xs font-mono text-stone-400">Your pack is empty.</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-xs">
                          {game.pack.map((item) => (
                            <div key={item.id} className="px-2 py-1 bg-stone-900/80 border border-stone-800 rounded text-stone-200">
                              <span className="text-amber-400 font-bold">{item.packch})</span> {invName(game, item)}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {game.overlay === 'discovered' && (
                    <div className="max-w-2xl mx-auto w-full space-y-3">
                      <div className="flex items-center justify-between border-b border-amber-800/60 pb-2">
                        <h3 className="text-sm font-bold text-amber-300">Discovered Objects</h3>
                        <button
                          onClick={() => mutate((s) => { s.overlay = 'none'; })}
                          className="text-xs text-stone-400 hover:text-stone-200 cursor-pointer"
                        >
                          [Close]
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                        <div>
                          <div className="text-amber-400 mb-1">Potions</div>
                          {game.potInfo.map((p, idx) =>
                            p.know ? <div key={idx} className="text-stone-300">{game.potColors[idx]} = {p.name}</div> : null
                          )}
                        </div>
                        <div>
                          <div className="text-amber-400 mb-1">Scrolls</div>
                          {game.scrInfo.map((p, idx) =>
                            p.know ? <div key={idx} className="text-stone-300">'{game.scrNames[idx]}' = {p.name}</div> : null
                          )}
                        </div>
                        <div>
                          <div className="text-amber-400 mb-1">Rings</div>
                          {game.ringInfo.map((p, idx) =>
                            p.know ? <div key={idx} className="text-stone-300">{game.ringStones[idx]} = {p.name}</div> : null
                          )}
                        </div>
                        <div>
                          <div className="text-amber-400 mb-1">Wands & Staves</div>
                          {game.wsInfo.map((p, idx) =>
                            p.know ? <div key={idx} className="text-stone-300">{game.wsMade[idx]} {game.wsType[idx]} = {p.name}</div> : null
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {game.overlay === 'help' && (
                    <div className="max-w-2xl mx-auto w-full space-y-3">
                      <div className="flex items-center justify-between border-b border-amber-800/60 pb-2">
                        <h3 className="text-sm font-bold text-amber-300">RogueWoWF Command Reference</h3>
                        <button
                          onClick={() => mutate((s) => { s.overlay = 'none'; })}
                          className="text-xs text-stone-400 hover:text-stone-200 cursor-pointer"
                        >
                          [Close]
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs text-stone-300">
                        <div><span className="text-amber-300">h j k l</span> Move left/down/up/right</div>
                        <div><span className="text-amber-300">y u b n</span> Move diagonally</div>
                        <div><span className="text-amber-300">Shift+Dir</span> Run in direction</div>
                        <div><span className="text-amber-300">.</span> Rest for a turn</div>
                        <div><span className="text-amber-300">s</span> Search for traps/doors</div>
                        <div><span className="text-amber-300">&gt; / &lt;</span> Stairs down / up</div>
                        <div><span className="text-amber-300">i</span> Show inventory</div>
                        <div><span className="text-amber-300">q</span> Quaff potion</div>
                        <div><span className="text-amber-300">r</span> Read scroll</div>
                        <div><span className="text-amber-300">e</span> Eat food</div>
                        <div><span className="text-amber-300">w</span> Wield weapon</div>
                        <div><span className="text-amber-300">W / T</span> Wear / take off armor</div>
                        <div><span className="text-amber-300">P / R</span> Put on / remove ring</div>
                        <div><span className="text-amber-300">z</span> Zap wand or staff</div>
                        <div><span className="text-amber-300">t</span> Throw weapon</div>
                        <div><span className="text-amber-300">d</span> Drop item</div>
                        <div><span className="text-amber-300">c</span> Call/label item</div>
                        <div><span className="text-amber-300">D / Q</span> Discovered / Quit</div>
                      </div>
                    </div>
                  )}

                  {game.overlay === 'scores' && (
                    <div className="max-w-2xl mx-auto w-full space-y-3">
                      <div className="flex items-center justify-between border-b border-amber-800/60 pb-2">
                        <h3 className="text-sm font-bold text-amber-300">RogueWoWF Hall of Fame (SavedVariables)</h3>
                        <button
                          onClick={() => mutate((s) => { s.overlay = 'none'; })}
                          className="text-xs text-stone-400 hover:text-stone-200 cursor-pointer"
                        >
                          [Close]
                        </button>
                      </div>
                      {scores.length === 0 ? (
                        <p className="text-xs font-mono text-stone-400">No completed runs recorded yet. Descend into the dungeon!</p>
                      ) : (
                        <div className="space-y-1 font-mono text-xs">
                          {scores.map((sc, i) => (
                            <div key={sc.id} className="flex items-center justify-between px-3 py-1.5 bg-stone-900/80 border border-stone-800 rounded">
                              <span className="text-amber-300">#{i + 1} {sc.name} — {sc.gold} gold</span>
                              <span className="text-stone-400">{sc.cause} (lvl {sc.level})</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {game.overlay === 'tombstone' && (
                    <div className="max-w-md mx-auto w-full text-center space-y-3 my-auto">
                      {game.won ? (
                        <div className="space-y-2">
                          <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
                          <h3 className="text-lg font-bold text-amber-300">TOTAL WINNER!</h3>
                          <p className="text-xs font-mono text-stone-200">
                            {game.playerName} escaped with the Amulet of Yendor and {game.purse} gold!
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <Skull className="w-8 h-8 text-rose-400 mx-auto" />
                          <pre className="font-mono text-xs text-stone-300 leading-tight inline-block text-left">
{`       _______________
      /               \\
     /    R. I. P.     \\
    /                   \\
   |  ${game.playerName.padEnd(17).slice(0, 17)} |
   |  ${String(game.purse + ' Au').padEnd(17).slice(0, 17)} |
   |  killed by          |
   |  ${(game.deathCause ?? 'misadventure').padEnd(17).slice(0, 17)} |
   |  on level ${String(game.level).padEnd(9).slice(0, 9)} |
  *|     *  *  *  *      |*
 __)\\\\/(\\\\/(\\\\/(\\\\/(\\\\/(\\\\/(__`}
                          </pre>
                        </div>
                      )}
                      <div className="flex justify-center gap-3 pt-2">
                        <button
                          onClick={startNewRun}
                          className="px-4 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          Start New Run
                        </button>
                        <button
                          onClick={() => mutate((s) => { s.overlay = 'scores'; })}
                          className="px-4 py-1.5 rounded bg-stone-800 hover:bg-stone-700 text-amber-200 text-xs cursor-pointer"
                        >
                          View Hall of Fame
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Classic Rogue Status Bar */}
            <div className="px-4 py-2 bg-[#120f0c] border-t border-amber-900/60 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-amber-200">
                <span>Level: <strong className="text-amber-400">{game.level}</strong></span>
                <span>Gold: <strong className="text-yellow-300">{game.purse}</strong></span>
                <span>
                  Hp: <strong className={game.heroStats.hpt <= game.heroStats.maxhp * 0.3 ? 'text-rose-400' : 'text-emerald-400'}>
                    {game.heroStats.hpt}({game.heroStats.maxhp})
                  </strong>
                </span>
                <span>Str: <strong>{game.heroStats.str}({game.maxStr})</strong></span>
                <span>Arm: <strong>{ac}</strong></span>
                <span>Exp: <strong>{game.heroStats.lvl}/{game.heroStats.exp}</strong></span>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                {statusTags.map((tag) => (
                  <span key={tag} className="px-1.5 py-0.5 rounded bg-amber-950/80 border border-amber-700/60 text-amber-300">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sidebar: Controls, Gear, & Backpack */}
          <div className="xl:col-span-3 space-y-3">
            {/* Movement & Quick Actions */}
            <div className="wow-panel rounded-lg p-3 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-amber-300">
                <span>Movement & Turn</span>
                <span className="font-mono text-[11px] text-stone-400">hjkl / yubn</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 max-w-[168px] mx-auto">
                {[
                  { dx: -1, dy: -1, Icon: ArrowUpLeft, title: 'Up-Left (y)' },
                  { dx: 0, dy: -1, Icon: ArrowUp, title: 'Up (k)' },
                  { dx: 1, dy: -1, Icon: ArrowUpRight, title: 'Up-Right (u)' },
                  { dx: -1, dy: 0, Icon: ArrowLeft, title: 'Left (h)' },
                  { dx: 0, dy: 0, Icon: null, title: 'Rest (.)' },
                  { dx: 1, dy: 0, Icon: ArrowRight, title: 'Right (l)' },
                  { dx: -1, dy: 1, Icon: ArrowDownLeft, title: 'Down-Left (b)' },
                  { dx: 0, dy: 1, Icon: ArrowDown, title: 'Down (j)' },
                  { dx: 1, dy: 1, Icon: ArrowDownRight, title: 'Down-Right (n)' },
                ].map((btn, idx) =>
                  btn.Icon ? (
                    <button
                      key={idx}
                      onClick={() => mutate((s) => { stepHero(s, btn.dx, btn.dy, true); })}
                      title={btn.title}
                      className="h-9 rounded bg-stone-900 hover:bg-stone-800 border border-amber-900/50 flex items-center justify-center text-amber-200 cursor-pointer"
                    >
                      <btn.Icon className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      key={idx}
                      onClick={() => mutate((s) => restTurn(s))}
                      title="Rest (.)"
                      className="h-9 rounded bg-stone-900 hover:bg-stone-800 border border-amber-900/50 flex items-center justify-center font-mono text-xs font-bold text-amber-300 cursor-pointer"
                    >
                      .
                    </button>
                  )
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <button
                  onClick={() => mutate((s) => { searchArea(s, false); restTurn(s); })}
                  className="px-2 py-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 cursor-pointer"
                >
                  Search (s)
                </button>
                <button
                  onClick={() => mutate((s) => descendStairs(s))}
                  className="px-2 py-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-sky-300 cursor-pointer"
                >
                  Down (&gt;)
                </button>
                <button
                  onClick={() => mutate((s) => ascendStairs(s))}
                  className="px-2 py-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-sky-300 cursor-pointer"
                >
                  Up (&lt;)
                </button>
                <button
                  onClick={() => mutate((s) => { s.overlay = 'help'; })}
                  className="px-2 py-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-amber-200 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Help (?)</span>
                </button>
              </div>
            </div>

            {/* Action Bar */}
            <div className="wow-panel rounded-lg p-3 space-y-2">
              <div className="text-xs font-semibold text-amber-300">WoW Action Bar</div>
              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                <button onClick={() => beginAction('quaff', '!')} className="flex flex-col items-center gap-0.5 py-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-cyan-300 cursor-pointer">
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Quaff (q)</span>
                </button>
                <button onClick={() => beginAction('read', '?')} className="flex flex-col items-center gap-0.5 py-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-amber-200 cursor-pointer">
                  <ScrollText className="w-3.5 h-3.5" />
                  <span>Read (r)</span>
                </button>
                <button onClick={() => beginAction('eat', ':')} className="flex flex-col items-center gap-0.5 py-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-emerald-300 cursor-pointer">
                  <Utensils className="w-3.5 h-3.5" />
                  <span>Eat (e)</span>
                </button>
                <button onClick={() => beginAction('wield', ')')} className="flex flex-col items-center gap-0.5 py-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 cursor-pointer">
                  <Sword className="w-3.5 h-3.5" />
                  <span>Wield (w)</span>
                </button>
                <button onClick={() => beginAction('wear', ']')} className="flex flex-col items-center gap-0.5 py-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 cursor-pointer">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Wear (W)</span>
                </button>
                <button onClick={() => beginAction('zap', '/')} className="flex flex-col items-center gap-0.5 py-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-fuchsia-300 cursor-pointer">
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Zap (z)</span>
                </button>
                <button onClick={() => beginAction('throw', ')')} className="py-1 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 cursor-pointer">
                  Throw (t)
                </button>
                <button onClick={() => beginAction('ring_on', '=')} className="py-1 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 cursor-pointer">
                  Ring (P)
                </button>
                <button onClick={() => beginAction('drop', null)} className="py-1 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 cursor-pointer">
                  Drop (d)
                </button>
              </div>
            </div>

            {/* Equipped & Backpack */}
            <div className="wow-panel rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-amber-300">
                <span className="flex items-center gap-1.5">
                  <Backpack className="w-3.5 h-3.5" />
                  <span>Pack ({game.pack.length}/23)</span>
                </span>
                <button
                  onClick={() => mutate((s) => { s.overlay = 'inventory'; })}
                  className="text-[11px] text-stone-400 hover:text-amber-200 cursor-pointer"
                >
                  Full View
                </button>
              </div>
              <div className="text-[11px] font-mono text-stone-400 space-y-0.5 border-b border-stone-800 pb-2">
                <div className="truncate">Wpn: <span className="text-stone-200">{curWeapon ? invName(game, curWeapon) : 'bare hands'}</span></div>
                <div className="truncate">Arm: <span className="text-stone-200">{curArmor ? invName(game, curArmor) : 'none'}</span></div>
                {leftRing && <div className="truncate">L.Ring: <span className="text-stone-200">{invName(game, leftRing)}</span></div>}
                {rightRing && <div className="truncate">R.Ring: <span className="text-stone-200">{invName(game, rightRing)}</span></div>}
              </div>

              <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
                {game.pack.map((item) => {
                  const prompt = game.pendingPrompt;
                  const isPromptItem = prompt?.kind === 'item';
                  const matchesFilter =
                    !isPromptItem ||
                    !prompt.filter ||
                    (prompt.filter === 'R_OR_S' ? item.type === '=' || item.type === '/' : item.type === prompt.filter);
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        if (isPromptItem && matchesFilter) {
                          handleItemChoice(item);
                        } else if (!isPromptItem) {
                          if (item.type === '!') mutate((s) => quaffPotion(s, item));
                          else if (item.type === '?') mutate((s) => readScroll(s, item));
                          else if (item.type === ':') mutate((s) => eatFood(s, item));
                          else if (item.type === ')') mutate((s) => wieldWeapon(s, item));
                          else if (item.type === ']') mutate((s) => wearArmor(s, item));
                        }
                      }}
                      className={`w-full text-left px-2 py-1 rounded text-[11px] font-mono transition cursor-pointer ${
                        isPromptItem && matchesFilter
                          ? 'bg-amber-900/50 border border-amber-500 text-amber-100'
                          : isPromptItem
                            ? 'opacity-40 bg-black/20 text-stone-500'
                            : 'bg-black/30 hover:bg-stone-800/80 border border-stone-800/80 text-stone-200'
                      }`}
                    >
                      <span className="text-amber-400 font-bold">{item.packch})</span> {invName(game, item)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Message Log */}
      <div className="wow-panel rounded-lg p-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 mb-1.5">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Dungeon Combat & AddOn Log</span>
        </div>
        <div className="max-h-24 overflow-y-auto space-y-0.5 font-mono text-[11px] text-stone-300">
          {[...game.messages].reverse().slice(0, 8).map((m, idx) => (
            <div key={idx} className={idx === 0 ? 'text-amber-200' : 'text-stone-400'}>
              {m}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
