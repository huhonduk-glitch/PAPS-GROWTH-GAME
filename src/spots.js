// 튼튼 스팟 계산: 몹이 나타날 곳, 학교 영역, 열리는 시간, 학교 안 확인. 화면·카메라·위치 읽기 코드 없음.
import {
  SPOTS, MOBS, WEEKLY_BOSSES, OPEN_TIMES, HOLIDAY_SPOTS, HOLIDAYS, AREA_MAX_ERROR_M, NEAR_MAX_M, TRUST_ERROR_M, WILD, WILD_MAX_WAVES, BODY_MISSIONS, BODY_PICK, BODY_AT,
  SPOT_REWARD, SPOT_DAILY_XP_MAX, SPOT_EASY_STAT, MAX_WALK_SPEED_KMH, WALK_LAP_SHARE, WALK_GOAL_M, WALK_DEFAULT_M,
} from './config/spots.js';
import { addXp, clamp, dayLog, dayRnd, daysBetween, fromMin, isBalanced, weekId } from './game.js';

/* ---------- 학교 영역 · 학교 QR ----------
 * 저장소와 앱 주소가 공개라 좌표를 파일에 넣지 않고 '학교 QR' 글자로만 옮긴다.
 * 글자: TTS1:s<점들>_f<점들>_x<점들>… (s 학교 · f 운동장 · x 제외할 곳)
 * 점: 위도·경도 × 10만을 36진수로. 첫 점만 그대로, 나머지는 앞 점과의 차이 (f·x 의 첫 점은 학교 첫 점과의 차이) */
const SCALE = 1e5; // 소수 다섯째 자리 = 약 1m
const MAX_POINTS = 200;
export const AREA_KINDS = { school: '학교 전체', field: '운동장', exclude: '제외할 곳 (주차장 등)' };
/** 등록 도구의 모양. exclude 만 여러 개일 수 있음 */
export const emptyAreas = () => ({ school: [[]], field: [[]], exclude: [[]] });
export const addPoint = (areas, kind, lat, lng) => { areas[kind].at(-1).push([+lat.toFixed(5), +lng.toFixed(5)]); };

/** {code, short}. 점이 3개 미만인 영역은 다각형이 안 되므로 빼고 short 로 알림. 학교 전체가 없으면 code 는 '' */
export function makeSchoolCode(areas) {
  const short = Object.keys(AREA_KINDS).filter(k => areas[k].some(p => p.length > 0 && p.length < 3));
  if (areas.school[0].length < 3) return { code: '', short };
  const origin = areas.school[0][0];
  const poly = (letter, pts, from) => {
    let prev = from.map(v => Math.round(v * SCALE));
    return letter + pts.flatMap(p => { const q = p.map(v => Math.round(v * SCALE)), d = [q[0] - prev[0], q[1] - prev[1]]; prev = q; return d.map(n => n.toString(36)); }).join('.');
  };
  const parts = [poly('s', areas.school[0], [0, 0])];
  [['f', areas.field], ['x', areas.exclude]].forEach(([l, list]) => list.filter(p => p.length >= 3).forEach(p => parts.push(poly(l, p, origin))));
  return { code: `TTS1:${parts.join('_')}`, short };
}

/** 학교 QR 글자 → {school, field|null, exclude:[…]}. 잘못된 글자는 null */
export function readSchoolCode(text) {
  const m = /^TTS1:([sfx.\-_0-9a-z]+)$/.exec(String(text || '').trim());
  if (!m) return null;
  const out = { school: null, field: null, exclude: [] };
  let origin = [0, 0], total = 0;
  for (const part of m[1].split('_')) {
    const nums = part.slice(1).split('.');
    if (nums.length < 6 || nums.length % 2 || !nums.every(n => /^-?[0-9a-z]{1,7}$/.test(n))) return null;
    if ((total += nums.length / 2) > MAX_POINTS) return null;
    const pts = []; let [la, ln] = part[0] === 's' ? [0, 0] : origin;
    for (let i = 0; i < nums.length; i += 2) {
      la += parseInt(nums[i], 36); ln += parseInt(nums[i + 1], 36);
      if (Math.abs(la) > 90 * SCALE || Math.abs(ln) > 180 * SCALE) return null;
      pts.push([la / SCALE, ln / SCALE]);
    }
    if (part[0] === 's' && !out.school) { out.school = pts; origin = pts[0].map(v => Math.round(v * SCALE)); }
    else if (!out.school) return null;
    else if (part[0] === 'f' && !out.field) out.field = pts;
    else if (part[0] === 'x') out.exclude.push(pts);
    else return null;
  }
  return out;
}

