import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { SPOTS, MOBS, WEEKLY_BOSSES, OPEN_TIMES, HOLIDAY_SPOTS, SPOT_REWARD, SPOT_DAILY_XP_MAX, DEX_REWARD, MOTION, OPEN_FROM, WILD, BODY_MISSIONS, BODY_PICK, BODY_AT } from '../src/config/spots.js';
import {
  missionsFor, missionTime, missionReps, repCounter, isRare, killsOf, medalOf, dexFull, wildSpots, nextWild, crowdWaves, makeRuleQr, readRuleQr, ruleOn, emptyAreas, addPoint, makeSchoolCode, readSchoolCode, distanceTo, placeCheck,
  spotTimes, isOpen, spotsReady, encounter, openSpot, openedToday,
  isEasy, beatSpot, beatenToday, lapGoal, addWalk,
} from '../src/spots.js';
import { newPet, newState, statsFromInputs, evaluate, certMeal, keepOnRestart, applyKeep } from '../src/game.js';

const texts = ms => ms.flatMap(m => [m.text, m.easy].filter(Boolean));
const missions = texts([...SPOTS.flatMap(s => s.missions || []), ...WEEKLY_BOSSES.map(b => b.mission), ...BODY_MISSIONS]);

describe('스팟 목록', () => {
  it('id 가 겹치지 않고, 몹·시간대가 모두 있는 것', () => {
    expect(new Set(SPOTS.map(s => s.id)).size).toBe(SPOTS.length);
    SPOTS.forEach(s => {
      expect(s.id).toMatch(/^[a-z0-9_]+$/);
      s.open.forEach(o => expect(OPEN_TIMES).toHaveProperty(o));
      if (!s.boss) { expect(MOBS).toHaveProperty(s.mob); expect(s.missions.length).toBeGreaterThan(0); }
    });
    WEEKLY_BOSSES.forEach(b => expect(MOBS).toHaveProperty(b.mob));
    HOLIDAY_SPOTS.forEach(id => expect(SPOTS.some(s => s.id === id)).toBe(true));
  });
  it('안전: 주차장 없음 · 건물 안 스팟은 뛰지 않음', () => {
    SPOTS.forEach(s => expect(s.name).not.toMatch(/주차/));
    SPOTS.filter(s => !['field', 'gym'].includes(s.id)).flatMap(s => texts(s.missions)).forEach(m => expect(m).not.toMatch(/뛰|달리/));
  });
  it('건강 원칙: 체형·외모·체중 말 없음', () => {
    [...Object.values(MOBS).flatMap(m => [m.name, m.habit]), ...missions]
      .forEach(t => expect(t).not.toMatch(/다이어트|체중|몸무게|칼로리|굶|덜 먹|살 ?빼|날씬|뚱|몸매|외모/));
  });
});

