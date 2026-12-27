// 튼튼 스팟(Phase 8, 지시서 PHASE8_SPOTS.md) 목록. 선생님이 직접 고쳐도 되는 곳.
// 지킬 것: 몹은 '나쁜 습관'만 (체형·외모·몸무게 금지). 주차장은 스팟으로 넣지 않는다.
//          복도·계단 미션에는 뛰는 동작을 넣지 않는다.

/** 몹. 이름과 그림(이모지)은 모두 임시 */
export const MOBS = {
  sit:      { name: '앉아만몬', icon: '🛋️', habit: '온종일 앉아만 있는 습관' },
  picky:    { name: '편식몬', icon: '🍬', habit: '좋아하는 것만 골라 먹는 습관' },
  elevator: { name: '엘리베이터몬', icon: '🛗', habit: '한 층도 엘리베이터만 타는 습관' },
  stiff:    { name: '뻐근몬', icon: '🧊', habit: '한 자세로 오래 있는 습관' },
  still:    { name: '꼼짝몬', icon: '🗿', habit: '쉬는 시간에도 안 움직이는 습관' },
  allnight: { name: '밤샘몬', icon: '📱', habit: '늦게까지 휴대폰을 보는 습관' },
  // 체육관 주간 보스 (주마다 차례로, PAPS 종목 연습)
  boss_flex:   { name: '뻣뻣몬', icon: '🪵', habit: '스트레칭을 건너뛰는 습관' },
  boss_cardio: { name: '헉헉몬', icon: '💨', habit: '숨차는 운동을 피하는 습관' },
  boss_str:    { name: '털썩몬', icon: '🥱', habit: '힘쓰는 운동을 미루는 습관' },
  boss_power:  { name: '느릿몬', icon: '🐌', habit: '몸 풀기를 미루는 습관' },
};

/**
 * 미션: { text, easy?, walk?, meal? }
 * easy: 스팟(보스)의 stat 능력치가 SPOT_EASY_STAT 이상이면 대신 보여 주는 짧은 미션
 * walk: 운동장에서 걸은 거리로 확인 · meal: 오늘 급식을 균형식(식품군 3가지 이상)으로 인증했는지로 확인
 */

/**
 * 맨몸운동 미션. 장소의 원래 미션 옆에 BODY_PICK 개가 학생마다 · 날마다 · 장소마다 무작위로 더 나온다. 여기에 줄을 더하면 바로 나온다.
 * motion: 휴대폰 움직임으로 횟수를 셈 (MOTION 의 이름)
 * at: 'stand' 서서 (급식실 빼고 어디서나) · 'floor' 손이나 등을 바닥에 대는 것 (체육관 · 기숙사만) · 'jump' 뛰는 것 (운동장 · 체육관만)
 */
