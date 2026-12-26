// 픽셀 학교 지도 그리기. 배치는 config/map.js, 상태는 받기만 한다. 학생 위치는 그리지 않는다.
import { MAP_ROWS, MAP_SPOTS } from './config/map.js';

export const TILE = 8, COLS = MAP_ROWS[0].length, ROWS = MAP_ROWS.length;

/** 스팟마다 차지한 네모 (타일 단위) [{id, x, y, w, h, roof?, field?}] */
export function mapBoxes(rows = MAP_ROWS) {
  return Object.entries(MAP_SPOTS).map(([ch, s]) => {
    const y = rows.findIndex(r => r.includes(ch)), x = y < 0 ? -1 : rows[y].indexOf(ch);
    return { ...s, x, y, w: y < 0 ? 0 : rows[y].lastIndexOf(ch) - x + 1, h: rows.filter(r => r.includes(ch)).length };
  });
}

const css = ([r, g, b]) => `rgb(${r},${g},${b})`;
const GRAY = [150, 158, 166], WALL = [250, 240, 220], WINDOW = [140, 186, 214], INK = [58, 54, 72];
const dim = (c, off) => (off ? c.map((v, i) => Math.round(v + (GRAY[i] - v) * 0.6)) : c);

/** lit: 색을 살릴 스팟 id 들 (나머지는 흐리게 = 지금 닫힘) */
export function drawMap(ctx, lit) {
  const box = (c, x, y, w, h) => { ctx.fillStyle = css(c); ctx.fillRect(x, y, w, h); };
  MAP_ROWS.forEach((row, ty) => [...row].forEach((ch, tx) => {
    const x = tx * TILE, y = ty * TILE;
    if (ch === '#') { box([226, 208, 168], x, y, TILE, TILE); box([208, 188, 146], x + (tx * 3 + ty) % 6, y + 3, 2, 1); return; }
    box((tx + ty) % 2 ? [150, 200, 122] : [142, 193, 115], x, y, TILE, TILE);
    if (ch === 'T') { box([120, 84, 56], x + 3, y + 5, 2, 3); box([62, 128, 78], x + 1, y + 1, 6, 4); box([88, 156, 96], x + 2, y, 4, 3); }
  }));
  mapBoxes().forEach(b => {
    const off = !lit.has(b.id), x = b.x * TILE, y = b.y * TILE, w = b.w * TILE, h = b.h * TILE;
    if (b.field) { // 트랙과 잔디
      box(dim([214, 128, 92], off), x, y + 2, w, h - 4); box(dim([214, 128, 92], off), x + 2, y, w - 4, h);
      box(dim([240, 214, 196], off), x + 4, y + 4, w - 8, h - 8); box(dim([116, 184, 104], off), x + 5, y + 5, w - 10, h - 10);
      box(dim([232, 244, 226], off), x + w / 2, y + 5, 1, h - 10);
      return;
    }
    const roof = h >> 1;
    box(INK, x + 1, y + 1, w - 2, h - 2);
    box(dim(b.roof, off), x + 2, y + 2, w - 4, roof - 2);
    box(dim(b.roof.map(v => v * 0.82), off), x + 2, y + roof - 2, w - 4, 2);
    box(dim(WALL, off), x + 2, y + roof, w - 4, h - roof - 2);
    for (let wx = x + 5; wx + 4 <= x + w - 4; wx += 7) box(dim(WINDOW, off), wx, y + roof + 4, 4, 4);
  });
}
