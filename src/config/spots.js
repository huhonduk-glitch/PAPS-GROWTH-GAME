// 튼튼 스팟(Phase 8, 지시서 PHASE8_SPOTS.md) 목록. 선생님이 직접 고쳐도 되는 곳.
// 지킬 것: 몹은 '나쁜 습관'만 (체형·외모·몸무게 금지). 주차장은 스팟으로 넣지 않는다.
//          복도·계단 미션에는 뛰는 동작을 넣지 않는다.

/** 몹. 이름은 모두 임시 */
export const MOBS = {
  sit:      { name: '앉아만몬', habit: '온종일 앉아만 있는 습관' },
  picky:    { name: '편식몬', habit: '좋아하는 것만 골라 먹는 습관' },
  elevator: { name: '엘리베이터몬', habit: '한 층도 엘리베이터만 타는 습관' },
  stiff:    { name: '뻐근몬', habit: '한 자세로 오래 있는 습관' },
  still:    { name: '꼼짝몬', habit: '쉬는 시간에도 안 움직이는 습관' },
  allnight: { name: '밤샘몬', habit: '늦게까지 휴대폰을 보는 습관' },
  // 체육관 주간 보스 (주마다 차례로, PAPS 종목 연습)
  boss_flex:   { name: '뻣뻣몬', habit: '스트레칭을 건너뛰는 습관' },
  boss_cardio: { name: '헉헉몬', habit: '숨차는 운동을 피하는 습관' },
  boss_str:    { name: '털썩몬', habit: '힘쓰는 운동을 미루는 습관' },
  boss_power:  { name: '느릿몬', habit: '몸 풀기를 미루는 습관' },
};

/** 체육관 주간 보스 차례와 미션 */
export const WEEKLY_BOSSES = [
  { mob: 'boss_flex', mission: '앉아윗몸앞으로굽히기 자세 30초' },
  { mob: 'boss_cardio', mission: '제자리에서 가볍게 뛰기 1분' },
  { mob: 'boss_str', mission: '무릎 대고 팔굽혀펴기 10번' },
  { mob: 'boss_power', mission: '제자리멀리뛰기 5번' },
];

/**
 * 스팟. id 는 QR 포스터에 들어가므로 포스터를 붙인 뒤에는 바꾸지 않는다 (영어 소문자·숫자·_ 만).
 * open: OPEN_TIMES 의 이름들. missions: 이 중 하나를 고름. boss: 몹·미션을 WEEKLY_BOSSES 에서 가져옴
 */
const DAY = ['break', 'lunch', 'after'];
export const SPOTS = [
  { id: 'field', name: '운동장', icon: '🏃', mob: 'sit', open: DAY, missions: ['운동장 한 바퀴 걷기', '줄넘기 50번'] },
  { id: 'gym', name: '체육관', icon: '🏀', boss: true, open: DAY },
  { id: 'cafeteria', name: '급식실', icon: '🍚', mob: 'picky', open: DAY, missions: ['오늘 급식에서 식품군 3가지 이상 먹기'] },
  { id: 'main', name: '본관', icon: '🏫', mob: 'elevator', open: DAY, missions: ['계단으로 천천히 올라가기', '계단 천천히 오르내리기 3번'] },
  { id: 'annex_a', name: '별관 A동', icon: '🙆', mob: 'stiff', open: DAY, missions: ['목·어깨 스트레칭 1분'] },
  { id: 'annex_b', name: '별관 B동', icon: '🚶', mob: 'still', open: DAY, missions: ['제자리 걷기 1분', '기지개 10초'] },
  { id: 'dorm', name: '기숙사', icon: '🌙', mob: 'allnight', open: ['dorm'], missions: ['물 한 컵 마시기', '"자기 전 휴대폰 내려놓기" 약속하기'] },
];

/**
 * 스팟이 열리는 시간. ★ 선생님이 우리 학교 시각으로 채울 곳 ★
 * 빈칸([])이면 그 시간대에는 열리지 않는다. 쓰는 모양: [['12:50', '13:40']] — 쉬는 시간처럼 여러 번이면 여러 개.
 */
export const OPEN_TIMES = {
  break: [],  // 쉬는 시간
  lunch: [],  // 점심시간
  after: [],  // 방과후
  dorm: [],   // 기숙사 저녁 자율 시간 (점호·취침 전까지)
  holiday: [], // 주말·방학·공휴일 (HOLIDAY_SPOTS 만)
};
/** 주말·방학에도 여는 스팟 id */
export const HOLIDAY_SPOTS = ['field'];
/** 방학·공휴일 [시작, 끝] (주말은 저절로). ★ 선생님이 채울 곳 ★ 예: ['2027-01-01', '2027-02-28'] */
export const HOLIDAYS = [];

/** 학교 영역을 등록할 때 위치 오차가 이보다 크면(m) 그 점은 넣지 않는다 */
export const AREA_MAX_ERROR_M = 25;
/** 학교 경계 밖이라도 이만큼(m)까지는 위치 오차로 보고 안으로 침 */
export const NEAR_MAX_M = 50;
/** 위치 오차가 이보다 크면(m) 믿지 않고 QR만으로 엶 (건물 안, '정확한 위치' 꺼짐) */
export const TRUST_ERROR_M = 100;
