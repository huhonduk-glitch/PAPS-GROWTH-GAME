// 오늘 수업 QR (고도화 Phase 6-2·6-3): 선생님이 띄운 QR 을 찍으면 수업 참여 코인 + 선생님 퀘스트. 서버 없음.
// 글자: TTC1:반|날짜|교시|시작(분)|끝(분)|퀘스트|퀘스트 끝나는 날  (칸마다 encodeURIComponent). 학생 정보 없음.
import { CLASS_QR_COIN, CLASS_QR_DAILY_MAX, CLASS_QR_MAX_MIN, TEACHER_QUEST_COIN, TEACHER_QUEST_MAX } from './config/game.js';
import { dayLog } from './game.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** 건강 원칙: 살 빼기·굶기·몸매 퀘스트는 만들 수도, 받을 수도 없음 */
export const badQuest = t => /감량|다이어트|굶|금식|단식|살\s*(을\s*)?빼|몸무게|체중|몸매|뱃살|적게\s*먹|덜\s*먹/.test(t);

export const makeClassQr = q => 'TTC1:' + [q.cls, q.date, q.period, q.start, q.end, q.quest || '', q.quest ? q.until : ''].map(encodeURIComponent).join('|');

/** 결과 {ok:true, cls, date, period, start, end, quest, until} 또는 {ok:false, reason:'format'|'day'|'time'} */
export function readClassQr(text, day, min) {
  const bad = { ok: false, reason: 'format' }, m = /^TTC1:(.+)$/.exec(String(text || '').trim());
  if (!m) return bad;
  let p; try { p = m[1].split('|').map(decodeURIComponent); } catch { return bad; }
  const [cls, date, period, start, end, quest, until] = p, a = Number(start), b = Number(end), n = Number(period);
  if (p.length !== 7 || cls.length > 20 || !DAY.test(date) || !(Number.isInteger(n) && n >= 1 && n <= 12)) return bad;
  if (!(Number.isInteger(a) && Number.isInteger(b) && a >= 0 && a < b && b <= 1440 && b - a <= CLASS_QR_MAX_MIN)) return bad;
  if (quest && (quest.length > TEACHER_QUEST_MAX || !DAY.test(until) || badQuest(quest))) return bad;
  if (date !== day) return { ok: false, reason: 'day' };
  if (min < a || min >= b) return { ok: false, reason: 'time' };
  return { ok: true, cls, date, period: n, start: a, end: b, quest, until };
}

/** 수업 참여. 교시마다 한 번, 하루 CLASS_QR_DAILY_MAX 번까지. 코인만 준다. 결과 {ok, reason?, coin, quest: 새 선생님 퀘스트인가} */
export function attendClass(S, day, q) {
  let quest = false;
  if (q.quest && !(S.tquest && S.tquest.title === q.quest && S.tquest.until === q.until)) { S.tquest = { title: q.quest, until: q.until }; quest = true; }
  const L = dayLog(S, day), done = L.classes || [];
  if (done.includes(q.period)) return { ok: false, reason: 'done', coin: 0, quest };
  if (done.length >= CLASS_QR_DAILY_MAX) return { ok: false, reason: 'max', coin: 0, quest };
  L.classes = [...done, q.period];
  S.coins = (S.coins || 0) + CLASS_QR_COIN;
  return { ok: true, coin: CLASS_QR_COIN, quest };
}
/** 오늘 보여 줄 선생님 퀘스트 {title, until, done} 또는 null (끝나는 날까지 날마다 한 번) */
export const teacherQuest = (S, day) => (S.tquest && day <= S.tquest.until ? { ...S.tquest, done: !!(S.logs[day] || {}).tq } : null);
export function finishTeacherQuest(S, day) {
  const q = teacherQuest(S, day);
  if (!q || q.done) return 0;
  dayLog(S, day).tq = true;
  S.coins = (S.coins || 0) + TEACHER_QUEST_COIN;
  return TEACHER_QUEST_COIN;
}
