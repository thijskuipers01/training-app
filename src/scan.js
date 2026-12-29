// Reads barcodes from the camera. Loaded only when you tap Scan barcode.
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
prepareZXingModule({ overrides: { locateFile: (p) => new URL(p, document.baseURI).href } });
let stream = null, run = 0;
export function stop() { run++; if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; }
export async function read(image) { const r = await readBarcodes(image, { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, maxNumberOfSymbols: 1 }); return r.length && r[0].isValid ? r[0].text : ''; }
export async function start(video, found) {
  stop(); const me = run;
  const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } });
  if (me !== run) { s.getTracks().forEach((t) => t.stop()); return; }
  stream = s; video.muted = true; video.setAttribute('playsinline', ''); video.srcObject = s; await video.play();
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let last = '';
  while (me === run) {
    if (video.videoWidth) { c.width = video.videoWidth; c.height = video.videoHeight; x.drawImage(video, 0, 0); const t = await read(x.getImageData(0, 0, c.width, c.height)); if (t && t === last) { stop(); found(t); return; } last = t; }
    await new Promise((r) => setTimeout(r, 120));
  }
}
