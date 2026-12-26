// 선생님 설정 도구 (?demo 주소에서만 불러옴): 학교 영역 등록 · 스팟 QR 포스터.
// 위치는 선생님이 [현재 위치 추가]를 누를 때만 읽고, 이 탭(sessionStorage)에만 둔다. 아무 데도 보내지 않는다.
import qrcode from 'qrcode-generator';
import { SPOTS, AREA_MAX_ERROR_M } from './config/spots.js';
import { AREA_KINDS, emptyAreas, addPoint, makeSchoolCode, readSchoolCode, spotQrText } from './spots.js';
import { draw, W, H } from './draw.js';
import { makeClassQr, badQuest } from './classqr.js';
import { todayKey, fromMin, addDay } from './game.js';

const KEY = 'tteuntteunmon.areas';
const $ = id => document.getElementById(id);

function loadAreas() { try { return JSON.parse(sessionStorage.getItem(KEY)) || emptyAreas(); } catch { return emptyAreas(); } }
let areas = loadAreas();
let kind = 'school';
const msg = (t, warn = false) => { $('areaMsg').textContent = t; $('areaMsg').classList.toggle('warn', warn); };

/** 등록한 모양 미리보기 (순서가 꼬였는지 눈으로 확인) */
function outline() {
  const all = Object.values(areas).flat(2);
  if (!all.length) return '';
  const lat0 = Math.max(...all.map(p => p[0])), lng0 = Math.min(...all.map(p => p[1]));
  const kx = Math.cos(lat0 * Math.PI / 180); // 경도 1도는 위도 1도보다 짧음
  const xy = p => [(p[1] - lng0) * kx * 1e5, (lat0 - p[0]) * 1e5];
  const pts = all.map(xy), size = Math.max(10, ...pts.flat()), pad = size * 0.08;
  const shapes = Object.entries(areas).flatMap(([k, list]) => list.filter(p => p.length).map(p =>
    `<polygon class="${k}" points="${p.map(q => xy(q).join(',')).join(' ')}"/>${p.map(q => { const [x, y] = xy(q); return `<circle class="${k}" cx="${x}" cy="${y}" r="${size * 0.015}"/>`; }).join('')}`));
  return `<svg viewBox="${-pad} ${-pad} ${size + pad * 2} ${size + pad * 2}" role="img" aria-label="등록한 영역 모양">${shapes.join('')}</svg>`;
}

function render() {
  try { sessionStorage.setItem(KEY, JSON.stringify(areas)); } catch { /* 막힌 브라우저: 화면에만 둠 */ }
  $('areaKinds').innerHTML = Object.entries(AREA_KINDS).map(([k, n]) =>
    `<button class="chip" type="button" data-kind="${k}" aria-pressed="${k === kind}">${n} · 점 ${areas[k].flat().length}개</button>`).join('');
  $('bAreaMore').hidden = kind !== 'exclude' || areas.exclude.at(-1).length < 3;
  $('bAreaUndo').disabled = !areas[kind].flat().length;
  $('areaMap').innerHTML = outline();
  const { code, short } = makeSchoolCode(areas);
  $('areaText').value = code;
  $('bSchoolQr').disabled = $('bAreaCopy').disabled = !code;
  $('areaShort').textContent = short.length ? `${short.map(k => AREA_KINDS[k]).join(', ')}: 점이 3개보다 적은 곳은 아래 코드에서 빠져요.` : '';
}

