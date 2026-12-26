// 튼튼 앨범 그림 한 장 (1080×1350 PNG). 기기 안에서만 그린다. 키·몸무게·골격근량은 넣지 않는다.
import { draw, W, H } from './draw.js';
import { LINES, STAGES, STAT_KEYS, STAT_NAMES, formLine, speciesName, wearLook } from './game.js';

const CW = 1080, CH = 1350, INK = '#1F2A33', SUB = '#55636F';
export async function drawAlbum(S, A) {
  const title = `${S.pet.name}의 튼튼 앨범`;
  await Promise.all(['64px Jua', '34px "Gowun Dodum"'].map(f => document.fonts.load(f, `${title}${speciesName(S.pet)}튼튼앨범함께한날연속기록운동무지개식단도감칭호등급심폐근력유연순발`).catch(() => {})));
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = CW; c.height = CH;
  const text = (t, px, py, size, { color = INK, align = 'left', disp = false, max } = {}) => { x.font = `${size}px ${disp ? 'Jua' : '"Gowun Dodum"'}, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`; x.fillStyle = color; x.textAlign = align; x.fillText(t, px, py, max); };
  const card = (px, py, w, h, color = '#fff') => { x.fillStyle = color; x.beginPath(); x.roundRect(px, py, w, h, 28); x.fill(); };
  const pet = (p, px, py, w, opt) => { const s = document.createElement('canvas'); s.width = W; s.height = H; draw(s.getContext('2d'), p, 1000, opt); x.imageSmoothingEnabled = false; x.drawImage(s, px, py, w, w * H / W); };

  x.fillStyle = '#E7EEF4'; x.fillRect(0, 0, CW, CH);
  text(title, CW / 2, 96, 64, { align: 'center', disp: true, max: 980 });
  text(`함께한 지 ${A.days}일${A.titles.length ? ` · 칭호 「${A.titles.at(-1)}」` : ''}`, CW / 2, 150, 34, { align: 'center', color: SUB, max: 980 });
  card(290, 180, 500, 420, '#B9C9A0');
  pet({ ...S.pet, sleeping: false, hp: 100 }, 304, 190, 472, { cheer: true, wear: wearLook(S) });
  text(speciesName(S.pet), CW / 2, 582, 38, { align: 'center', disp: true });
  // 진화 과정
  card(40, 624, 1000, 170); text('진화 과정', 70, 668, 32, { disp: true });
  for (let i = 0; i <= A.stage; i++) pet({ ...S.pet, xp: STAGES[i][0], line: S.pet.line, branch: i >= 4 ? formLine(S.pet) : null, hp: 80, sleeping: false }, 70 + i * 160, 678, 136, { silhouette: false });
  // PAPS 등급 변화
  card(40, 814, 1000, 200); text('PAPS 등급 변화', 70, 860, 32, { disp: true });
  const again = A.first !== A.last;
  text(again ? `${A.first.date} → ${A.last.date}` : `${A.last.date} (다시 재면 변화가 보여요)`, 1010, 860, 26, { align: 'right', color: SUB });
  STAT_KEYS.forEach((k, i) => {
    const a = A.first.grades[k], b = A.last.grades[k], px = 70 + i * 238;
    text(STAT_NAMES[k], px, 922, 32, { color: SUB });
    const show = g => (g ? `${g}등급` : '-');
    text(again ? `${show(a)} → ${show(b)}` : show(b), px, 974, 34, { disp: true, color: again && a && b && b < a ? '#1E8A5A' : INK, max: 226 });
  });
  // 숫자 여섯 칸
  [['가장 많이 한 운동', A.top ? `${A.top.kind} ${A.top.min}분` : '아직 없어요'], ['연속 기록 최고', `${A.best}일`], ['무지개 식단', `${A.rainbow}번`],
    ['튼튼몬 도감', `${A.dex[0]} / ${A.dex[1]}`], ['몹 도감', `${A.mobs[0]} / ${A.mobs[1]}`], ['계통', LINES[formLine(S.pet)].n]].forEach(([n, v], i) => {
    const px = 40 + (i % 3) * 340, py = 1034 + (i / 3 | 0) * 140; card(px, py, 320, 122);
    text(n, px + 26, py + 46, 28, { color: SUB }); text(v, px + 26, py + 94, 38, { disp: true, max: 270 });
  });
  text('튼튼몬 키우기', CW / 2, 1335, 24, { align: 'center', color: SUB });
  return c.toDataURL('image/png');
}
