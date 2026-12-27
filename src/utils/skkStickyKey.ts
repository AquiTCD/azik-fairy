// SKK sticky shift: 登録したキーを押すと、次の1打を Shift 扱いにする。
import type { AzikMapping } from "../data/azikRules";

/** 空文字 = sticky shift を使わない。それ以外は KeyboardEvent.key を小文字化した値 */
export type StickyKey = string;

/** 修飾キーや、ブラウザで押下を安定して取得できないキーは登録できない */
const UNUSABLE_KEYS = new Set([
  "shift", "control", "alt", "altgraph", "meta", "capslock", "tab", "escape",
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

/** sticky キーが「っ」の打鍵と重なる場合は、「っ」を l に移した辞書を返す */
export function applyStickyKeyToDict(
  dict: Record<string, AzikMapping>,
  stickyKey: StickyKey,
): Record<string, AzikMapping> {
  const sokuon = dict["っ"];
  if (!stickyKey || !sokuon?.azik.some(seq => seq.includes(stickyKey))) return dict;
  const rest = sokuon.azik.filter(seq => !seq.includes(stickyKey));
  return { ...dict, "っ": { ...sokuon, azik: rest.length > 0 ? rest : ["l"] } };
}

/** 実際の SKK で別の機能を持つキー */
const SKK_FUNCTIONS: Record<string, string> = {
  l: "英数モードへの切り替え",
  q: "カタカナへの切り替え",
  x: "前の候補に戻る",
  "/": "abbrev モード",
  ">": "接頭辞・接尾辞の入力",
  " ": "変換",
  enter: "確定",
  backspace: "文字の削除",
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
    warnings.push(`「っ」の AZIK キーと重なるため、SKK モードでは「っ」を「${adjusted["っ"].azik[0].toUpperCase()}」で入力します。`);
  }

  const overlapped = Object.entries(adjusted).filter(([, m]) => m.azik.some(seq => seq.includes(stickyKey)));
  if (overlapped.length > 0) {
    const examples = overlapped.slice(0, 5).map(([kana]) => kana).join("・");
    warnings.push(
      `かな入力と重なります（${examples}${overlapped.length > 5 ? ` など ${overlapped.length} 件` : ""}）。` +
      `別の打ち方があればそちらを出題し、なければ2回押しでこのキー自体を入力します。`,
    );
  }

  const skkFunction = SKK_FUNCTIONS[stickyKey];
  if (skkFunction) {
    warnings.push(`実際の SKK では「${skkFunction}」に使うキーです。`);
  }
  return warnings;
}