const GEO_FAIL = {
  1: '위치 권한을 허용하지 않았어요. 브라우저 설정에서 이 사이트의 위치를 허용해 주세요.',
  2: '위치를 찾지 못했어요. 하늘이 트인 곳에서 다시 눌러 주세요.',
  3: '위치를 찾는 데 너무 오래 걸려요. 잠시 뒤 다시 눌러 주세요.',
};
function addHere() {
  if (!navigator.geolocation) { msg('이 기기에서는 위치를 쓸 수 없어요.', true); return; }
  const at = kind; // 찾는 동안 갈래를 바꿔도 누를 때 고른 곳에 넣음
  $('bAreaAdd').disabled = true; msg('위치를 찾는 중이에요. 그대로 서 있어 주세요.');
  navigator.geolocation.getCurrentPosition(({ coords: c }) => {
    $('bAreaAdd').disabled = false;
    const err = Math.round(c.accuracy);
    if (c.accuracy > AREA_MAX_ERROR_M) { msg(`오차가 커서(±${err}m) 넣지 않았어요. 하늘이 트인 곳에서 다시 눌러 주세요.`, true); return; }
    addPoint(areas, at, c.latitude, c.longitude);
    msg(`${AREA_KINDS[at]}에 점을 넣었어요 (오차 ±${err}m). 다음 모서리로 가요.`); render();
  }, e => { $('bAreaAdd').disabled = false; msg(GEO_FAIL[e.code] || GEO_FAIL[2], true); },
  { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
}

function undo() {
  const list = areas[kind];
  if (!list.at(-1).length && list.length > 1) list.pop();
  list.at(-1).pop(); msg('마지막 점을 지웠어요.'); render();
}

const LINES = ['wind', 'rock', 'flower', 'spark', 'light'];
/** 포스터 한 장. level Q: 조금 상하거나 가려져도 읽힘 / M: 글자가 많은 학교 QR 을 덜 촘촘하게 */
function poster(title, text, level, lines) {
  const qr = qrcode(0, level); qr.addData(text); qr.make();
  return `<section class="poster"><p class="ptop">튼튼 스팟</p><h2>${title}</h2><canvas width="${W}" height="${H}" aria-hidden="true"></canvas>
    <div class="pqr">${qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true })}</div><p>${lines[0]}</p><p class="psmall">${lines[1]}</p></section>`;
}
function showPosters(html) {
  $('posters').innerHTML = html;
  $('posters').querySelectorAll('canvas').forEach((c, i) => {
    draw(c.getContext('2d'), { line: LINES[i % LINES.length], branch: null, xp: 120, hp: 100, height: 165 }, 1000, { cheer: true });
  });
  $('bPosterPrint').hidden = false;
  $('posters').scrollIntoView({ behavior: 'smooth' });
}
const spotPosters = () => showPosters(SPOTS.map(s =>
  poster(`${s.icon} ${s.name}`, spotQrText(s.id), 'Q', ['튼튼몬 앱에서 QR을 찍어요', '멈춰 서서 찍어요 · 지나가는 사람을 살펴요'])).join(''));
const schoolPoster = () => showPosters(poster('🏫 학교 QR', makeSchoolCode(areas).code, 'M', ['처음 한 번만 찍어요', '사진으로 돌리거나 인터넷에 올리지 않아요']));

function loadCode() {
  const a = readSchoolCode($('areaText').value);
  if (!a) { msg('학교 코드가 아니에요. TTS1: 로 시작하는 글을 통째로 붙여 넣어 주세요.', true); return; }
  if (areas.school[0].length && !confirm('지금 등록한 점을 붙여 넣은 코드로 바꿀까요?')) return;
  areas = { school: [a.school], field: [a.field || []], exclude: a.exclude.length ? a.exclude : [[]] };
  msg('코드를 불러왔어요.'); render();
}

/** 오늘 수업 QR 을 크게 띄움. 실제 오늘·지금부터 정한 분까지만 쓸 수 있음 */
function showClassQr() {
  const err = t => { $('cqMsg').textContent = t; }, now = new Date(), start = now.getHours() * 60 + now.getMinutes();
  const cls = $('cqCls').value.trim(), period = Number($('cqPeriod').value), n = Number($('cqMin').value), quest = $('cqQuest').value.trim(), date = todayKey(0), until = $('cqUntil').value;
  if (!cls) return err('반을 적어 주세요.');
  if (!(period >= 1 && period <= 12 && Number.isInteger(period))) return err('교시는 1~12로 적어 주세요.');
  if (!(n >= 1 && n <= 120)) return err('시간은 1~120분으로 적어 주세요.');
  if (badQuest(quest)) return err('살 빼기나 굶기 같은 퀘스트는 만들 수 없어요.');
  if (quest && !(until >= date)) return err('퀘스트 끝나는 날을 오늘이나 그 뒤로 골라 주세요.');
  err('');
  const end = Math.min(1440, start + Math.round(n)), qr = qrcode(0, 'M');
  qr.addData(makeClassQr({ cls, date, period, start, end, quest, until })); qr.make();
  $('bigQrTitle').textContent = `${cls} · ${period}교시`;
  $('bigQrSvg').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  $('bigQrText').textContent = `튼튼몬 → 오늘의 퀘스트 → [오늘 수업 QR 찍기] · ${end >= 1440 ? '오늘' : fromMin(end)}까지${quest ? ` · 📢 ${quest}` : ''}`;
  $('bigQr').hidden = false; $('bigQrClose').focus();
}

export function initTeacher() {
  $('teacher').hidden = false;
  $('cqUntil').value = addDay(todayKey(0), 6);
  $('bClassQr').onclick = showClassQr;
  $('bigQrClose').onclick = () => { $('bigQr').hidden = true; $('bClassQr').focus(); };
  $('areaKinds').onclick = e => { const b = e.target.closest('[data-kind]'); if (b) { kind = b.dataset.kind; render(); } };
  $('bAreaAdd').onclick = addHere;
  $('bAreaUndo').onclick = undo;
  $('bAreaMore').onclick = () => { areas.exclude.push([]); msg('다른 제외할 곳의 첫 모서리에서 [현재 위치 추가]를 눌러요.'); render(); };
  $('bAreaClear').onclick = () => { if (confirm('등록한 점을 모두 지울까요?')) { areas = emptyAreas(); msg('모두 지웠어요.'); render(); } };
  $('bAreaCopy').onclick = async () => {
    try { await navigator.clipboard.writeText($('areaText').value); msg('복사했어요.'); }
    catch { $('areaText').select(); msg('자동으로 복사하지 못했어요. 골라진 글을 길게 눌러 복사해 주세요.', true); }
  };
  $('bAreaLoad').onclick = loadCode;
  $('bSchoolQr').onclick = schoolPoster;
  $('bPoster').onclick = spotPosters;
  $('bPosterPrint').onclick = () => window.print();
  render();
}
