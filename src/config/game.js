// 고도화(TUNTUN_PLAN)로 새로 넣는 숫자를 모으는 곳. 바꾸면 CLAUDE.md 2장도 같이 고친다.
// 기존 점수식(운동 경험치·식단 점수·체력 정산·진화) 숫자는 src/game.js 의 RULES 에 그대로 있다.

/* ---------- Phase 1. 잠듦 · 휴식권 ---------- */
export const WAKE_UP_HP = 30;          // 잠든 튼튼몬이 깨어날 때 체력 (그 인증의 체력 증가는 따로 더함)
export const LOW_HP_WARN = 20;         // 체력이 이만큼 이하면 "같이 움직이자" 알림
export const EXAM_REST_MAX_DAYS = 7;   // 시험기간 휴식권 한 번에 최대 며칠
export const EXAM_REST_PER_TERM = 2;   // 학기마다 몇 번 (중간고사·기말고사)
export const SICK_REST_PER_MONTH = 3;  // 아픈 날 휴식권 한 달에 몇 번
/** 학기 나누기: 3~8월 1학기, 9월~다음 해 2월 2학기 */
export const TERM1_MONTHS = [3, 8];

/* ---------- Phase 2. 오늘의 퀘스트 · 코인 (경험치·체력·진화·랭킹과 따로) ---------- */
export const QUESTS_PER_DAY = 3;          // 하루에 뽑는 퀘스트 수 (퀘스트 목록은 config/quests.js)
export const QUEST_COIN = { tap: 1, photo: 3 }; // 인증 방식별 기본 코인 (퀘스트에 coin 이 있으면 그 값)
export const DAILY_ALL_CLEAR_BONUS = 3;   // 하루 퀘스트를 모두 끝내면 보너스 코인
export const QUEST_CHEER_MS = 1800;       // 퀘스트 끝냈을 때 튼튼몬이 기뻐하는 시간(ms)

/* ---------- Phase 3. 도감 · 꾸미기 · 감정 표현 · 기념일 ---------- */
export const ANNIVERSARY_DAYS = [7, 30, 50, 100, 150]; // 알 받은 날을 1일로 셈 (DAY 숫자)
export const STREAK_ANNIVERSARY_DAYS = [7, 30];     // 연속 기록 기념일
/** 기념일 한정 꾸미기 (config/items.js 의 limited 아이템 id) */
export const ANNIVERSARY_GIFTS = {
  day: { 7: 'hat_ribbon', 30: 'prop_trophy', 50: 'bg_gold', 100: 'prop_cake', 150: 'prop_medal' },
  streak: { 7: 'outfit_gold', 30: 'hat_star' },
};
/** 연속 기록 배지: 가장 길었던 연속 기록으로 받음. 연속이 끊겨도, 다시 시작해도 남음 */
export const STREAK_BADGES = [[3, '🌱'], [7, '🌿'], [14, '🌳'], [30, '⭐'], [50, '🌟'], [100, '👑']];
export const COMEBACK_DAYS = 3;           // 이만큼 안 왔다가 오면 "다시 만나서 반가워" 대사

/* ---------- Phase 6. 오늘 수업 QR · 선생님 퀘스트 (코인만) ---------- */
export const CLASS_QR_COIN = 5;           // 수업 QR 을 찍으면 (교시마다 한 번)
export const CLASS_QR_DAILY_MAX = 3;      // 하루에 몇 교시까지
export const CLASS_QR_MAX_MIN = 120;      // QR 하나가 열려 있을 수 있는 최대 시간(분)
export const TEACHER_QUEST_COIN = 3;      // 선생님 퀘스트 (끝나는 날까지 날마다 한 번)
export const TEACHER_QUEST_MAX = 30;      // 선생님 퀘스트 글자 수

/* ---------- Phase 7. PAPS 재측정 시즌 · 미래의 나에게 ---------- */
export const SEASON_COIN = 10;            // 오른 종목 하나마다
/** 오른 종목 수(1~4)별 칭호와 한정 아이템. 칭호 이름은 임시 */
export const SEASON_REWARDS = [
  { title: '한 걸음 튼튼이', item: 'season_sprout' },
  { title: '두 걸음 튼튼이', item: 'season_clover' },
  { title: '껑충 튼튼이', item: 'season_rocket' },
  { title: '날아오른 튼튼이', item: 'season_rainbow' },
];
export const CAPSULE_MAX = 100;           // 쪽지 글자 수