/* ---------- 학교 안 확인 ---------- */
const M_PER_DEG = 111320;
/** 두 점 사이 거리(m). 학교 크기에서는 평면으로 봐도 됨 */
const metersBetween = ([a, b], [c, d]) => Math.hypot((c - a) * M_PER_DEG, (d - b) * M_PER_DEG * Math.cos(a * Math.PI / 180));
/** 점에서 다각형까지 거리(m). 안이면 0 */
export function distanceTo(poly, [lat, lng]) {
  const ky = M_PER_DEG, kx = ky * Math.cos(lat * Math.PI / 180);
  const P = poly.map(([a, b]) => [(b - lng) * kx, (a - lat) * ky]);
  let inside = false, best = Infinity;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [x1, y1] = P[j], [x2, y2] = P[i], dx = x2 - x1, dy = y2 - y1;
    if ((y1 > 0) !== (y2 > 0) && 0 < x1 - y1 * dx / dy) inside = !inside;
    const t = Math.max(0, Math.min(1, -(x1 * dx + y1 * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x1 + t * dx, y1 + t * dy));
  }
  return inside ? 0 : best;
}
/**
 * 지금 자리 판단: 'in' | 'out' | 'exclude'(주차장 등) | 'unknown'(위치를 못 읽었거나 너무 부정확 → 그냥 엶)
 * pos: {lat, lng, accuracy(m)} 또는 null. 건물 안은 오차가 크므로 경계 가까이는 안으로 봐 준다
 */
export function placeCheck(area, pos) {
  if (!pos || !(pos.accuracy <= TRUST_ERROR_M)) return 'unknown';
  const at = [pos.lat, pos.lng];
  if (pos.accuracy <= AREA_MAX_ERROR_M && area.exclude.some(p => distanceTo(p, at) === 0)) return 'exclude';
  return distanceTo(area.school, at) <= Math.min(NEAR_MAX_M, Math.max(AREA_MAX_ERROR_M, pos.accuracy)) ? 'in' : 'out';
}

/* ---------- 열리는 시간 ---------- */
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const isHoliday = (day, holidays) => [0, 6].includes(new Date(`${day}T00:00`).getDay()) || holidays.some(([a, b]) => a <= day && day <= (b || a));
/** 그날 이 스팟이 열리는 시간들 [['12:50','13:40'], …]. 안 여는 날이면 [] */
export function spotTimes(spot, day, { times = OPEN_TIMES, holidays = HOLIDAYS, rule = null } = {}) {
  if (rule && !rule.spots.includes(spot.id)) return [];
  if (rule && rule.end) return [[fromMin(rule.start), fromMin(rule.end)]];
  const names = isHoliday(day, holidays) ? (HOLIDAY_SPOTS.includes(spot.id) ? ['holiday'] : []) : spot.open;
  return names.flatMap(n => times[n]).sort((a, b) => mins(a[0]) - mins(b[0]));
}
/** min: 지금 시각(분) */
export const isOpen = (spot, day, min, opt) => spotTimes(spot, day, opt).some(([a, b]) => mins(a) <= min && min < mins(b));
/** 시각을 하나라도 채웠나 — 안 채웠으면 학생 화면에 스팟 버튼을 보이지 않는다 */
export const spotsReady = (times = OPEN_TIMES) => Object.values(times).some(t => t.length > 0);

/* ---------- 오늘 만나는 몹 · 물리치기 ---------- */
export const spotOf = id => SPOTS.find(s => s.id === id) || null;
const FIRST_MONDAY = '2026-01-05';
/** 그날 그 스팟의 {mobId, mob, stat, missions}. 체육관은 주마다 다른 보스 */
export function encounter(spot, day) {
  if (!spot.boss) return { mobId: spot.mob, mob: MOBS[spot.mob], stat: spot.stat, missions: spot.missions };
  const n = WEEKLY_BOSSES.length, week = Math.round(daysBetween(FIRST_MONDAY, weekId(day)) / 7);
  const b = WEEKLY_BOSSES[((week % n) + n) % n];
  return { mobId: b.mob, mob: MOBS[b.mob], stat: b.stat, missions: [b.mission] };
}
/** 이 학생이 오늘 그 스팟에서 고를 수 있는 미션들: 장소 미션 + 맨몸운동 BODY_PICK 개 (다시 열어도 그대로, 서로 다른 체력) */
export function missionsFor(S, spot, day) {
  const { stat, missions } = encounter(spot, day), rnd = dayRnd(`${day}|${S.luck || 0}|${spot.id}|body`);
  let pool = BODY_MISSIONS.filter(m => (BODY_AT[spot.id] || []).includes(m.at));
  const body = [];
  while (body.length < BODY_PICK && pool.length) {
    const m = pool[Math.floor(rnd() * pool.length)]; body.push(m);
    pool = pool.filter(x => x.stat !== m.stat);
  }
  return [...missions.map(m => ({ ...m, stat })), ...body];
}
/** 미션 글에서 재야 할 시간을 읽음: {sec, sets, both(양쪽)} 또는 null(횟수 미션). 예 '양쪽 20초씩' → 20초 두 번, '10초 버티기 3번' → 10초 세 번 */
export function missionTime(text) {
  const m = /(\d+)(초|분)/.exec(text);
  if (!m) return null;
  const both = text.includes('양쪽'), n = /\d+(?:초|분)(?:씩| 버티기) (\d+)번/.exec(text);
  return { sec: m[1] * (m[2] === '분' ? 60 : 1), sets: both ? 2 : n ? Number(n[1]) : 1, both };
}
/** 능력치가 높으면 짧은 미션. 보상은 같다 */
export const isEasy = (S, m) => !!m.easy && (S.pet.stats[m.stat] || 0) >= SPOT_EASY_STAT;