describe('몹이 나타나는 곳 (무작위)', () => {
  const d = '2026-12-23', opt = { from: '', times: { break: [['09:50', '10:00'], ['10:50', '11:00']], lunch: [], after: [], dorm: [['20:00', '21:00']], holiday: [['09:00', '17:00']] }, holidays: [] };
  const who = luck => Object.assign(newState(newPet('튼튼이', statsFromInputs({ cardio: 3, strength: 3, flex: 3, power: 3, height: 160 }), d), d, 0), { luck });
  it('여는 시간에만, 두 곳, 같은 시간에는 그대로', () => {
    const S = who(7), a = wildSpots(S, d, 590, opt);
    expect(a.length).toBe(WILD.count); expect(a).not.toContain('dorm'); expect(wildSpots(S, d, 599, opt)).toEqual(a);
    expect(wildSpots(S, d, 600, opt)).toEqual([]); expect(wildSpots(S, d, 1210, opt)).toEqual(['dorm']);
    const sat = wildSpots(S, '2026-12-26', 600, opt); expect(sat).toHaveLength(WILD.count); expect(sat).not.toContain('dorm');
  });
  it('학생마다 · 시간마다 달라서 한곳에 몰리지 않음', () => {
    const n = {}; let moved = 0;
    for (let i = 1; i <= 600; i++) { const a = wildSpots(who(i), d, 590, opt); a.forEach(id => { n[id] = (n[id] || 0) + 1; }); if (wildSpots(who(i), d, 650, opt).join() !== a.join()) moved++; }
    expect(Object.keys(n).length).toBe(6); Object.values(n).forEach(c => { expect(c).toBeGreaterThan(140); expect(c).toBeLessThan(260); }); // 고르면 200
    expect(moved).toBeGreaterThan(500);
  });
  it('물리친 자리는 비고, 정한 시간이 지나면 다른 곳에 새로 나옴', () => {
    const long = { from: '', times: { ...opt.times, break: [], dorm: [], lunch: [['12:00', '12:50']] }, holidays: [] }, S = who(7), a = wildSpots(S, d, 720, long);
    openSpot(S, d, a[0]); expect(wildSpots(S, d, 721, long)).toEqual([a[1]]); expect(nextWild(S, d, 721, long)).toBe(730);
    const b = wildSpots(S, d, 730, long), c = wildSpots(S, d, 740, long);
    expect(new Set([...a, ...b, ...c]).size).toBe(6); // 30분이면 여섯 곳을 모두 돎
    expect(nextWild(S, d, 765, long)).toBe(null);
  });
  const rule = { from: d, until: '2026-12-24', start: 540, end: 590, spots: ['field', 'gym', 'main'], fixed: false, count: 1, regen: 5, waves: 1 };
  it('선생님 규칙: 고른 장소 · 정한 시간에만, 지정이면 모두에게', () => {
    for (let i = 1; i < 60; i++) { const w = wildSpots(who(i), d, 545, { ...opt, rule }); expect(w.length).toBe(1); expect(rule.spots).toContain(w[0]); }
    expect(wildSpots(who(1), d, 591, { ...opt, rule })).toEqual([]);
    expect(wildSpots(who(1), d, 545, { ...opt, rule: { ...rule, fixed: true } }).sort()).toEqual([...rule.spots].sort());
    expect(wildSpots(who(1), d, 592, { ...opt, rule: { ...rule, start: 0, end: 0 } })).toHaveLength(1); // 원래 여는 시간
    expect(ruleOn({ rule }, '2026-12-24')).toBe(rule); expect(ruleOn({ rule }, '2026-12-25')).toBe(null); expect(ruleOn({}, d)).toBe(null);
  });
  it('사람이 많으면 팀을 나눠 번갈아, 누구나 모든 장소를 만남', () => {
    expect(crowdWaves(300, 5, 20)).toBe(3); expect(crowdWaves(20, 5, 20)).toBe(1); expect(crowdWaves(9999, 1, 10)).toBe(6);
    const r = { ...rule, waves: 3, start: 540, end: 600 }, at = t => { const n = {}; for (let i = 1; i <= 300; i++) wildSpots(who(i), d, t, { ...opt, rule: r }).forEach(id => { n[id] = (n[id] || 0) + 1; }); return n; };
    [540, 545, 550].forEach(t => { const n = Object.values(at(t)); expect(n.reduce((a, b) => a + b)).toBe(100); n.forEach(c => expect(c).toBeLessThan(55)); });
    for (let i = 1; i <= 30; i++) { const seen = new Set(); for (let t = 540; t < 600; t += 5) wildSpots(who(i), d, t, { ...opt, rule: r }).forEach(x => seen.add(x)); expect(seen.size).toBe(3); }
  });
  it('몹 띄우기 QR: 그대로 왕복, 이상한 글자는 거절', () => {
    expect(readRuleQr(makeRuleQr(rule))).toEqual(rule);
    [null, 'TTR1:', { spots: ['parking'] }, { start: 600, end: 590 }, { count: 0 }, { waves: 9 }, { until: '2026-12-01' }, { start: 5, end: 0 }]
      .forEach(x => expect(readRuleQr(x && typeof x === 'object' ? makeRuleQr({ ...rule, ...x }) : x), JSON.stringify(x)).toBe(null));
  });
  it('체험 주소는 시간을 보지 않음', () => expect(wildSpots(who(1), d, 100, { demo: true }).length).toBe(WILD.count));
});

