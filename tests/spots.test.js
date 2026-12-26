import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import qrcode from 'qrcode-generator';
import jsQR from 'jsqr';
import { SPOTS, MOBS, WEEKLY_BOSSES, OPEN_TIMES, HOLIDAY_SPOTS } from '../src/config/spots.js';
import { spotQrText, readSpotQr, emptyAreas, addPoint, areasText } from '../src/spots.js';

const missions = [...SPOTS.flatMap(s => s.missions || []), ...WEEKLY_BOSSES.map(b => b.mission)];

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
    SPOTS.filter(s => !['field', 'gym'].includes(s.id)).flatMap(s => s.missions).forEach(m => expect(m).not.toMatch(/뛰|달리/));
  });
  it('건강 원칙: 체형·외모·체중 말 없음', () => {
    [...Object.values(MOBS).flatMap(m => [m.name, m.habit]), ...missions]
      .forEach(t => expect(t).not.toMatch(/다이어트|체중|몸무게|칼로리|굶|덜 먹|살 ?빼|날씬|뚱|몸매|외모/));
  });
});

describe('스팟 QR', () => {
  it('포스터 QR 그림을 실제로 읽으면 그 스팟', () => {
    SPOTS.forEach(s => {
      const qr = qrcode(0, 'Q'); qr.addData(spotQrText(s.id)); qr.make();
      const n = qr.getModuleCount(), k = 4, w = (n + 8) * k, px = new Uint8ClampedArray(w * w * 4).fill(255);
      for (let y = 0; y < n * k; y++) for (let x = 0; x < n * k; x++) {
        if (qr.isDark(Math.floor(y / k), Math.floor(x / k))) px.fill(0, ((y + 4 * k) * w + x + 4 * k) * 4, ((y + 4 * k) * w + x + 4 * k) * 4 + 3);
      }
      expect(readSpotQr(jsQR(px, w, w).data)).toEqual({ ok: true, spot: s });
    });
  });
  it('다른 QR 은 거절', () => {
    expect(readSpotQr('ABSH-SU4').reason).toBe('format');
    expect(readSpotQr('https://example.com').reason).toBe('format');
    expect(readSpotQr(null).reason).toBe('format');
    expect(readSpotQr('TTM2:gym').reason).toBe('version');
    expect(readSpotQr('TTM1:parking').reason).toBe('unknown');
  });
});

describe('학교 영역 등록', () => {
  it('점 3개부터 영역이 되고, 모자란 곳은 알려 줌', () => {
    const a = emptyAreas();
    [[1.123456, 2], [1, 3], [2, 3]].forEach(p => addPoint(a, 'school', ...p));
    addPoint(a, 'field', 1, 1);
    const { text, short } = areasText(a);
    expect(JSON.parse(text)).toEqual({ school: [[1.12346, 2], [1, 3], [2, 3]], field: null, exclude: [] });
    expect(short).toEqual(['field']);
  });
  it('제외할 곳은 여러 개', () => {
    const a = emptyAreas(), tri = [[0, 0], [0, 1], [1, 1]];
    tri.forEach(p => addPoint(a, 'exclude', ...p)); a.exclude.push([]); tri.forEach(p => addPoint(a, 'exclude', ...p));
    expect(JSON.parse(areasText(a).text).exclude).toEqual([tri, tri]);
  });
});

it('선생님 도구는 처음부터 숨김', () => {
  expect(readFileSync(new URL('../index.html', import.meta.url), 'utf8')).toMatch(/id="teacher" hidden>/);
});