export const BODY_MISSIONS = [
  { at: 'stand', stat: 'strength', text: '스쿼트 15번', easy: '스쿼트 12번', motion: 'squat' },
  { at: 'stand', stat: 'strength', text: '스쿼트 20번', easy: '스쿼트 15번', motion: 'squat' },
  { at: 'stand', stat: 'strength', text: '한 발 앞으로 내디뎌 무릎 굽히기(런지) 양쪽 10번씩', easy: '한 발 앞으로 내디뎌 무릎 굽히기(런지) 양쪽 7번씩' },
  { at: 'stand', stat: 'strength', text: '벽에 손 짚고 서서 팔굽혀펴기 15번', easy: '벽에 손 짚고 서서 팔굽혀펴기 12번' },
  { at: 'stand', stat: 'strength', text: '벽에 등 대고 무릎 굽혀 앉아 30초 버티기', easy: '벽에 등 대고 무릎 굽혀 앉아 20초 버티기' },
  { at: 'stand', stat: 'power', text: '발뒤꿈치 들었다 내리기 20번', easy: '발뒤꿈치 들었다 내리기 15번' },
  { at: 'stand', stat: 'cardio', text: '무릎을 허리까지 올리며 제자리 걷기 40번', easy: '무릎을 허리까지 올리며 제자리 걷기 30번' },
  { at: 'stand', stat: 'flex', text: '한 발로 서서 양쪽 20초씩 버티기', easy: '한 발로 서서 양쪽 15초씩 버티기' },
  { at: 'stand', stat: 'flex', text: '한 팔 위로 뻗어 옆구리 늘리기 양쪽 20초씩', easy: '한 팔 위로 뻗어 옆구리 늘리기 양쪽 15초씩' },
  { at: 'stand', stat: 'flex', text: '서서 윗몸 앞으로 천천히 숙여 20초 버티기', easy: '서서 윗몸 앞으로 천천히 숙여 15초 버티기' },
  { at: 'floor', stat: 'strength', text: '무릎 대고 팔굽혀펴기 15번', easy: '무릎 대고 팔굽혀펴기 10번' },
  { at: 'floor', stat: 'strength', text: '무릎 대고 팔굽혀펴기 20번', easy: '무릎 대고 팔굽혀펴기 15번' },
  { at: 'floor', stat: 'strength', text: '팔꿈치로 받치고 몸을 곧게 펴서(플랭크) 30초 버티기', easy: '팔꿈치로 받치고 몸을 곧게 펴서(플랭크) 20초 버티기' },
  { at: 'floor', stat: 'strength', text: '윗몸말아올리기 15번', easy: '윗몸말아올리기 10번' },
  { at: 'floor', stat: 'strength', text: '누워서 무릎 세우고 엉덩이 들기 15번', easy: '누워서 무릎 세우고 엉덩이 들기 12번' },
  { at: 'floor', stat: 'flex', text: '엎드려 팔다리 들고 10초 버티기 3번', easy: '엎드려 팔다리 들고 10초 버티기 2번' },
  { at: 'jump', stat: 'cardio', text: '팔 벌려 뛰기 30번', easy: '팔 벌려 뛰기 20번', motion: 'jack' },
  { at: 'jump', stat: 'cardio', text: '제자리에서 가볍게 뛰기 40초', easy: '제자리에서 가볍게 뛰기 30초' },
  { at: 'jump', stat: 'power', text: '스쿼트하고 가볍게 뛰어오르기 10번', easy: '스쿼트하고 가볍게 뛰어오르기 7번', motion: 'hop' },
];
export const BODY_PICK = 2;
/**
 * 움직임으로 세는 기준 (m/s², 가만히 있을 때와의 차이). ★ 실제 휴대폰으로 맞출 곳 ★ 너무 안 세지면 low · high 를 0 에 가깝게, 너무 많이 세지면 멀게.
 * low 아래로 갔다가 high 위로 오면 한 번. gap: 두 번 사이 최소 시간(ms) · smooth: 흔들림 고르기(초) · per: 몇 번 튀면 1회인가 (팔 벌려 뛰기는 벌릴 때 · 모을 때)
 */
export const MOTION = {
  squat: { low: -0.6, high: 0.6, gap: 900, smooth: 0.12, per: 1, how: '휴대폰을 두 손으로 가슴에 붙이고 해요' },
  jack: { low: -5, high: 5, gap: 250, smooth: 0.02, per: 2, how: '휴대폰을 손에 꼭 쥐거나 주머니에 넣고 해요' },
  hop: { low: -5, high: 5, gap: 900, smooth: 0.02, per: 1, how: '휴대폰을 두 손으로 가슴에 붙이고 해요' },
};
/** 장소마다 할 수 있는 맨몸운동. 급식실은 먹는 곳이라 없음 */
export const BODY_AT = { field: ['stand', 'jump'], gym: ['stand', 'floor', 'jump'], main: ['stand'], annex_a: ['stand'], annex_b: ['stand'], dorm: ['stand', 'floor'] };

