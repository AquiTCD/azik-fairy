import { describe, it, expect } from "vitest";
import { AZIK_DICTIONARY } from "../data/azikRules";
import { flattenSentences, type SkkSentence } from "../data/skkRules";
import stage from "../data/stages/skk-okuri-1.json";
import { IGNORED_KEYS, processSkkKey, type SkkKeyState } from "../hooks/useSkkTypingInput";
import { migrateSettings } from "./settingsMigration";
import type { GameSettings } from "../types/game";
import { applyStickyKeyToDict, getStickyKeyWarnings, toStickyKey } from "./skkStickyKey";

const sentence = (display: string): SkkSentence[] => [
  { text: display, segments: [{ display, segmentType: "hiragana", standardKeyCount: 1 }] },
];
const keysFor = (kana: string, stickyKey: string) =>
  flattenSentences(sentence(kana), AZIK_DICTIONARY, stickyKey)[0].keys.map(k => k.key).join("");

describe("skkStickyKey", () => {
  it("修飾キーや IME 入力中のキーは登録できない", () => {
    expect(toStickyKey("Shift")).toBeNull();
    expect(toStickyKey("Process")).toBeNull();
    expect(toStickyKey("NonConvert")).toBe("nonconvert");
    expect(toStickyKey(";")).toBe(";");
  });

  it("; を登録すると「っ」は l になる", () => {
    expect(applyStickyKeyToDict(AZIK_DICTIONARY, ";")["っ"].azik).toEqual(["l"]);
    expect(keysFor("っ", ";")).toBe("l");
    expect(keysFor("っ", "")).toBe(";");
  });

  it("重ならない打ち方があるかなは、そちらを出題する", () => {
    expect(keysFor("ん", "q")).not.toContain("q");
  });

  it("重なるキーには警告を出し、重ならないキーには出さない", () => {
    expect(getStickyKeyWarnings(";", AZIK_DICTIONARY).join()).toContain("「っ」");
    expect(getStickyKeyWarnings("q", AZIK_DICTIONARY).join()).toContain("カタカナ");
    expect(getStickyKeyWarnings("nonconvert", AZIK_DICTIONARY)).toEqual([]);
    expect(getStickyKeyWarnings("", AZIK_DICTIONARY)).toEqual([]);
  });
});

describe("skkStickyKey: 完走と端のケース", () => {
  const candidates = [
    ..."abcdefghijklmnopqrstuvwxyz0123456789 !\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~",
    "enter", "backspace", "delete", "nonconvert", "convert",
  ];
  const sentences = [...(stage.sentences as SkkSentence[]), ...sentence("がっこー"), ...sentence("きり")];

  it.each(candidates)("「%s」を登録しても、実 Shift なしで完走できる", sticky => {
    const words = flattenSentences(sentences, AZIK_DICTIONARY, sticky);
    let state: SkkKeyState = { wordIndex: 0, keyIndex: 0, missCount: 0, totalKeys: 0 };
    const press = (key: string) => { state = processSkkKey(state, key, false, words, sticky).nextState; };
    for (const word of words) {
      for (const expected of word.keys) {
        if (expected.shift || expected.key === sticky) press(sticky);
        press(expected.key);
      }
    }
    expect(state.missCount).toBe(0);
    expect(state.wordIndex).toBe(words.length);
  });

  it("ゲームが無視するキーは登録できない", () => {
    for (const key of IGNORED_KEYS) expect(toStickyKey(key)).toBeNull();
  });

  it("「っ」の移動先が使えないときは、別のキーに移す", () => {
    const withN = { ...AZIK_DICTIONARY, "ん": { normal: ["nn"], azik: ["l"] } };
    expect(applyStickyKeyToDict(withN, ";")["っ"].azik).toEqual(["xtu"]);
    const withL = { ...AZIK_DICTIONARY, "っ": { normal: ["xtu"], azik: ["l"] } };
    expect(applyStickyKeyToDict(withL, "l")["っ"].azik).toEqual(["xtu"]);
  });

  it("句読点と「っ」の移動先にも警告を出す", () => {
    expect(getStickyKeyWarnings(",", AZIK_DICTIONARY).join()).toContain("読点");
    expect(getStickyKeyWarnings(";", AZIK_DICTIONARY).join()).toContain("英数モード");
  });

  it("打ち方が変わった語は、ヒントもキー列に合わせる", () => {
    for (const word of flattenSentences(stage.sentences as SkkSentence[], AZIK_DICTIONARY, "l")) {
      if (word.display === "本") expect(word.hint.toLowerCase()).not.toContain("l");
    }
  });

  it("Shift 不要の記号は、実 Shift の有無を問わない（US の「:」）", () => {
    const words = flattenSentences(sentence("ー"), AZIK_DICTIONARY, "-");
    const r = processSkkKey({ wordIndex: 0, keyIndex: 0, missCount: 0, totalKeys: 0 }, ":", true, words, "-");
    expect(r.isMiss).toBe(false);
  });

  it("保存された不正な値は直す", () => {
    const migrate = (skkStickyKey: unknown) =>
      migrateSettings({ skkStickyKey }, { skkStickyKey: "" } as GameSettings).skkStickyKey;
    expect([null, 1, {}, "shift", "K", ";"].map(migrate)).toEqual(["", "", "", "", "k", ";"]);
  });
});
