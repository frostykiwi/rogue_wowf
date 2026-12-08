import React, { useState } from 'react';
import JSZip from 'jszip';
import { Check, Copy, Download, FileCode2, FolderOpen, Terminal } from 'lucide-react';
import { ADDON_FILES } from '../addon/wowfAddonFiles';

export const AddonCodeExporter: React.FC = () => {
  const [selectedPath, setSelectedPath] = useState<string>(ADDON_FILES[0].path);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const selectedFile = ADDON_FILES.find((f) => f.path === selectedPath) ?? ADDON_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      const zip = new JSZip();
      for (const file of ADDON_FILES) {
        zip.file(file.path, file.content);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'RogueWoWF.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-4 space-y-4">
        <div className="wow-panel wow-bevel rounded-lg p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-amber-300 font-semibold">
              <FolderOpen className="w-4 h-4" />
              <span>RogueWoWF AddOn Package</span>
            </div>
            <span className="text-xs text-stone-400 font-mono">v5.4.4-wowf</span>
          </div>
          <p className="text-xs text-stone-300 leading-relaxed mb-4">
            Complete World of Warcraft Forever (Interface 11200 / Classic Lua) port of Rogue 5.4.4. Extract into{' '}
            <code className="text-amber-300 bg-black/50 px-1 py-0.5 rounded">Interface/AddOns/RogueWoWF/</code> and type{' '}
            <code className="text-amber-300 bg-black/50 px-1 py-0.5 rounded">/rogue</code> in-game.
          </p>
          <button
            onClick={handleDownloadZip}
            disabled={downloading}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-b from-amber-600 to-amber-800 hover:from-amber-500 hover:to-amber-700 border border-amber-400/60 text-stone-950 font-bold text-sm py-2.5 px-4 rounded shadow transition cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? 'Packaging RogueWoWF.zip...' : 'Download RogueWoWF.zip'}</span>
          </button>
        </div>

        <div className="wow-panel rounded-lg p-3 space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-400/90 px-2 pb-1">
            AddOn Files ({ADDON_FILES.length})
          </div>
          {ADDON_FILES.map((file) => {
            const active = file.path === selectedFile.path;
            const lines = file.content.split('\n').length;
            return (
              <button
                key={file.path}
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left px-3 py-2 rounded border transition cursor-pointer ${
                  active
                    ? 'bg-amber-950/60 border-amber-500/70 text-amber-200'
                    : 'bg-black/25 border-transparent hover:border-stone-700 text-stone-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-mono text-xs font-semibold">
                    <FileCode2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    {file.name}
                  </span>
                  <span className="text-[11px] text-stone-400 font-mono">{lines}L</span>
                </div>
                <p className="text-[11px] text-stone-400 mt-0.5 line-clamp-1">{file.description}</p>
              </button>
            );
          })}
        </div>

        <div className="wow-panel rounded-lg p-4 space-y-2 text-xs text-stone-300">
          <div className="flex items-center gap-2 text-amber-300 font-semibold">
            <Terminal className="w-4 h-4" />
            <span>Slash Commands & SavedVariables</span>
          </div>
          <ul className="space-y-1.5 font-mono text-[11px] text-stone-300">
            <li><span className="text-amber-300">/rogue</span> — Toggle RogueWoWF frame</li>
            <li><span className="text-amber-300">/rogue new</span> — Start a fresh dungeon run</li>
            <li><span className="text-amber-300">/roguewowf reset</span> — Reset active run</li>
            <li><span className="text-stone-400">RogueWoWFDB</span> — Account Hall of Fame</li>
            <li><span className="text-stone-400">RogueWoWFCharDB</span> — Per-character auto-save</li>
          </ul>
        </div>
      </div>

      <div className="lg:col-span-8 wow-panel wow-bevel rounded-lg flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-amber-900/50 bg-black/40">
          <div>
            <div className="font-mono text-sm font-semibold text-amber-200">{selectedFile.path}</div>
            <div className="text-xs text-stone-400">{selectedFile.description}</div>
          </div>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-amber-700/60 bg-stone-900 hover:bg-stone-800 text-xs text-amber-200 transition cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy File'}</span>
          </button>
        </div>
        <pre className="p-4 text-xs font-mono leading-relaxed text-stone-200 overflow-auto max-h-[640px] bg-[#0b0a09]">
          <code>{selectedFile.content}</code>
        </pre>
      </div>
    </div>
  );
};