/** 체육관 주간 보스 차례와 미션 */
export const WEEKLY_BOSSES = [
  { mob: 'boss_flex', stat: 'flex', mission: { text: '다리 뻗고 앉아 윗몸 앞으로 숙여 30초 버티기', easy: '다리 뻗고 앉아 윗몸 앞으로 숙여 20초 버티기' } },
  { mob: 'boss_cardio', stat: 'cardio', mission: { text: '제자리에서 가볍게 뛰기 1분', easy: '제자리에서 가볍게 뛰기 40초' } },
  { mob: 'boss_str', stat: 'strength', mission: { text: '무릎 대고 팔굽혀펴기 10번', easy: '무릎 대고 팔굽혀펴기 7번' } },
  { mob: 'boss_power', stat: 'power', mission: { text: '제자리멀리뛰기 5번', easy: '제자리멀리뛰기 3번' } },
];

/**
 * 스팟. id 는 학생 기록에 남으므로 바꾸지 않는다 (영어 소문자·숫자·_ 만).
 * open: OPEN_TIMES 의 이름들. missions: 이 중 하나를 고름. boss: 몹·미션을 WEEKLY_BOSSES 에서 가져옴
 */
const DAY = ['break', 'lunch', 'after'];
export const SPOTS = [
  { id: 'field', name: '운동장', icon: '🏃', mob: 'sit', stat: 'cardio', open: DAY, missions: [{ text: '운동장 한 바퀴 걷기', walk: true }, { text: '줄넘기 50번', easy: '줄넘기 40번' }] },
  { id: 'gym', name: '체육관', icon: '🏀', boss: true, open: DAY },
  { id: 'cafeteria', name: '급식실', icon: '🍚', mob: 'picky', open: DAY, missions: [{ text: '오늘 급식에서 식품군 3가지 이상 먹기', meal: true }] },
  { id: 'main', name: '본관', icon: '🏫', mob: 'elevator', stat: 'strength', open: DAY, missions: [{ text: '계단으로 한 층 천천히 올라가기' }, { text: '계단 천천히 오르내리기 3번', easy: '계단 천천히 오르내리기 2번' }] },
  { id: 'annex_a', name: '별관 A동', icon: '🙆', mob: 'stiff', stat: 'flex', open: DAY, missions: [{ text: '목·어깨 천천히 늘리기 1분', easy: '목·어깨 천천히 늘리기 40초' }] },
  { id: 'annex_b', name: '별관 B동', icon: '🚶', mob: 'still', open: DAY, missions: [{ text: '제자리 걷기 1분' }, { text: '두 팔 위로 뻗어 기지개 10초씩 3번' }] },
  { id: 'dorm', name: '기숙사', icon: '🌙', mob: 'allnight', open: ['dorm'], reward: 'dorm', missions: [{ text: '물 한 컵 마시기' }, { text: '"자기 전 휴대폰 내려놓기" 약속하기' }] },
];

/**
 * 스팟이 열리는 시간. ★ 선생님이 우리 학교 시각으로 채울 곳 ★
 * 빈칸([])이면 그 시간대에는 열리지 않는다. 쓰는 모양: [['12:50', '13:40']] — 쉬는 시간처럼 여러 번이면 여러 개.
 */
export const OPEN_TIMES = {
  // 하루 종일 열어 둠 (선생님 2026-12-27 "시간제한 없이 계속"). 시간을 다시 정하려면 아래 예전 값을 씀:
  // break: [['09:10', '09:20'], ['10:10', '10:20'], ['11:10', '11:20'], ['14:10', '14:20'], ['15:10', '15:20']], lunch: [['12:10', '13:20']]
  break: [['00:00', '24:00']],
  lunch: [],
  after: [],
  dorm: [],   // 통학생이 갈 수 없는 곳이라 늘 띄우지 않음. 열 때는 몹 띄우기 QR
  holiday: [['00:00', '24:00']], // 주말·방학·공휴일 (HOLIDAY_SPOTS 만)
};
/** 주말·방학에도 여는 스팟 id */
export const HOLIDAY_SPOTS = ['field', 'gym', 'cafeteria', 'main', 'annex_a', 'annex_b'];
/** 방학·공휴일 [시작, 끝] (주말은 저절로). ★ 선생님이 채울 곳 ★ 예: ['2027-01-01', '2027-02-28'] */
export const HOLIDAYS = [
  // 2027 평일 공휴일 (한국천문연구원 2027년 월력요항)
  ['2027-05-03'], ['2027-05-05'], ['2027-05-13'], ['2027-07-19'], ['2027-08-16'], ['2027-09-14', '2027-09-16'], ['2027-10-04'], ['2027-10-11'], ['2027-12-27'],
  // 방학 (선생님 2026-12-27: 7/20 여름방학식 · 8/9 개학 · 12/31 겨울방학식). 방학식 날까지는 엶
  ['2027-07-21', '2027-08-08'], ['2028-01-01', '2028-02-29'],
];
/** 이날부터 학생 화면에 스팟이 열림. 그 전에는 '몹 띄우기 QR' 로만 */
export const OPEN_FROM = '2027-03-02';