// 좌표는 모두 지어낸 바다 위 값 (실제 학교 아님)
const box = (la, ln, h, w) => [[la, ln], [la, ln + w], [la + h, ln + w], [la + h, ln]];
const fill = ({ school = [], field = [], exclude = [[]] }) => {
  const a = emptyAreas();
  school.forEach(p => addPoint(a, 'school', ...p)); field.forEach(p => addPoint(a, 'field', ...p));
  exclude.forEach((e, i) => { if (i) a.exclude.push([]); e.forEach(p => addPoint(a, 'exclude', ...p)); });
  return a;
};
const SCHOOL = box(10, 20, 0.002, 0.002); // 약 220m × 219m
const PARK = box(10.0001, 20.0001, 0.0003, 0.0003);

describe('학교 QR 글자', () => {
  it('만들고 읽으면 그대로', () => {
    const { code, short } = makeSchoolCode(fill({ school: SCHOOL, field: box(10.001, 20.0005, 0.0005, 0.001), exclude: [PARK, box(10.0015, 20.0015, 0.0002, 0.0002)] }));
    const r = readSchoolCode(code);
    const near = (x, y) => x.flat(3).forEach((v, i) => expect(v).toBeCloseTo(y.flat(3)[i], 6));
    near(r.school, SCHOOL); near(r.field, box(10.001, 20.0005, 0.0005, 0.001)); near(r.exclude, [PARK, box(10.0015, 20.0015, 0.0002, 0.0002)]);
    expect(short).toEqual([]); expect(code.length).toBeLessThan(200); // 폰으로 쉽게 읽히는 크기
  });
  it('남반구·서쪽(음수) 좌표도', () => {
    expect(readSchoolCode(makeSchoolCode(fill({ school: box(-10, -20, 0.002, 0.002) })).code).school[0]).toEqual([-10, -20]);
  });
  it('점이 모자라면 빼고 알림', () => {
    expect(makeSchoolCode(emptyAreas())).toEqual({ code: '', short: [] });
    expect(makeSchoolCode(fill({ school: SCHOOL.slice(0, 2) }))).toEqual({ code: '', short: ['school'] });
    const r = makeSchoolCode(fill({ school: SCHOOL, field: [[10, 20]] }));
    expect(r.short).toEqual(['field']); expect(readSchoolCode(r.code).field).toBe(null);
  });
  it('이상한 글자는 거절', () => {
    [null, '', 'TTM1:gym', 'TTS1:', 'TTS1:s1.2', 'TTS1:s1.2.3.4.5', 'TTS1:f1.2.3.4.5.6', 'TTS1:s1.2.3.4.5.-', 'TTS1:s1.2.3.4.5.6_z1.2.3.4.5.6',
      'TTS1:szzzzzz.2.3.4.5.6', 'TTS2:s1.2.3.4.5.6', 'TTS1:s' + Array(402).fill(1).join('.')].forEach(t => expect(readSchoolCode(t), String(t)).toBe(null));
  });
});

describe('학교 안 확인', () => {
  const area = { school: SCHOOL, field: null, exclude: [PARK] };
  const at = (lat, lng, accuracy = 10) => placeCheck(area, { lat, lng, accuracy });
  it('거리: 안은 0, 밖은 m', () => {
    expect(distanceTo(SCHOOL, [10.001, 20.001])).toBe(0);
    expect(distanceTo(SCHOOL, [9.999, 20.001])).toBeCloseTo(111.3, 0);
  });
  it('ㄱ자 학교: 파인 곳은 밖', () => {
    const L = [[0, 0], [0, 0.002], [0.001, 0.002], [0.001, 0.001], [0.002, 0.001], [0.002, 0]];
    expect(distanceTo(L, [0.0005, 0.0015])).toBe(0);
    expect(distanceTo(L, [0.0015, 0.0015])).toBeGreaterThan(50);
  });
  it('안 · 경계 가까이 · 밖', () => {
    expect(at(10.001, 20.001)).toBe('in');
    expect(at(9.9998, 20.001)).toBe('in');        // 22m 밖: 오차로 봐 줌
    expect(at(9.9996, 20.001)).toBe('out');       // 45m 밖, 오차 10m
    expect(at(9.9996, 20.001, 60)).toBe('in');    // 45m 밖, 건물 안이라 오차 60m
    expect(at(9.99, 20.001, 90)).toBe('out');     // 1km 밖 (집)
  });
  it('주차장은 정확할 때만 막음', () => {
    expect(at(10.0002, 20.0002)).toBe('exclude');
    expect(at(10.0002, 20.0002, 60)).toBe('in');
  });
  it('위치 거부·너무 부정확 → 그냥 엶', () => {
    expect(placeCheck(area, null)).toBe('unknown');
    expect(at(9.9, 20, 3000)).toBe('unknown');
    expect(at(9.9, 20, NaN)).toBe('unknown');
  });
});

