// 튼튼 스팟 계산: QR 글자 만들기·읽기, 등록한 영역을 글로 바꾸기. 화면·위치 코드 없음.
import { SPOTS } from './config/spots.js';

const QR_VERSION = 1;

/** 포스터 QR 에 넣는 글자: 형식 버전과 스팟 id 뿐 */
export const spotQrText = id => `TTM${QR_VERSION}:${id}`;

/** 결과 {ok:true, spot} 또는 {ok:false, reason:'format'|'version'|'unknown'} */
export function readSpotQr(text) {
  const m = /^TTM(\d+):([a-z0-9_]+)$/.exec(String(text || '').trim());
  if (!m) return { ok: false, reason: 'format' };
  if (Number(m[1]) !== QR_VERSION) return { ok: false, reason: 'version' };
  const spot = SPOTS.find(s => s.id === m[2]);
  return spot ? { ok: true, spot } : { ok: false, reason: 'unknown' };
}

/** 등록 도구의 영역 갈래. exclude(주차장 등)만 여러 개일 수 있음 */
export const AREA_KINDS = { school: '학교 전체', field: '운동장', exclude: '제외할 곳 (주차장 등)' };
export const emptyAreas = () => ({ school: [[]], field: [[]], exclude: [[]] });

/** 점 하나 더하기. 소수 다섯째 자리 = 약 1m */
export const addPoint = (areas, kind, lat, lng) => { areas[kind].at(-1).push([+lat.toFixed(5), +lng.toFixed(5)]); };

/** 복사해서 줄 글. 점이 3개 미만인 영역은 다각형이 안 되므로 빼고 short 로 알림 */
export function areasText(areas) {
  const good = k => areas[k].filter(p => p.length >= 3);
  return {
    text: JSON.stringify({ school: good('school')[0] || null, field: good('field')[0] || null, exclude: good('exclude') }),
    short: Object.keys(AREA_KINDS).filter(k => areas[k].some(p => p.length > 0 && p.length < 3)),
  };
}
