import { describe, it, expect } from "vitest";
import { AZIK_DICTIONARY } from "../data/azikRules";
import { flattenSentences, type SkkSentence } from "../data/skkRules";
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