describe('여는 시간', () => {
  const opt = { from: '', times: { break: [['10:50', '11:00'], ['09:50', '10:00']], lunch: [['12:50', '13:40']], after: [], dorm: [['19:00', '21:00']], holiday: [['09:00', '17:00']] }, holidays: [['2027-01-01', '2027-02-28'], ['2026-12-25']] };
  const of = id => SPOTS.find(s => s.id === id), t = (h, m) => h * 60 + m;
  it('쉬는 시간·점심만 열리고 수업 시간에는 닫힘', () => {
    const wed = '2026-12-23';
    expect(isOpen(of('gym'), wed, t(9, 50), opt)).toBe(true);
    expect(isOpen(of('gym'), wed, t(10, 0), opt)).toBe(false);
    expect(isOpen(of('gym'), wed, t(13, 39), opt)).toBe(true);
    expect(isOpen(of('gym'), wed, t(19, 30), opt)).toBe(false);
    expect(isOpen(of('dorm'), wed, t(19, 30), opt)).toBe(true);
    expect(spotTimes(of('gym'), wed, opt).map(x => x[0])).toEqual(['09:50', '10:50', '12:50']);
  });
  it('주말·방학·공휴일은 정한 곳만 휴일 시간에', () => {
    ['2026-12-26', '2026-12-27', '2027-01-06', '2026-12-25'].forEach(d => {
      expect(isOpen(of('field'), d, t(10, 0), opt)).toBe(true); expect(isOpen(of('field'), d, t(18, 0), opt)).toBe(false);
      expect(spotTimes(of('gym'), d, opt)).toEqual([['09:00', '17:00']]); expect(spotTimes(of('dorm'), d, opt)).toEqual([]);
    });
  });
  it('빈칸이면 닫힘 · 학생 버튼도 숨김', () => {
    const none = { break: [], lunch: [], after: [], dorm: [], holiday: [] };
    expect(isOpen(of('field'), '2026-12-23', t(12, 0), { from: '', times: none, holidays: [] })).toBe(false);
    expect(spotsReady('2027-03-02', none)).toBe(false); expect(spotsReady('2027-03-02', opt.times)).toBe(true);
  });
  it('채운 시각은 모양이 맞고 시작이 끝보다 앞', () => {
    Object.values(OPEN_TIMES).flat().forEach(([a, b]) => { expect(a).toMatch(/^\d\d:\d\d$/); expect(b).toMatch(/^\d\d:\d\d$/); expect(a < b).toBe(true); });
  });
});

