import { useState } from 'react';
import { Code2, Gamepad2, ShieldAlert } from 'lucide-react';
import { RogueWoWSimulator } from './components/RogueWoWSimulator';
import { AddonCodeExporter } from './components/AddonCodeExporter';

export function App() {
  const [tab, setTab] = useState<'play' | 'addon'>('play');

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#1d1712_0%,_#0b0a09_60%,_#060607_100%)] text-stone-100">
      <header className="border-b border-amber-900/50 bg-black/50 backdrop-blur-sm">
        <div className="max-w-[1440px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-500 to-amber-800 border border-amber-300/60 flex items-center justify-center shadow-lg">
              <ShieldAlert className="w-5 h-5 text-stone-950" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-amber-200">
                RogueWoWF <span className="text-stone-400 font-normal text-sm">— World of Warcraft Forever AddOn</span>
              </h1>
              <p className="text-xs text-stone-400">
                Rogue 5.4.4 ported to WoWF Lua (`Interface/AddOns/RogueWoWF`) with live in-browser AddOn simulator
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-2 bg-black/50 p-1 rounded-lg border border-amber-900/50">
            <button
              onClick={() => setTab('play')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                tab === 'play'
                  ? 'bg-gradient-to-b from-amber-600 to-amber-800 text-stone-950 shadow'
                  : 'text-stone-300 hover:text-amber-200'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Play AddOn (/rogue)</span>
            </button>
            <button
              onClick={() => setTab('addon')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                tab === 'addon'
                  ? 'bg-gradient-to-b from-amber-600 to-amber-800 text-stone-950 shadow'
                  : 'text-stone-300 hover:text-amber-200'
              }`}
            >
              <Code2 className="w-4 h-4" />
              <span>WoW AddOn Lua &amp; .zip Export</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 py-4">
        {tab === 'play' ? <RogueWoWSimulator /> : <AddonCodeExporter />}
      </main>
    </div>
  );
}

export default App;