export const openedToday = (S, day) => ((S.logs[day] || {}).spots || []);
export const beatenToday = (S, day) => ((S.logs[day] || {}).beaten || []);
/** 오늘 이 스팟을 열었다는 사실만 남김 (시각·위치는 남기지 않음). 이미 열었으면 false */
export function openSpot(S, day, id) {
  if (openedToday(S, day).includes(id)) return false;
  const L = dayLog(S, day); L.spots = [...(L.spots || []), id];
  return true;
}
/* ---------- 몹이 나타나는 곳 ---------- */
/**
 * 지금 몹이 나타난 스팟 id 들. S.luck(학생마다 다른 수)로 그날의 장소 차례를 섞고, regen 분마다 다음 count 곳으로 옮겨 간다.
 * 그래서 학생이 한곳에 몰리지 않고, 앱을 다시 열어도 그대로고, 누구나 차례로 모든 장소를 만난다. 오늘 이미 만난 곳은 뺀다.
 * waves 가 2 이상이면 팀을 나눠 번갈아 나온다. demo: 여는 시간을 보지 않음
 */
export function wildSpots(S, day, min, { demo = false, ...opt } = {}) {
  const R = { ...WILD, ...opt.rule }, luck = S.luck || 0;
  const turn = p => { // 오늘 몇 번째 출현인가. 안 여는 때면 null
    if (demo) return opt.rule && !opt.rule.spots.includes(p.id) ? null : Math.floor(min / (R.regen || 10));
    const list = spotTimes(p, day, opt).map(t => t.map(mins)), i = list.findIndex(([a, b]) => a <= min && min < b);
    if (i < 0 || !R.regen) return i < 0 ? null : i;
    return list.slice(0, i).reduce((n, [a, b]) => n + Math.ceil((b - a) / R.regen), 0) + Math.floor((min - list[i][0]) / R.regen);
  };
  const all = SPOTS.map(p => ({ id: p.id, k: turn(p), r: dayRnd(`${day}|${luck}|${p.id}`)() })).filter(x => x.k !== null).sort((a, b) => a.r - b.r);
  const n = all.length;
  return all.filter(({ k }, j) => {
    if ((k + luck) % R.waves) return false;
    const from = Math.floor((k + luck) / R.waves) * R.count % n;
    return R.fixed || (j - from + n) % n < R.count;
  }).map(x => x.id).filter(id => !openedToday(S, day).includes(id));
}
/** 새 몹이 나오는 다음 시각(분). 오늘 더 없으면 null */
export function nextWild(S, day, min, opt) {
  const now = wildSpots(S, day, min, opt);
  for (let t = min + 1; t < 1440; t++) if (wildSpots(S, day, t, opt).some(id => !now.includes(id))) return t;
  return null;
}
/** 한곳에 cap 명쯤만 모이게 하려면 몇 팀으로 나눌지 */
export const crowdWaves = (users, places, cap) => clamp(Math.ceil(users / (places * cap)), 1, WILD_MAX_WAVES);

/* 몹 띄우기 QR: TTR1:시작하는 날|끝나는 날|시작(분)|끝(분)|장소들|지정(1)·무작위(0)|몇 곳|몇 분마다|몇 팀
 * 시작·끝(분)이 0 이면 원래 여는 시간(OPEN_TIMES)을 따름. 좌표·학생 정보 없음 */