describe('맨몸운동 미션', () => {
  const d = '2026-12-23', who = luck => ({ luck }), of = id => SPOTS.find(s => s.id === id);
  it('장소 미션 + 서로 다른 체력 2개, 다시 열어도 그대로, 급식실은 없음', () => {
    SPOTS.forEach(s => { for (let i = 1; i < 40; i++) {
      const own = encounter(s, d).missions.length, a = missionsFor(who(i), s, d), body = a.slice(own);
      expect(body.length).toBe(s.id === 'cafeteria' ? 0 : BODY_PICK); expect(new Set(body.map(m => m.stat)).size).toBe(body.length);
      expect(missionsFor(who(i), s, d)).toEqual(a); body.forEach(m => expect(BODY_AT[s.id]).toContain(m.at));
    } });
  });
  it('학생과 날이 바뀌면 달라지고, 모든 맨몸운동이 한 번은 나옴', () => {
    const seen = new Set(); for (let i = 1; i < 300; i++) ['gym', 'field', 'dorm'].forEach(id => missionsFor(who(i), of(id), d).forEach(m => seen.add(m.text)));
    BODY_MISSIONS.forEach(m => expect(seen, m.text).toContain(m.text));
    expect(new Set(Array.from({ length: 20 }, (_, i) => JSON.stringify(missionsFor(who(5), of('gym'), `2026-12-${10 + i}`)))).size).toBeGreaterThan(10);
  });
  it('모든 맨몸운동에 횟수나 시간이 있고, 짧은 미션은 더 적음', () => BODY_MISSIONS.forEach(m => {
    const n = t => Number(/(\d+)(번|초)(?!.*\d+번)/.exec(t)[1]);
    expect(m.text).toMatch(/\d+(번|초|분)/); expect(m.easy.replace(/\d+/g, '#')).toBe(m.text.replace(/\d+/g, '#'));
    expect(n(m.easy)).toBeLessThan(n(m.text));
  }));
  it('안전: 뛰는 것은 운동장·체육관만, 바닥 운동은 체육관·기숙사만', () => {
    BODY_MISSIONS.filter(m => m.at !== 'jump').forEach(m => expect(m.text).not.toMatch(/뛰|달리/));
    Object.entries(BODY_AT).forEach(([id, at]) => { if (at.includes('jump')) expect(['field', 'gym']).toContain(id); if (at.includes('floor')) expect(['gym', 'dorm']).toContain(id); });
  });
});

describe('우리 학교 여는 날 · 시각', () => {
  const of = id => SPOTS.find(s => s.id === id), g = d => spotTimes(of('gym'), d).length;
  it('2027-03-02 부터 하루 종일, 주말 · 방학에도 엶. 기숙사는 QR 로만', () => {
    expect(spotsReady('2027-03-01')).toBe(false); expect(spotsReady('2027-03-02')).toBe(true);
    ['2026-12-28', '2027-03-01'].forEach(d => expect(g(d), d).toBe(0));
    ['2027-03-02', '2027-03-06', '2027-05-05', '2027-07-25', '2028-01-03'].forEach(d => {
      expect(g(d), d).toBe(1); expect(isOpen(of('dorm'), d, 720), d).toBe(false);
      [0, 540, 1439].forEach(m => { expect(isOpen(of('gym'), d, m), d).toBe(true); expect(wildSpots({ logs: {}, luck: 7 }, d, m), d).toHaveLength(WILD.count); });
    });
  });
  it('여는 날 전에도 선생님이 띄운 몹은 나옴', () => expect(spotTimes(of('gym'), '2026-12-28', { rule: { spots: ['gym'], start: 600, end: 660 } })).toEqual([['10:00', '11:00']]));
});

describe('횟수 세기', () => {
  /** 신호 만들기: f(초) = 세로 가속도(m/s²). 60Hz, 작은 떨림 포함 */
  const run = (kind, sec, f) => { const c = repCounter(kind); let n = 0; for (let i = 0; i <= sec * 60; i++) n = c(Math.max(0, 9.81 + f(i / 60) + Math.sin(i * 7.3) * 0.25), i * 1000 / 60); return n; };
  const squat = (T, depth = 0.35) => t => -depth / 2 * (2 * Math.PI / T) ** 2 * Math.cos(2 * Math.PI * t / T); // 섰다 앉았다 (높이 = 코사인)
  const jump = every => t => { const p = t % every; return p < 0.2 ? -9.81 : p < 0.3 ? 14 : 0; };             // 0.2초 떠 있고 내려앉음
  it('스쿼트: 한 번에 1.5~3초면 거의 그대로 셈', () => [1.5, 2, 3].forEach(T => expect(Math.abs(run('squat', T * 15, squat(T)) - 15), T + '초').toBeLessThanOrEqual(1)));
  it('팔 벌려 뛰기는 두 번 뛰어 1회, 스쿼트 점프는 한 번 뛰어 1회', () => {
    expect(run('jack', 30, jump(0.5))).toBeGreaterThanOrEqual(29); expect(run('jack', 30, jump(0.5))).toBeLessThanOrEqual(30);
    expect(Math.abs(run('hop', 20, jump(2)) - 10)).toBeLessThanOrEqual(1);
  });
  it('가만히 들고 있거나 살짝 흔들리면 세지 않음', () => Object.keys(MOTION).forEach(k => { expect(run(k, 30, () => 0), k).toBe(0); expect(run(k, 30, t => 0.4 * Math.sin(2 * Math.PI * t)), k).toBe(0); }));
  it('세는 미션은 횟수가 있고, 다 세지 않으면 물리칠 수 없음', () => {
    const list = BODY_MISSIONS.filter(m => m.motion); expect(list.length).toBe(4);
    list.forEach(m => { expect(MOTION).toHaveProperty(m.motion); expect(missionReps(m, m.easy)).toBeLessThan(missionReps(m, m.text)); expect(missionTime(m.text)).toBe(null); });
    expect(missionReps(list[0], '스쿼트 15번')).toBe(15); expect(missionReps({ text: '런지 10번' }, '런지 10번')).toBe(0);
    const d = '2026-12-23', S = newState(newPet('튼튼이', statsFromInputs({ cardio: 3, strength: 3, flex: 3, power: 3, height: 160 }), d), d, 0);
    openSpot(S, d, 'gym'); expect(beatSpot(S, d, 'gym', list[0])).toEqual({ ok: false, reason: 'count' }); expect(beatSpot(S, d, 'gym', list[0], true).ok).toBe(true);
  });
});

