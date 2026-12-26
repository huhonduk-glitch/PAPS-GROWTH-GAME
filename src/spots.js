// 튼튼 스팟 계산: QR 글자, 학교 영역, 열리는 시간, 학교 안 확인. 화면·카메라·위치 읽기 코드 없음.
import { SPOTS, MOBS, WEEKLY_BOSSES, OPEN_TIMES, HOLIDAY_SPOTS, HOLIDAYS, AREA_MAX_ERROR_M, NEAR_MAX_M, TRUST_ERROR_M } from './config/spots.js';
import { dayLog, daysBetween, weekId } from './game.js';

/* ---------- 스팟 QR ---------- */
const QR_VERSION = 1;
/** 포스터 QR 에 넣는 글자: 형식 버전과 스팟 id 뿐 */
export const spotQrText = id => `TTM${QR_VERSION}:${id}`;

/** 결과 {ok:true, spot} 또는 {ok:false, reason:'format'|'version'|'unknown'} */
export function readSpotQr(text) {
  const m = /^TTM(\d+):([a-z0-9_]+)$/.exec(String(text || '').trim());
  if (!m) return { ok: false, reason: 'format' };
  if (Number(m[1]) !== QR_VERSION) return { ok: false, reason: 'version' };
  const spot = SPOTS.find(s => s.id === m[2]);
  return spot ? { ok: true, spot } : { ok: false, reason: 'unknown' };
}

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
/** 점에서 다각형까지 거리(m). 안이면 0 */
export function distanceTo(poly, [lat, lng]) {
  const ky = 111320, kx = ky * Math.cos(lat * Math.PI / 180); // 학교 크기에서는 평면으로 봐도 됨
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
 * 지금 자리 판단: 'in' | 'out' | 'exclude'(주차장 등) | 'unknown'(위치를 못 읽었거나 너무 부정확 → QR만으로 엶)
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
export function spotTimes(spot, day, { times = OPEN_TIMES, holidays = HOLIDAYS } = {}) {
  const names = isHoliday(day, holidays) ? (HOLIDAY_SPOTS.includes(spot.id) ? ['holiday'] : []) : spot.open;
  return names.flatMap(n => times[n]).sort((a, b) => mins(a[0]) - mins(b[0]));
}
/** min: 지금 시각(분) */
export const isOpen = (spot, day, min, opt) => spotTimes(spot, day, opt).some(([a, b]) => mins(a) <= min && min < mins(b));
/** 시각을 하나라도 채웠나 — 안 채웠으면 학생 화면에 스팟 버튼을 보이지 않는다 */
export const spotsReady = (times = OPEN_TIMES) => Object.values(times).some(t => t.length > 0);

/* ---------- 오늘 만나는 몹 · 열기 ---------- */
const FIRST_MONDAY = '2026-01-05';
export function encounter(spot, day) {
  if (!spot.boss) return { mob: MOBS[spot.mob], missions: spot.missions };
  const n = WEEKLY_BOSSES.length, week = Math.round(daysBetween(FIRST_MONDAY, weekId(day)) / 7);
  const b = WEEKLY_BOSSES[((week % n) + n) % n];
  return { mob: MOBS[b.mob], missions: [b.mission] };
}
export const openedToday = (S, day) => ((S.logs[day] || {}).spots || []);
/** 오늘 이 스팟을 열었다는 사실만 남김 (시각·위치는 남기지 않음). 이미 열었으면 false */
export function openSpot(S, day, id) {
  if (openedToday(S, day).includes(id)) return false;
  const L = dayLog(S, day); L.spots = [...(L.spots || []), id];
  return true;
}
