import { describe, it, expect } from 'vitest';
import { bestStreak, keepOnRestart, applyKeep, newPet, newState, statsFromInputs, itemOf, addDay, certExercise, certMeal, GROUP_KEYS, evaluate } from '../src/game.js';
import { startPaps, recordPaps, sealNote, openNote, sealedNote, openedNotes, albumOf } from '../src/season.js';
import { makeClassQr, readClassQr, attendClass, teacherQuest, finishTeacherQuest, badQuest } from '../src/classqr.js';
import { SEASON_COIN, SEASON_REWARDS, CLASS_QR_COIN, CLASS_QR_DAILY_MAX, TEACHER_QUEST_COIN, CAPSULE_MAX } from '../src/config/game.js';

const D = '2026-12-23', G = (cardio, strength, flex, power) => ({ cardio, strength, flex, power });
const base = (g = G(3, 3, 3, 3)) => newState(newPet('튼튼이', statsFromInputs({ ...g, height: 160 }), D), D, 0);

describe('PAPS 재측정 시즌', () => {
  it('오른 종목 수만큼 칭호·코인·한정 아이템', () => {
    const S = base(); startPaps(S, G(3, 3, 3, 3), '2026-05-01', true);
    const r = recordPaps(S, G(2, 3, 1, 4), '2026-10-01', true);
    expect(r).toEqual({ season: true, up: ['cardio', 'flex'], down: ['power'], title: SEASON_REWARDS[1].title, coin: SEASON_COIN * 2, item: SEASON_REWARDS[1].item });
    expect(S.coins).toBe(SEASON_COIN * 2); expect(S.titles).toEqual([SEASON_REWARDS[1].title]); expect(S.items.owned).toContain(SEASON_REWARDS[1].item);
  });
  it('떨어져도 벌칙 없음', () => {
    const S = base(); S.coins = 7; startPaps(S, G(2, 2, 2, 2), '2026-05-01', true);
    expect(recordPaps(S, G(3, 4, 2, 5), '2026-10-01', true)).toMatchObject({ season: true, up: [], title: null, coin: 0 });
    expect(S.coins).toBe(7);
  });
  it('손으로 고친 등급·같은 코드·예전 측정은 보상 없음', () => {
    const S = base(); startPaps(S, G(3, 3, 3, 3), '2026-05-01', true);
    expect(recordPaps(S, G(1, 1, 1, 1), '2026-10-02').season).toBe(false);
    expect(recordPaps(S, G(1, 1, 1, 1), '2026-04-01', true).season).toBe(false);
    expect(recordPaps(S, G(2, 3, 3, 3), '2026-10-01', true).up).toEqual(['cardio']);
    expect(recordPaps(S, G(2, 3, 3, 3), '2026-10-01', true).season).toBe(false);
    expect(S.coins).toBe(SEASON_COIN);
  });
  it('빈 등급은 비교하지 않고, 등급 기록 없는 예전 저장은 능력치에서 되돌림', () => {
    const S = base(G(4, 3, 3, 3));
    expect(recordPaps(S, { cardio: 3, strength: 1, flex: null, power: 3 }, '2027-05-01', true).up).toEqual(['cardio']); // 근력은 되돌릴 수 없어 비교 안 함
  });
  it('보상 아이템이 모두 있고 상점에서는 못 삼', () => SEASON_REWARDS.forEach(r => expect(itemOf(r.item)).toMatchObject({ limited: true, price: null })));
});

describe('미래의 나에게', () => {
  it('쓴 날은 안 열리고, 다시 재는 날 한 번 열림', () => {
    const S = base(); expect(sealNote(S, D, '   ')).toBe(false); expect(sealNote(S, D, ' 5월엔 더 멀리! ')).toBe(true);
    expect(openNote(S, D)).toBe(null); expect(sealedNote(S).text).toBe('5월엔 더 멀리!');
    expect(openNote(S, addDay(D, 90)).text).toBe('5월엔 더 멀리!'); expect(openNote(S, addDay(D, 91))).toBe(null);
    sealNote(S, addDay(D, 90), 'x'.repeat(500)); expect(sealedNote(S).text.length).toBe(CAPSULE_MAX); expect(openedNotes(S).length).toBe(1);
  });
});