describe('시간 미션', () => {
  it('글에서 시간과 횟수를 읽음', () => {
    expect(missionTime('벽에 등 대고 무릎 굽혀 앉아 30초 버티기')).toEqual({ sec: 30, sets: 1, both: false });
    expect(missionTime('제자리 걷기 1분')).toMatchObject({ sec: 60, sets: 1 });
    expect(missionTime('한 발로 서서 양쪽 20초씩 버티기')).toEqual({ sec: 20, sets: 2, both: true });
    expect(missionTime('엎드려 팔다리 들고 10초 버티기 3번')).toMatchObject({ sec: 10, sets: 3 });
    expect(missionTime('두 팔 위로 뻗어 기지개 10초씩 3번')).toMatchObject({ sec: 10, sets: 3 });
    expect(missionTime('스쿼트 15번')).toBe(null);
  });
  it("'초·분' 이 들어간 미션은 모두 2분 안에 잼", () => missions.filter(t => /초|분/.test(t)).forEach(t => { const m = missionTime(t); expect(m, t).toBeTruthy(); expect(m.sec * m.sets).toBeLessThanOrEqual(120); }));
  it('다 재지 않으면 물리칠 수 없음', () => {
    const d = '2026-12-23', S = newState(newPet('튼튼이', statsFromInputs({ cardio: 3, strength: 3, flex: 3, power: 3, height: 160 }), d), d, 0), m = { text: '플랭크 30초' };
    openSpot(S, d, 'gym'); expect(beatSpot(S, d, 'gym', m)).toEqual({ ok: false, reason: 'time' }); expect(beatSpot(S, d, 'gym', m, true).ok).toBe(true);
  });
});

describe('몹 만나기 · 열기', () => {
  it('체육관 보스는 월요일마다 바뀌고 4주에 한 바퀴', () => {
    const gym = SPOTS.find(s => s.id === 'gym'), name = d => encounter(gym, d).mob.name;
    expect(name('2026-12-21')).toBe(name('2026-12-27'));
    expect(new Set(['2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11'].map(name)).size).toBe(4);
    expect(name('2027-01-18')).toBe(name('2026-12-21'));
    expect(name('2025-12-29')).toBeTruthy(); // 기준일 앞이어도 됨
  });
  it('하루 한 번, 스팟 이름만 남고 하루 정산 뒤에도 남음', () => {
    const d = '2026-12-23', S = newState(newPet('튼튼이', statsFromInputs({ cardio: 3, strength: 3, flex: 3, power: 3, height: 160 }), d), d, 0);
    expect(openSpot(S, d, 'gym')).toBe(true); expect(openSpot(S, d, 'gym')).toBe(false); expect(openSpot(S, d, 'main')).toBe(true);
    expect(S.logs[d].spots).toEqual(['gym', 'main']);
    evaluate(S, '2026-12-24');
    expect(openedToday(S, d)).toEqual(['gym', 'main']); expect(openedToday(S, '2026-12-24')).toEqual([]);
  });
});