/**
 * 몹이 나타나는 기본 규칙. 선생님이 '몹 띄우기 QR' 을 만들면 정한 날까지 그 규칙을 대신 쓴다.
 * count: 한 번에 몇 곳 (학생마다 다른 곳) · regen: 몇 분마다 새 자리로 (0 = 여는 시간마다)
 * waves: 학생을 몇 팀으로 나눠 번갈아 띄울지 (사람이 많을 때) · fixed: true 면 고른 곳 모두에, 모두에게
 */
export const WILD = { count: 2, regen: 10, waves: 1, fixed: false };
export const WILD_MAX_WAVES = 6;

/** 학교 영역을 등록할 때 위치 오차가 이보다 크면(m) 그 점은 넣지 않는다 */
export const AREA_MAX_ERROR_M = 25;
/** 학교 경계 밖이라도 이만큼(m)까지는 위치 오차로 보고 안으로 침 */
export const NEAR_MAX_M = 50;
/** 위치 오차가 이보다 크면(m) 믿지 않고 그냥 엶 (건물 안, '정확한 위치' 꺼짐) */
export const TRUST_ERROR_M = 100;

/* ---------- 보상 (같은 스팟은 하루 한 번) ---------- */
/** 기숙사는 통학생과 차이가 나지 않게 경험치 없이 코인만 */
export const SPOT_REWARD = { spot: { coin: 2, xp: 3 }, boss: { coin: 4, xp: 5 }, dorm: { coin: 4, xp: 0 } };
/** 같은 몹을 물리친 횟수로 받는 메달 [횟수, 이름, 그림, 코인]. 보스는 네 주에 한 주만 나와서 적게 */
export const MEDALS = { mob: [[5, '동메달', '🥉', 5], [15, '은메달', '🥈', 10], [30, '금메달', '🥇', 20]], boss: [[2, '동메달', '🥉', 5], [5, '은메달', '🥈', 10], [10, '금메달', '🥇', 20]] };
/** 반짝이는 희귀 몹: 평균 RARE_ONE_IN 번에 한 번, 코인 RARE_COIN 배. 미션은 같음 */
export const RARE_ONE_IN = 12, RARE_COIN = 3;
/** 몹 도감을 채우면 받는 칭호와 한정 아이템 (기숙사 몹은 통학생이 못 만나므로 빼고 셈) */
export const DEX_REWARD = { title: '습관 지킴이', item: 'mob_shield', coin: 30 };
export const SPOT_DAILY_XP_MAX = 10;  // 스팟으로 하루에 얻는 경험치 상한 (코인은 상한 없음)
export const SPOT_EASY_STAT = 75;     // 능력치가 이 이상이면 짧은 미션 (보상은 같음)

/* ---------- 운동장 걷기 ---------- */
export const MAX_WALK_SPEED_KMH = 15; // 이보다 빠르면 거리에 넣지 않음 (자전거·차)
export const WALK_LAP_SHARE = 0.8;    // 한 바퀴로 볼 거리 = 등록한 운동장 둘레의 이만큼 (안쪽으로 걸으므로)
export const WALK_GOAL_M = [100, 400]; // 한 바퀴 거리의 최소·최대 (m)
export const WALK_DEFAULT_M = 200;    // 운동장을 등록하지 않았을 때
