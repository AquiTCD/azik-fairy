// SKK sticky shift: 登録したキーを押すと、次の1打を Shift 扱いにする。
import type { AzikMapping } from "../data/azikRules";

/** 空文字 = sticky shift を使わない。それ以外は KeyboardEvent.key を小文字化した値 */
export type StickyKey = string;

/** 修飾キー、ゲームが無視するキー、ブラウザで安定して取得できないキーは登録できない */
const UNUSABLE_KEYS = new Set([
  "shift", "control", "alt", "altgraph", "meta", "capslock", "tab", "escape",
  "arrowup", "arrowdown", "arrowleft", "arrowright",
  "f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8", "f9", "f10", "f11", "f12",
  "process", "dead", "unidentified", "eisu", "kanamode", "kanjimode", "zenkakuhankaku", "hankaku", "zenkaku",
]);

export function toStickyKey(eventKey: string): StickyKey | null {
  const key = eventKey.toLowerCase();
  return UNUSABLE_KEYS.has(key) ? null : key;
}

const KEY_LABELS: Record<string, string> = {
  " ": "Space",
  nonconvert: "無変換",
  convert: "変換",
  enter: "Enter",
  backspace: "Backspace",
};

export function stickyKeyLabel(key: StickyKey): string {
  return KEY_LABELS[key] ?? (key.length === 1 ? key.toUpperCase() : key);
}

/** 「っ」の移動先の候補（先頭から順に、空いているものを使う） */
const SOKUON_FALLBACKS = ["l", "xtu", "ltu"];

/** sticky キーが「っ」の打鍵と重なる場合は、「っ」を別のキーに移した辞書を返す */
export function applyStickyKeyToDict(
  dict: Record<string, AzikMapping>,
  stickyKey: StickyKey,
): Record<string, AzikMapping> {
  const sokuon = dict["っ"];
  if (!stickyKey || !sokuon?.azik.some(seq => seq.includes(stickyKey))) return dict;
  let azik = sokuon.azik.filter(seq => !seq.includes(stickyKey));
  if (azik.length === 0) {
    const taken = new Set(
      Object.entries(dict).filter(([kana]) => kana !== "っ").flatMap(([, m]) => m.azik),
    );
    const fallback = SOKUON_FALLBACKS.find(seq => !seq.includes(stickyKey) && !taken.has(seq));
    if (!fallback) return dict;
    azik = [fallback];
  }
  return { ...dict, "っ": { ...sokuon, azik } };
}

/** 実際の SKK や日本語入力で、別の用途があるキー */
const KEY_USAGES: Record<string, string> = {
  l: "英数モードへの切り替え",
  q: "カタカナへの切り替え",
  x: "前の候補に戻る",
  "/": "abbrev モード",
  ">": "接頭辞・接尾辞の入力",
  "@": "日付の入力",
  ",": "読点（、）の入力",
  ".": "句点（。）の入力",
  "[": "かぎ括弧の入力",
  "]": "かぎ括弧の入力",
  " ": "変換",
  enter: "確定",
  backspace: "文字の削除",
  ...Object.fromEntries([..."0123456789"].map(n => [n, "数字の入力"])),
};

/** 登録キーが他の入力と重なる場合の警告文を返す */
export function getStickyKeyWarnings(
  stickyKey: StickyKey,
  dict: Record<string, AzikMapping>,
): string[] {
  if (!stickyKey) return [];
  const warnings: string[] = [];
  const adjusted = applyStickyKeyToDict(dict, stickyKey);

  if (adjusted !== dict) {
    const moved = adjusted["っ"].azik[0];
    warnings.push(`「っ」の AZIK キーと重なるため、SKK モードでは「っ」を「${moved.toUpperCase()}」で入力します。`);
    if (KEY_USAGES[moved]) {
      warnings.push(`「っ」の移動先「${moved.toUpperCase()}」は、実際の SKK では「${KEY_USAGES[moved]}」に使うキーです。`);
    }
  }

  const overlapped = Object.entries(adjusted).filter(([, m]) => m.azik.some(seq => seq.includes(stickyKey)));
  if (overlapped.length > 0) {
    const examples = overlapped.slice(0, 5).map(([kana]) => kana).join("・");
    warnings.push(
      `かな入力と重なります（${examples}${overlapped.length > 5 ? ` など ${overlapped.length} 件` : ""}）。` +
      `重なりの少ない打ち方を出題し、避けられない場合は2回押しでこのキー自体を入力します。`,
    );
  }

  const usage = KEY_USAGES[stickyKey];
  if (usage) {
    warnings.push(`実際の SKK や日本語入力では「${usage}」に使うキーです。`);
  }
  return warnings;
}
