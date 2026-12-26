// QR 찍기 (PE LOG 코드 · 학교 QR · 수업 QR 이 함께 씀). 카메라 화면은 기기 안에서 읽기만 하고 저장·전송하지 않는다.
let scan = null; // {ui, stream} — stream 은 카메라 권한을 받은 뒤에 채워짐

/** QR 읽는 방법: 브라우저 기능(BarcodeDetector)이 있으면 그것, 없으면(아이폰 등) jsQR 을 그때 불러옴 */
async function qrReader() {
  if ('BarcodeDetector' in window) {
    try {
      if ((await window.BarcodeDetector.getSupportedFormats()).includes('qr_code')) {
        const bd = new window.BarcodeDetector({ formats: ['qr_code'] });
        return async v => { const found = await bd.detect(v); return found[0] ? found[0].rawValue : null; };
      }
    } catch { /* 아래 jsQR 로 */ }
  }
  const { default: jsQR } = await import('jsqr');
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  return async v => {
    if (!v.videoWidth) return null;
    const w = 480, h = Math.round(v.videoHeight * w / v.videoWidth);
    c.width = w; c.height = h; x.drawImage(v, 0, 0, w, h);
    const r = jsQR(x.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
    return r ? r.data : null;
  };
}
const CAM_FAIL = {
  NotAllowedError: '카메라 권한을 허용하지 않았어요. 다시 찍으려면 브라우저 설정에서 카메라를 허용해 주세요.',
  SecurityError: '카메라 권한을 허용하지 않았어요.',
  NotReadableError: '다른 앱이 카메라를 쓰고 있어요.',
};
/** ui: { video, start, stop(버튼들), msg(글, 경고?), onText(글), onFail?(), alt: 카메라가 안 될 때 덧붙일 말 } */
export async function startScan(ui) {
  if (scan) return;
  const me = scan = { ui, stream: null };
  const fail = t => { stopScan(); ui.msg([t, ui.alt].filter(Boolean).join(' '), true); if (ui.onFail) ui.onFail(); };
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { fail('이 기기에서는 카메라를 쓸 수 없어요.'); return; }
  ui.msg('카메라 권한을 물어보면 "허용"을 눌러 주세요.');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); } catch (e) {
    if (scan === me) fail(CAM_FAIL[e && e.name] || '카메라를 찾을 수 없어요.');
    return;
  }
  if (scan !== me) { stream.getTracks().forEach(t => t.stop()); return; } // 권한을 묻는 동안 화면을 닫음
  me.stream = stream;
  ui.video.srcObject = stream; ui.video.hidden = false; ui.stop.hidden = false; ui.start.hidden = true;
  ui.msg('QR을 네모 안에 비춰 주세요.');
  try {
    await ui.video.play();
    const read = await qrReader();
    const tick = async () => {
      if (scan !== me) return;
      const text = await read(ui.video).catch(() => null);
      if (scan !== me) return;
      if (text) { stopScan(); ui.onText(text); return; }
      setTimeout(tick, 250);
    };
    tick();
  } catch { if (scan === me) fail('QR을 읽을 수 없어요.'); }
}
export function stopScan() {
  if (!scan) return;
  const { ui, stream } = scan; scan = null;
  if (stream) stream.getTracks().forEach(t => t.stop());
  ui.video.pause(); ui.video.srcObject = null; ui.video.hidden = true;
  ui.stop.hidden = true; ui.start.hidden = false;
}
