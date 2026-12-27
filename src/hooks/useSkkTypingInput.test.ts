import { describe, it, expect } from "vitest";
import { processSkkKey, type SkkKeyState } from "./useSkkTypingInput";
import type { SkkTypingWord } from "@/data/skkRules";

const makeWord = (keys: Array<{ key: string; shift?: boolean }>): SkkTypingWord => ({
  display: "テスト",
  reading: "て",
  okurigana: "す",
  inputType: "standard",
  keys,
  standardKeyCount: 4,
  hint: "T e S u",
});

const initialState = (): SkkKeyState => ({
  wordIndex: 0,
  keyIndex: 0,
  missCount: 0,
  totalKeys: 0,
});

// 書く: [{key:"k",shift:true},{key:"a"},{key:"k",shift:true},{key:"u"}]
const kakuWord = makeWord([
  { key: "k", shift: true },
  { key: "a" },
  { key: "k", shift: true },
  { key: "u" },
]);

// 憩う: [{key:"i",shift:true},{key:"k"},{key:"p",shift:true}]
const ikouWord = makeWord([
  { key: "i", shift: true },
  { key: "k" },
  { key: "p", shift: true },
]);

describe("processSkkKey", () => {
  it("T-U-01: 正しいキー（shift なし）を入力すると進む", () => {
    const state = { ...initialState(), keyIndex: 1 };
    const result = processSkkKey(state, "a", false, [kakuWord]);
    expect(result.isMiss).toBe(false);
    expect(result.nextState.keyIndex).toBe(2);
    expect(result.wordCompleted).toBe(false);
  });

  it("T-U-02: Shift が期待されているのに Shift なしで入力するとミス", () => {
    const result = processSkkKey(initialState(), "k", false, [kakuWord]);
    expect(result.isMiss).toBe(true);
    expect(result.nextState.keyIndex).toBe(0);
    expect(result.nextState.missCount).toBe(1);
  });

  it("T-U-03: Shift が期待されていないのに Shift 付きで入力するとミス", () => {
    const state = { ...initialState(), keyIndex: 1 };
    const result = processSkkKey(state, "a", true, [kakuWord]);
    expect(result.isMiss).toBe(true);
  });

  it("T-U-04: 全く違うキーを入力するとミス", () => {
    const result = processSkkKey(initialState(), "z", true, [kakuWord]);
    expect(result.isMiss).toBe(true);
  });

  it("T-U-05: 最後のキーを正しく入力すると wordCompleted=true", () => {
    const state = { ...initialState(), keyIndex: 3 };
    const result = processSkkKey(state, "u", false, [kakuWord]);
    expect(result.isMiss).toBe(false);
    expect(result.wordCompleted).toBe(true);
    expect(result.nextState.keyIndex).toBe(0);
    expect(result.nextState.wordIndex).toBe(1);
  });

  it("T-U-06: 最後の単語を完了すると allCompleted=true", () => {
    const state = { ...initialState(), keyIndex: 3 };
    const result = processSkkKey(state, "u", false, [kakuWord]);
    expect(result.allCompleted).toBe(true);
  });

  it("T-U-07: 標準SKK 4キー連続入力シミュレーション（書く）", () => {
    let state = initialState();
    const words = [kakuWord];

    let r = processSkkKey(state, "k", true, words);  // K
    expect(r.isMiss).toBe(false);
    expect(r.wordCompleted).toBe(false);
    state = r.nextState;

    r = processSkkKey(state, "a", false, words);       // a
    expect(r.isMiss).toBe(false);
    state = r.nextState;

    r = processSkkKey(state, "k", true, words);        // K (送りがなトリガー)
    expect(r.isMiss).toBe(false);
    expect(r.wordCompleted).toBe(false);
    state = r.nextState;

    r = processSkkKey(state, "u", false, words);       // u
    expect(r.isMiss).toBe(false);
    expect(r.wordCompleted).toBe(true);
    expect(r.allCompleted).toBe(true);
  });

  it("T-U-08: AZIK okuri 3キー連続入力シミュレーション（憩う）", () => {
    let state = initialState();
    const words = [ikouWord];

    let r = processSkkKey(state, "i", true, words);   // I
    expect(r.isMiss).toBe(false);
    state = r.nextState;

    r = processSkkKey(state, "k", false, words);       // k
    expect(r.isMiss).toBe(false);
    state = r.nextState;

    r = processSkkKey(state, "p", true, words);        // P
    expect(r.isMiss).toBe(false);
    expect(r.wordCompleted).toBe(true);
    expect(r.allCompleted).toBe(true);
  });

  it("T-U-09: e.key が大文字で来ても lowercase 正規化後に正解と一致する", () => {
    // ブラウザによっては e.key="K", e.shiftKey=true で来ることがある
    const result = processSkkKey(initialState(), "K", true, [kakuWord]);
    expect(result.isMiss).toBe(false);
    expect(result.nextState.keyIndex).toBe(1);
  });

  it("words が空の場合は allCompleted を返す", () => {
    const result = processSkkKey(initialState(), "k", true, []);
    expect(result.allCompleted).toBe(true);
  });
});

describe("processSkkKey: sticky shift", () => {
  const words = [makeWord([{ key: "k", shift: true }, { key: "a" }, { key: ";" }])];
  const press = (state: SkkKeyState, key: string, shift = false, sticky = ";") =>
    processSkkKey(state, key, shift, words, sticky);

  it("sticky キーの次の打鍵は Shift 扱いになる（打鍵数には数えない）", () => {
    const pending = press(initialState(), ";").nextState;
    expect(pending.stickyPending).toBe(true);
    const r = press(pending, "k");
    expect(r.isMiss).toBe(false);
    expect(r.nextState).toMatchObject({ keyIndex: 1, totalKeys: 1, stickyPending: false });
  });

  it("通常の Shift も使える", () => {
    expect(press(initialState(), "K", true).isMiss).toBe(false);
  });

  it("2回押しで sticky キー自体を入力できる", () => {
    const state = { ...initialState(), keyIndex: 2 };
    const r = press(press(state, ";").nextState, ";");
    expect(r.isMiss).toBe(false);
    expect(r.wordCompleted).toBe(true);
  });

  it("Shift 不要の位置で使うとミスになり、待ち状態は解除される", () => {
    const state = { ...initialState(), keyIndex: 1 };
    const r = press(press(state, ";").nextState, "a");
    expect(r.isMiss).toBe(true);
    expect(r.nextState.stickyPending).toBe(false);
  });

  it("英字を登録した場合、Shift+その英字は通常の入力になる", () => {
    expect(press(initialState(), "K", true, "k").nextState.keyIndex).toBe(1);
  });
});
