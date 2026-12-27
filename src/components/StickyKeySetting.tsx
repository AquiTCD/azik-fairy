"use client";

import React, { useRef, useState } from "react";
import type { AzikMapping } from "@/data/azikRules";
import { getStickyKeyWarnings, stickyKeyLabel, toStickyKey } from "@/utils/skkStickyKey";

interface StickyKeySettingProps {
  stickyKey: string;
  dict: Record<string, AzikMapping>;
  onChange: (stickyKey: string) => void;
}

export default function StickyKeySetting({ stickyKey, dict, onChange }: StickyKeySettingProps) {
  const [capturing, setCapturing] = useState(false);
  const [rejected, setRejected] = useState(false);

  // 登録に使った Space の keyup で、ボタンがもう一度押されないようにする
  const swallowKeyUp = useRef(false);

  const stopCapture = () => {
    setCapturing(false);
    setRejected(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!capturing) return;
    // Tab はフォーカス移動に使えるよう、そのまま通して登録を中止する
    if (e.key === "Tab") {
      stopCapture();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    // ボタンを押した Enter などのリピートは登録しない
    if (e.repeat) return;
    swallowKeyUp.current = true;
    if (e.key === "Escape") {
      stopCapture();
      return;
    }
    if (["Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock"].includes(e.key)) return;
    const key = e.ctrlKey || e.metaKey || e.altKey ? null : toStickyKey(e.key);
    setRejected(key === null);
    if (key === null) return;
    onChange(key);
    setCapturing(false);
  };

  const warnings = getStickyKeyWarnings(stickyKey, dict);

  return (
    <div className="flex flex-col gap-2 p-4 bg-zinc-800 border border-zinc-700 rounded">
      <div className="flex justify-between items-center gap-4">
        <span className="font-bold text-sm tracking-wider text-purple-200">STICKY SHIFT KEY:</span>
        <div className="flex items-center gap-2">
          <button
            // Safari はクリックでボタンにフォーカスしないので、明示的に当てる
            onClick={e => { e.currentTarget.focus(); setCapturing(true); setRejected(false); }}
            onKeyDown={handleKeyDown}
            onKeyUp={e => {
              if (swallowKeyUp.current) e.preventDefault();
              swallowKeyUp.current = false;
            }}
            onBlur={stopCapture}
            className={`min-w-24 px-3 py-1.5 text-xs font-pixel font-bold border-2 cursor-pointer ${capturing
              ? "bg-yellow-500 text-black border-yellow-500"
              : "bg-zinc-700 text-green-400 border-green-500 hover:bg-green-900"
              }`}
          >
            {capturing ? "キーを押して…" : stickyKey ? stickyKeyLabel(stickyKey) : "OFF"}
          </button>
          {stickyKey && (
            <button
              onClick={() => onChange("")}
              className="px-3 py-1.5 text-xs font-pixel font-bold border-2 bg-zinc-900 border-zinc-600 text-zinc-400 hover:text-white cursor-pointer"
            >
              解除
            </button>
          )}
        </div>
      </div>
      <p className="text-[10px] md:text-xs opacity-75 font-sans leading-relaxed">
        SKK モードで、このキーを押すと次のキーが Shift 扱いになります。ボタンを押してから、使いたいキーを押して登録します（Esc で中止）。このキーの打鍵は、打鍵数や WPM に含めません。
      </p>
      {rejected && (
        <p role="alert" className="text-xs text-red-400">そのキーは登録できません。IME をオフにして、修飾キー以外を押してください。</p>
      )}
      {warnings.map(w => (
        <p key={w} role="alert" className="text-xs text-yellow-300 font-sans leading-relaxed">⚠ {w}</p>
      ))}
    </div>
  );
}
