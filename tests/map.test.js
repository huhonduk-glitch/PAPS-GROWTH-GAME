import { describe, it, expect } from 'vitest';
import { MAP_ROWS, MAP_SPOTS } from '../src/config/map.js';
import { SPOTS } from '../src/config/spots.js';
import { mapBoxes } from '../src/map.js';

describe('픽셀 지도', () => {
  it('줄 길이가 같고 아는 글자만', () => {
    MAP_ROWS.forEach(r => { expect(r.length).toBe(MAP_ROWS[0].length); [...r].forEach(c => expect('.#T' + Object.keys(MAP_SPOTS).join('')).toContain(c)); });
  });
  it('모든 스팟이 한 번씩', () => {
    expect(mapBoxes().map(b => b.id).sort()).toEqual(SPOTS.map(s => s.id).sort());
  });
  it('스팟은 네모 한 덩어리이고 누르기 쉬운 크기', () => {
    const chars = Object.keys(MAP_SPOTS);
    mapBoxes().forEach((b, i) => {
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) expect(MAP_ROWS[y][x], `${b.id} ${x},${y}`).toBe(chars[i]);
      expect(MAP_ROWS.join('').split(chars[i]).length - 1).toBe(b.w * b.h);
      expect(b.w).toBeGreaterThanOrEqual(5); expect(b.h).toBeGreaterThanOrEqual(4);
    });
  });
});
