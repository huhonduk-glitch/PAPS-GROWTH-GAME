import { describe, it, expect } from 'vitest';
import { MAP_W, MAP_H, PINS, BUILDINGS } from '../src/config/map.js';
import { SPOTS } from '../src/config/spots.js';

describe('픽셀 지도', () => {
  const ids = SPOTS.map(s => s.id).sort();
  it('모든 스팟에 이름표와 건물이 있음 (운동장은 건물 없음)', () => {
    expect(Object.keys(PINS).sort()).toEqual(ids);
    expect([...new Set(BUILDINGS.map(b => b.spot).filter(Boolean)), 'field'].sort()).toEqual(ids);
  });
  it('이름표는 지도 안에 있고, 휴대폰(지도 폭 280px)에서도 서로 겹치지 않음', () => {
    const k = 280 / MAP_W, all = Object.entries(PINS);
    all.forEach(([id, [x, y]], i) => {
      expect(x > 10 && x < MAP_W - 10 && y > 10 && y < MAP_H - 10, id).toBe(true);
      all.slice(i + 1).forEach(([id2, [x2, y2]]) => expect(Math.max(Math.abs(x - x2), Math.abs(y - y2)) * k, `${id}-${id2}`).toBeGreaterThanOrEqual(48));
    });
  });
});