describe('물리치기', () => {
  const d = '2026-12-23', of = id => SPOTS.find(s => s.id === id);
  const start = (g = {}) => newState(newPet('튼튼이', statsFromInputs({ cardio: 3, strength: 3, flex: 3, power: 3, height: 160, ...g }), d), d, 0);
  const play = (S, id, day = d) => { openSpot(S, day, id); const m = encounter(of(id), day).missions.find(x => !x.walk && !x.meal); return beatSpot(S, day, id, m, true); };
  it('코인·경험치·몹 도감, 하루 한 번', () => {
    const S = start();
    expect(beatSpot(S, d, 'main', of('main').missions[0])).toEqual({ ok: false, reason: 'closed' }); // QR 을 안 찍음
    expect(play(S, 'main')).toEqual({ ok: true, ...SPOT_REWARD.spot, grew: false, isNew: true, rare: false, medal: null, full: false });
    expect(play(S, 'main')).toEqual({ ok: false, reason: 'done' });
    expect(S.coins).toBe(SPOT_REWARD.spot.coin); expect(S.pet.xp).toBe(SPOT_REWARD.spot.xp); expect(S.mobs).toEqual(['elevator']);
    expect(play(S, 'main', '2026-12-24')).toMatchObject({ ok: true, isNew: false });
  });
  const days = (from, n) => Array.from({ length: n }, (_, i) => new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10));
  it('같은 몹을 거듭 물리치면 메달, 예전 기록은 1번으로 봄', () => {
    const S = start(); S.mobs = ['elevator']; expect(killsOf(S, 'elevator')).toBe(1); expect(medalOf(S, 'elevator').next[0]).toBe(5);
    const got = days('2027-03-02', 30).map(x => play(S, 'main', x)).map(r => r.medal && r.medal[1]);
    expect(got.filter(Boolean)).toEqual(['동메달', '은메달', '금메달']); expect(got[3]).toBe('동메달'); expect(medalOf(S, 'elevator').next).toBe(null);
  });
  it('희귀 몹: 열두 번에 한 번쯤, 코인 3배, 다시 봐도 그대로', () => {
    const S = start(), all = days('2027-01-01', 1200), hit = all.filter(x => isRare(S, of('main'), x));
    expect(hit.length).toBeGreaterThan(60); expect(hit.length).toBeLessThan(145); expect(isRare(S, of('main'), hit[0])).toBe(true);
    expect(play(S, 'main', hit[0])).toMatchObject({ rare: true, coin: SPOT_REWARD.spot.coin * 3 }); expect(S.shiny).toEqual(['elevator']);
  });
  it('도감 완성: 기숙사 몹 없이도, 한 번만, 다시 시작해도 남음', () => {
    const S = start(); S.mobs = Object.keys(MOBS).filter(id => !['elevator', 'allnight'].includes(id)); expect(dexFull(S)).toBe(false);
    expect(play(S, 'main')).toMatchObject({ full: true, coin: SPOT_REWARD.spot.coin + DEX_REWARD.coin });
    expect(S.titles).toEqual([DEX_REWARD.title]); expect(S.items.owned).toContain(DEX_REWARD.item); expect(play(S, 'main', '2026-12-24').full).toBe(false);
    const N = applyKeep(start(), JSON.parse(JSON.stringify(keepOnRestart(S)))); expect(N.titles).toEqual([DEX_REWARD.title]); expect(N.kills.elevator).toBe(2); expect(play(N, 'main').full).toBe(false);
  });
  it('하루 경험치 상한, 코인은 계속', () => {
    const S = start(), r = ['gym', 'main', 'annex_a', 'annex_b', 'field'].map(id => play(S, id));
    expect(r.reduce((a, x) => a + x.xp, 0)).toBe(SPOT_DAILY_XP_MAX); expect(S.pet.xp).toBe(SPOT_DAILY_XP_MAX);
    expect(r.at(-1)).toMatchObject({ ok: true, xp: 0, coin: SPOT_REWARD.spot.coin });
  });
  it('기숙사는 경험치 없이 코인만 (통학생과 공정)', () => {
    const S = start(); expect(play(S, 'dorm')).toMatchObject({ xp: 0, coin: SPOT_REWARD.dorm.coin }); expect(S.pet.xp).toBe(0);
  });
  it('자고 있으면 깨어나지 않고 코인만', () => {
    const S = start(); S.pet.sleeping = true; S.pet.hp = 0;
    expect(play(S, 'main')).toMatchObject({ ok: true, xp: 0 }); expect(S.pet).toMatchObject({ sleeping: true, hp: 0, xp: 0 });
  });
  it('경험치가 차면 자람', () => { const S = start(); S.pet.xp = 18; expect(play(S, 'main').grew).toBe(true); });
  it('급식실: 급식을 균형식으로 인증해야', () => {
    const S = start(), m = of('cafeteria').missions[0], meal = (slot, place, groups) => certMeal(S, d, { slot, place, groups: new Set(groups), drink: '물' });
    openSpot(S, d, 'cafeteria');
    meal('아침', '집밥', ['곡류', '단백질', '채소']); expect(beatSpot(S, d, 'cafeteria', m).reason).toBe('meal');
    meal('점심', '급식', ['곡류', '단백질', '채소']); expect(beatSpot(S, d, 'cafeteria', m).ok).toBe(true);
  });
  it('걷기 미션은 다 걸어야', () => {
    const S = start(), m = of('field').missions.find(x => x.walk); openSpot(S, d, 'field');
    expect(beatSpot(S, d, 'field', m).reason).toBe('walk'); expect(beatSpot(S, d, 'field', m, true).ok).toBe(true);
  });
  it('능력치가 높으면 짧은 미션, 보상은 같음', () => {
    const hi = start({ flex: 1 }), lo = start({ flex: 5 }), enc = encounter(of('annex_a'), d);
    expect(isEasy(hi, { ...enc.missions[0], stat: enc.stat })).toBe(true); expect(isEasy(lo, { ...enc.missions[0], stat: enc.stat })).toBe(false);
    expect(play(hi, 'annex_a')).toEqual(play(lo, 'annex_a'));
  });
  it('다시 시작해도 몹 도감은 남고, 예전 저장(몹 없음)도 됨', () => {
    const S = start(); play(S, 'main');
    expect(applyKeep(start(), JSON.parse(JSON.stringify(keepOnRestart(S)))).mobs).toEqual(['elevator']);
    expect(applyKeep(start(), { coins: 1, dex: [], items: null }).mobs).toBeUndefined();
    expect(beatenToday(S, d)).toEqual(['main']);
  });
});

