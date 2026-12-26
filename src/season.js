// PAPS 재측정 시즌 · 미래의 나에게 쪽지 · 튼튼 앨범 계산 (고도화 Phase 7). 화면 코드 없음.
// 보상은 등급이 아니라 '오른 종목 수'로만. 등급이 떨어져도 벌칙 없음. 키·몸무게·골격근량은 여기에 남기지 않는다.
import { SEASON_COIN, SEASON_REWARDS, CAPSULE_MAX } from './config/game.js';
import { MOBS } from './config/spots.js';
import { addDay, dayGroups, dayNumber, dayStreak, dexEntries, grantItem, GROUP_KEYS, STAT_KEYS, stageOf } from './game.js';

/** PE LOG 코드로 넣은 기록을 측정일 순서로 (예전 코드를 나중에 넣어도 순서가 맞게) */
const byDate = log => log.filter(x => x.code).sort((a, b) => a.date.localeCompare(b.date));
const pick = g => Object.fromEntries(STAT_KEYS.map(k => [k, Number(g[k]) || null]));
/** 등급 기록이 없는 예전 저장: 처음 능력치에서 등급을 되돌림 (근력은 골격근량이 섞였을 수 있어 빈칸) */
function firstFromBase(pet) {
  const back = v => { const g = 6 - (v - 10) / 16; return Number.isInteger(g) && g >= 1 && g <= 5 ? g : null; };
  return { date: pet.born, grades: { cardio: back(pet.base.cardio), strength: null, flex: back(pet.base.flex), power: back(pet.base.power) }, code: false };
}
/** 알 받을 때 첫 등급. date: PE LOG 코드의 측정일, 직접 넣었으면 그날 */
export function startPaps(S, grades, date, code = false) { S.paps = [{ date, grades: pick(grades), code }]; }

/**
 * 다시 잰 등급 적기 (능력치를 바꾸는 remeasure() 보다 먼저 부름).
 * 보상은 PE LOG 코드로 넣었고 지난 기록보다 나중에 잰 것일 때만 — 손으로 고친 등급은 기록만 남긴다.
 * 결과 {season: 보상 대상인가, up:[오른 종목], down:[내려간 종목], title, coin, item}
 */
export function recordPaps(S, grades, date, code = false) {
  const log = S.paps || (S.paps = [firstFromBase(S.pet)]);
  const prev = byDate(log).at(-1) || log[0], now = pick(grades);
  const none = { season: false, up: [], down: [], title: null, coin: 0, item: null };
  if (code && log.some(x => x.code && x.date === date)) return none; // 같은 코드를 또 넣음
  log.push({ date, grades: now, code });
  if (!code || date <= prev.date) return none;
  const both = STAT_KEYS.filter(k => prev.grades[k] && now[k]);
  const up = both.filter(k => now[k] < prev.grades[k]), down = both.filter(k => now[k] > prev.grades[k]);
  const R = SEASON_REWARDS[up.length - 1];
  if (!R) return { ...none, season: true, down };
  const coin = SEASON_COIN * up.length;
  S.coins = (S.coins || 0) + coin;
  S.titles = [...new Set([...(S.titles || []), R.title])];
  return { season: true, up, down, title: R.title, coin, item: grantItem(S, R.item) ? R.item : null };
}

/* ---------- 미래의 나에게 ---------- */
export const sealedNote = S => (S.capsules || []).find(c => !c.opened) || null;
export const openedNotes = S => (S.capsules || []).filter(c => c.opened);
/** 쪽지 넣기. 아직 안 열린 쪽지가 있으면 새 글로 바꿈 */
export function sealNote(S, day, text) {
  const t = String(text || '').trim().slice(0, CAPSULE_MAX);
  if (!t) return false;
  S.capsules = [...openedNotes(S), { text: t, made: day }];
  return true;
}
/** PAPS 를 다시 넣는 날 열기 (쓴 날 바로는 안 열림). 열린 쪽지 또는 null */
export function openNote(S, day) {
  const c = sealedNote(S);
  if (!c || c.made >= day) return null;
  c.opened = day;
  return c;
}

/* ---------- 튼튼 앨범 ---------- */
export function albumOf(S, today) {
  const logs = Object.values(S.logs), min = {};
  logs.forEach(L => L.ex.forEach(e => { min[e.kind] = (min[e.kind] || 0) + e.min; }));
  const top = Object.entries(min).sort((a, b) => b[1] - a[1])[0];
  let best = 0;
  for (let d = S.pet.born; d <= today; d = addDay(d, 1)) best = Math.max(best, dayStreak(S, d));
  const paps = S.paps || [firstFromBase(S.pet)], byCode = byDate(paps), all = dexEntries();
  return {
    days: dayNumber(S, today), stage: stageOf(S.pet.xp), best,
    first: byCode[0] || paps[0], last: byCode.at(-1) || paps.at(-1),
    top: top ? { kind: top[0], min: top[1] } : null,
    rainbow: logs.filter(L => dayGroups(L).size === GROUP_KEYS.length).length,
    dex: [all.filter(e => (S.dex || []).includes(e.key)).length, all.length],
    mobs: [(S.mobs || []).filter(id => MOBS[id]).length, Object.keys(MOBS).length],
    titles: S.titles || [],
  };
}