describe('튼튼 앨범', () => {
  it('운동·무지개·연속 기록·등급 변화, 몸 정보는 없음', () => {
    const S = base(); startPaps(S, G(3, 3, 3, 3), D, true);
    for (let i = 0; i < 3; i++) {
      const d = addDay(D, i);
      certExercise(S, d, { kind: i ? '줄넘기' : '달리기', min: 30, int: 2, start: '10:00', amount: {}, proof: 'self' });
      certMeal(S, d, { slot: '점심', place: '급식', groups: new Set(GROUP_KEYS), drink: '물' });
      evaluate(S, addDay(d, 1));
    }
    recordPaps(S, G(2, 3, 3, 3), '2027-05-01', true);
    const A = albumOf(S, addDay(D, 10));
    expect(A).toMatchObject({ days: 11, best: 3, rainbow: 3, top: { kind: '줄넘기', min: 60 }, first: { grades: { cardio: 3 } }, last: { grades: { cardio: 2 } } });
    expect(JSON.stringify(A)).not.toMatch(/height|weight|muscle/);
    expect(albumOf(base(), D)).toMatchObject({ top: null, best: 0, rainbow: 0 });
  });
});

describe('오늘 수업 QR · 선생님 퀘스트', () => {
  const q = { cls: '2-3 체육', date: D, period: 3, start: 640, end: 690, quest: '이번 주 줄넘기 100번 | 도전', until: '2026-12-25' };
  it('그날 그 시간에만', () => {
    const t = makeClassQr(q);
    expect(readClassQr(t, D, 650)).toEqual({ ok: true, ...q });
    expect(readClassQr(t, '2026-12-24', 650).reason).toBe('day'); expect(readClassQr(t, D, 639).reason).toBe('time'); expect(readClassQr(t, D, 690).reason).toBe('time');
  });
  it('이상한 글자 거절', () => {
    [null, '', 'TTM1:gym', 'TTC1:%E0%A4%A', 'TTC1:a|b', makeClassQr({ ...q, end: 1000 }), makeClassQr({ ...q, period: 0 }), makeClassQr({ ...q, quest: 'x'.repeat(31) }), makeClassQr({ ...q, quest: '3kg 감량하기' })]
      .forEach(t => expect(readClassQr(t, D, 650), String(t)).toEqual({ ok: false, reason: 'format' }));
    expect(badQuest('저녁 굶기')).toBe(true); expect(badQuest('물 마시기')).toBe(false);
  });
  it('교시마다 한 번, 하루 상한, 코인만', () => {
    const S = base();
    expect(attendClass(S, D, q)).toEqual({ ok: true, coin: CLASS_QR_COIN, quest: true }); expect(attendClass(S, D, q)).toMatchObject({ ok: false, reason: 'done' });
    for (let p = 4; p < 4 + CLASS_QR_DAILY_MAX; p++) attendClass(S, D, { ...q, period: p });
    expect(S.logs[D].classes.length).toBe(CLASS_QR_DAILY_MAX); expect(S.coins).toBe(CLASS_QR_COIN * CLASS_QR_DAILY_MAX); expect(S.pet.xp).toBe(0);
  });
  it('선생님 퀘스트: 끝나는 날까지 날마다 한 번', () => {
    const S = base(); attendClass(S, D, q); const c = S.coins;
    expect(finishTeacherQuest(S, D)).toBe(TEACHER_QUEST_COIN); expect(finishTeacherQuest(S, D)).toBe(0); expect(teacherQuest(S, D).done).toBe(true);
    expect(finishTeacherQuest(S, '2026-12-25')).toBe(TEACHER_QUEST_COIN); expect(teacherQuest(S, '2026-12-26')).toBe(null); expect(S.coins).toBe(c + 2 * TEACHER_QUEST_COIN);
  });
});

describe('연속 기록 배지', () => {
  it('끊겨도, 다시 시작해도 가장 길었던 기록이 남음', () => {
    const S = base();
    for (let i = 0; i < 3; i++) {
      const d = addDay(D, i);
      certExercise(S, d, { kind: '달리기', min: 30, int: 2, start: '10:00', amount: {}, proof: 'self' });
      certMeal(S, d, { slot: '점심', place: '급식', groups: new Set(GROUP_KEYS), drink: '물' });
      evaluate(S, addDay(d, 1));
    }
    evaluate(S, addDay(D, 9));
    expect(bestStreak(S, addDay(D, 9))).toBe(3);
    S.best = bestStreak(S, addDay(D, 9));
    const N = applyKeep(base(), keepOnRestart(S));
    expect(bestStreak(N, D)).toBe(3);
    expect(keepOnRestart(base())).not.toHaveProperty('best');
  });
});
