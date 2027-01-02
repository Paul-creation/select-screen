import { DEFAULT_SAY } from '../../lib/mission';
import type { Screen } from './ui';

// 눌러서 바뀐 값 — 화면에서만 기억한다 (저장·전송 없음)
export const INITIAL = {
  mi: 1, on: false, k1: true, k2: true, k3: false, say: DEFAULT_SAY, post: 7, rx: {} as Record<string, boolean>, add: {} as Record<number, [string, string][]>,
  draft: '', si: 0, q: null as number | null, y: 0, mood: 2, filter: '인기', cd: 9,
  d: 11, gv: 0, rr: 0, rv: false, di: 1, dd: false,
};
export type State = typeof INITIAL;
export type Ctx = {
  s: State;
  set: (patch: Partial<State> | ((s: State) => Partial<State>)) => void;
  go: (screen: Screen) => void;
  say: (message: string) => void;
  draw: () => void;
};