describe('운동장 걷기', () => {
  const area = box(10, 20, 0.001, 0.001); // 약 111m × 110m
  const go = (pts, step, acc = 8) => pts.reduce((w, [la, ln], i) => addWalk(w, { lat: la, lng: ln, accuracy: acc, t: i * step * 1000 }, area), { m: 0, last: null });
  const line = Array.from({ length: 10 }, (_, i) => [10 + i * 0.0001, 20.0005]); // 11.1m 씩 → 100m
  it('걷는 속도면 거리로 셈', () => expect(go(line, 9).m).toBeCloseTo(100.2, 0));
  it('시속 15km 넘으면 안 셈', () => expect(go(line, 2).m).toBe(0));
  it('서서 흔들리는 위치·부정확한 위치·운동장 밖은 안 셈', () => {
    expect(go(Array.from({ length: 50 }, (_, i) => [10.0005 + (i % 2) * 0.00004, 20.0005]), 2).m).toBe(0);
    expect(go(line, 9, 40).m).toBe(0);
    expect(go(line.map(([a, b]) => [a + 0.01, b]), 9).m).toBe(0);
  });
  it('한 바퀴 거리: 둘레의 80%, 최소·최대, 등록 안 했으면 기본', () => {
    expect(lapGoal(area)).toBe(350); expect(lapGoal(box(10, 20, 0.0001, 0.0001))).toBe(100); expect(lapGoal(box(10, 20, 0.01, 0.01))).toBe(400); expect(lapGoal(null)).toBe(200);
  });
});

it('선생님 도구는 처음부터 숨김', () => {
  expect(readFileSync(new URL('../index.html', import.meta.url), 'utf8')).toMatch(/id="teacher" hidden>/);
});
