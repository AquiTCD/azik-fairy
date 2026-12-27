import { SoundThemeName } from "@/hooks/useAzikSound";
import { CommentId } from "@/data/resultComments";

export type RankType = "PERFECT" | "A" | "B" | "C";

export interface GameStats {
  time: number;
  wpm: number;
  accuracy: number;
  totalKeys: number;
  missCount: number;
  azikRatio: number;
  rank: RankType;
  comment: CommentId;
  savedKeys: number;
  keyHeatmap: Record<string, { miss: number; attempt: number }>;
}

export type UiTheme = "default" | "simple";

export interface GameSettings {
  isTraining: boolean;
  isFullTraining: boolean;
  showGuide: boolean;
  showTable: boolean;
  keyboardLayout: "US" | "JIS";
  soundTheme: SoundThemeName;
  soundVolume: number;
  wordsPerSession: number;
  ghostRaceEnabled: boolean;
  theme: UiTheme;
  /** "simple" テーマの音量バックアップ。soundVolume とのスワップは themeVolumeGroup.ts を参照。 */
  simpleSoundVolume: number;
  /** SKK モードの sticky shift キー。空文字は未使用。 */
  skkStickyKey: string;
}

export interface StageProgress {
  stars: number;
  bestWpm: number;
  bestAccuracy: number;
  bestTime: number;
}

export interface WeaknessStat {
  missCount: number;
  attemptCount: number;
  missType: {
    strict: number;
    typo: number;
    slow: number;
  };
  lastMissDate: string;
}

export interface DailySession {
  date: string;
  bestWpm: number;
  avgAccuracy: number;
  avgAzikRatio: number;
}

export interface TimeAttackBest {
  wpm: number;
  accuracy: number;
  date: string;
}

export interface UserProgress {
  stageProgress: Record<string, StageProgress>;
  totalKeysTyped: number;
  lastPlayDate: string;
  streak: number;
  seenStageIntros: string[];
  weaknessStats: Record<string, WeaknessStat>;
  sessionHistory: DailySession[];
  timeAttackBest: TimeAttackBest | null;
}

export type GameState =
  | "TITLE"
  | "MODE_SELECT"
  | "STAGE_SELECT"
  | "STAGE_INTRO"
  | "PLAYING"
  | "RESULT"
  | "SETTINGS"
  | "HELP"
  | "STATS"
  | "TIME_ATTACK";