export const makeRuleQr = r => 'TTR1:' + [r.from, r.until, r.start, r.end, r.spots.join(','), r.fixed ? 1 : 0, r.count, r.regen, r.waves].join('|');
export function readRuleQr(text) {
  const m = /^TTR1:(\d{4}-\d\d-\d\d)\|(\d{4}-\d\d-\d\d)\|(\d{1,4})\|(\d{1,4})\|([a-z0-9_,]{1,200})\|([01])\|(\d)\|(\d{1,3})\|(\d)$/.exec(String(text || '').trim());
  if (!m) return null;
  const [start, end, count, regen, waves] = [m[3], m[4], m[7], m[8], m[9]].map(Number), spots = [...new Set(m[5].split(','))];
  if (m[1] > m[2] || !spots.every(id => spotOf(id)) || !(end === 0 ? start === 0 : start < end && end <= 1439)) return null;
  if (count < 1 || regen > 120 || waves < 1 || waves > WILD_MAX_WAVES) return null;
  return { from: m[1], until: m[2], start, end, spots, fixed: m[6] === '1', count, regen, waves };
}
/** 오늘 쓰는 선생님 규칙. 없거나 날짜가 아니면 null */
export const ruleOn = (S, day) => (S && S.rule && S.rule.from <= day && day <= S.rule.until ? S.rule : null);

/** 오늘 급식을 균형식으로/** 오늘 급식을 균형식으로 인증했나 */
export const schoolMealDone = (S, day) => ((S.logs[day] || {}).meals || []).some(m => m.place === '급식' && isBalanced(m));

/**
 * 미션을 마쳤을 때. 결과 {ok, coin, xp, grew, isNew(몹 도감에 처음)} 또는 {ok:false, reason:'closed'|'done'|'meal'|'walk'|'time'}
 * 자고 있는 튼튼몬은 깨어나지 않고(운동·끼니 인증으로만) 코인만 받는다. checked: 앱이 거리나 시간을 다 쟀나
 */
export function beatSpot(S, day, id, mission, checked = false) {
  const spot = spotOf(id);
  if (!spot || !openedToday(S, day).includes(id)) return { ok: false, reason: 'closed' };
  if (beatenToday(S, day).includes(id)) return { ok: false, reason: 'done' };
  if (mission.meal && !schoolMealDone(S, day)) return { ok: false, reason: 'meal' };
  if (mission.walk && !checked) return { ok: false, reason: 'walk' };
  if (missionTime(mission.text) && !checked) return { ok: false, reason: 'time' };
  const L = dayLog(S, day), R = SPOT_REWARD[spot.reward || (spot.boss ? 'boss' : 'spot')], { mobId } = encounter(spot, day);
  const xp = S.pet.sleeping ? 0 : Math.min(R.xp, SPOT_DAILY_XP_MAX - (L.spotXp || 0));
  L.beaten = [...(L.beaten || []), id];
  L.spotXp = (L.spotXp || 0) + xp;
  S.coins = (S.coins || 0) + R.coin;
  const isNew = !(S.mobs || []).includes(mobId);
  if (isNew) S.mobs = [...(S.mobs || []), mobId];
  return { ok: true, coin: R.coin, xp, grew: xp > 0 && addXp(S, xp), isNew };
}

/* ---------- 운동장 걷기 (걷는 동안 메모리에만 있음) ---------- */
/** 한 바퀴로 볼 거리(m) */
export function lapGoal(field) {
  if (!field) return WALK_DEFAULT_M;
  const round = field.reduce((a, p, i) => a + metersBetween(p, field[(i + 1) % field.length]), 0);
  return Math.round(clamp(round * WALK_LAP_SHARE, ...WALK_GOAL_M) / 10) * 10;
}
const WALK_STEP_M = 8; // 이만큼은 움직여야 셈 — 서 있어도 위치가 흔들리는 것을 거리로 세지 않게
/** walk {m, last}, pos {lat, lng, accuracy, t(ms)} → 새 walk. 부정확한 위치·운동장 밖·너무 빠른 움직임은 세지 않는다 */
export function addWalk(walk, pos, area) {
  if (!(pos.accuracy <= AREA_MAX_ERROR_M)) return walk;
  const at = [pos.lat, pos.lng], here = { at, t: pos.t };
  if (distanceTo(area, at) > AREA_MAX_ERROR_M) return { m: walk.m, last: null };
  if (!walk.last) return { m: walk.m, last: here };
  const d = metersBetween(walk.last.at, at), sec = (pos.t - walk.last.t) / 1000;
  if (d < WALK_STEP_M) return walk;
  const slow = sec > 0 && d / sec * 3.6 <= MAX_WALK_SPEED_KMH;
  return { m: walk.m + (slow ? d : 0), last: here };
}
