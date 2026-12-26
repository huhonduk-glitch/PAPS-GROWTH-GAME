// 픽셀 학교 지도 그리기. 배치는 config/map.js, 상태는 받기만 한다. 학생 위치는 그리지 않는다.
import { MAP_W, MAP_H, MAP_TOP, BUILDINGS, TREES, PALMS } from './config/map.js';

const css = ([r, g, b]) => `rgb(${r | 0},${g | 0},${b | 0})`;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const GRAY = [150, 158, 166], INK = [58, 54, 72], GLASS = [96, 140, 172];
const GRASS = [142, 190, 112], SOIL = [150, 128, 92], PAVE = [212, 172, 138];

/** lit: 색을 살릴 스팟 id 들 (나머지는 흐리게 = 지금 닫힘) */
export function drawMap(ctx, lit) {
  const box = (c, x, y, w, h) => { ctx.fillStyle = css(c); ctx.fillRect(x, y, w, h); };
  /** 다각형을 한 줄씩 채움 (가장자리가 번지지 않는 픽셀 모양) */
  const poly = (c, pts) => {
    for (let y = Math.min(...pts.map(p => p[1])); y < Math.max(...pts.map(p => p[1])); y++) {
      const xs = pts.flatMap(([x1, y1], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return (y1 <= y) !== (y2 <= y) ? [Math.round(x1 + (y - y1) * (x2 - x1) / (y2 - y1))] : []; }).sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) box(c, xs[i], y, xs[i + 1] - xs[i], 1);
    }
  };
  const round = (c, x, y, w, h, r) => { for (let i = 0; i < h; i++) { const d = Math.max(0, r - Math.min(i, h - 1 - i)), k = Math.round(r - Math.sqrt(r * r - d * d)); box(c, x + k, y + i, w - 2 * k, 1); } };
  const tree = (x, y, r) => { round([52, 104, 62], x - r, y - r + 1, 2 * r, 2 * r, r); round([78, 146, 82], x - r, y - r, 2 * r, 2 * r - 1, r); box([112, 176, 104], x - (r >> 1), y - r + 1, Math.max(1, r - 1), 1); };

  ctx.setTransform(1, 0, 0, 1, 0, MAP_TOP);
  // 바탕: 학교 둘레는 귤밭, 학교 안은 잔디
  box(SOIL, 0, -MAP_TOP, MAP_W, MAP_H + MAP_TOP);
  for (let y = 1 - 5 * Math.ceil(MAP_TOP / 5); y < MAP_H; y += 5) for (let x = (y & 1) * 2; x < MAP_W; x += 5) { box([64, 112, 62], x, y, 4, 4); box([92, 142, 80], x + 1, y, 2, 2); if ((x * 7 + y * 3) % 11 === 0) box([244, 158, 56], x + 2, y + 2, 1, 1); }
  poly(GRASS, [[44, 12], [212, 11], [212, 70], [204, 90], [188, 165], [172, 205], [150, 206], [116, 200], [100, 202], [96, 230], [64, 230], [56, 206], [44, 194], [14, 193], [0, 178], [0, 130], [6, 122], [45, 118]]);
  for (let i = 0; i < 260; i++) { const x = 50 + (i * 37) % 130, y = 84 + (i * 53) % 118; box([128, 176, 100], x, y, 2, 1); }
  // 큰길과 비닐하우스
  poly([196, 222, 226], [[216, 60], [216, 232], [184, 232], [204, 160]]);
  for (let y = 92; y < MAP_H; y += 4) box([160, 196, 204], 205 - Math.max(0, (y - 150) / 4 | 0), y, 20, 1);
  poly([104, 108, 116], [[212, 50], [222, 50], [201, 170], [184, 232], [170, 232], [188, 168]]);
  // 바닥: 본관 앞 광장, 주차장, 산책길, 정원
  box(PAVE, 50, 77, 127, 6); poly(PAVE, [[174, 66], [208, 74], [204, 90], [174, 86]]); box(PAVE, 106, 80, 18, 9); box([190, 146, 112], 108, 82, 14, 5);
  poly([186, 180, 170], [[124, 154], [170, 154], [166, 204], [152, 204], [136, 178]]);
  [[128, 156], [134, 156], [140, 156], [146, 156], [161, 162], [161, 170], [160, 178], [159, 186], [144, 170]].forEach(([x, y], i) => { box([[236, 238, 240], [84, 90, 102], [172, 180, 188]][i % 3], x, y, x > 150 ? 6 : 4, x > 150 ? 4 : 6); });
  box(PAVE, 52, 158, 52, 4); poly(PAVE, [[100, 158], [106, 158], [114, 164], [124, 158], [126, 162], [114, 169], [106, 168]]); poly(PAVE, [[96, 226], [94, 214], [100, 204], [110, 186], [122, 178], [124, 181], [113, 190], [103, 208]]);
  poly([112, 160, 104], [[108, 170], [124, 168], [124, 178], [110, 184]]); round([104, 164, 190], 113, 171, 9, 7, 3);
  // 운동장: 흙 트랙 + 잔디 + 골대
  const field = c => (lit.has('field') ? c : mix(c, GRAY, 0.55));
  round(field([206, 160, 124]), 65, 90, 85, 56, 5);
  for (let i = 0; i < 3; i++) box(field([226, 192, 164]), 70, 92 + i * 2, 75, 1);
  round(field([240, 226, 208]), 70, 98, 74, 44, 11); round(field([168, 188, 92]), 71, 99, 72, 42, 10);
  for (let x = 77; x < 138; x += 12) box(field([178, 198, 102]), x, 100, 6, 40);
  [73, 139].forEach(x => { box(field([250, 250, 250]), x, 115, 2, 11); });
  // 초록·흰 줄무늬 지붕 통로
  for (let y = 124; y < 200; y += 2) box(y % 4 ? [72, 164, 112] : [240, 244, 240], 51, y, 3, 2);
  for (let y = 168; y < 200; y += 3) box((y / 3 | 0) % 2 ? [72, 164, 112] : [240, 244, 240], 54, y, 9, 3);

  BUILDINGS.forEach(b => {
    const off = b.spot && !lit.has(b.spot), C = c => (off ? mix(c, GRAY, 0.55) : c);
    if (b.poly) { poly(INK, b.poly.map(([x, y]) => [x + (x < 25 ? -1 : 1), y + (y < 150 ? -1 : 2)])); poly(C(b.roof), b.poly); }
    else {
      const [x, y, w, d] = b.box, h = b.h || 0;
      box(INK, x - 1, y - 1, w + 2, d + h + 2);
      box(C(b.edge || mix(b.roof, INK, 0.18)), x, y, w, d); box(C(b.roof), x + 1, y + 1, w - 2, d - 2);
      if (!b.edge) box(C(mix(b.roof, [255, 255, 255], 0.14)), x + 1, y + 1, w - 2, 1);
      if (h) {
        const n = b.front.length, F = b.floors || 1, fh = h / F;
        b.front.forEach((c, i) => { const a = Math.round(i * w / n), e = Math.round((i + 1) * w / n); box(C(c), x + a, y + d, e - a, h); });
        for (let f = 0; f < F; f++) { const wy = y + d + Math.round(f * fh) + 1; for (let wx = x + 2; wx + 2 < x + w; wx += 4) box(C(GLASS), wx, wy, 3, Math.max(1, Math.round(fh) - 2)); }
      }
    }
    (b.extra || []).forEach(([c, ...r]) => box(C(c), ...r));
  });
  TREES.forEach(t => tree(...t));
  PALMS.forEach(([x, y]) => { box([150, 116, 80], x, y - 8, 1, 10); box([70, 140, 74], x - 3, y - 10, 7, 1); box([92, 164, 88], x - 2, y - 12, 5, 2); box([70, 140, 74], x - 3, y - 8, 2, 1); box([70, 140, 74], x + 2, y - 8, 2, 1); });
}
