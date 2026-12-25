// Reads the barcode of a request form, which holds its reference number (المرجع), with a barcode reader or the camera. Shared by both logins.
const url = f => new URL(f, import.meta.url).href;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const STYLE = `.scanbox{width:min(560px,calc(100vw - 20px));max-height:calc(100dvh - 20px);padding:16px;border:0;border-radius:18px;background:#fff;color:#1d1514;font:700 18px/1.5 Tajawal,Tahoma,sans-serif;text-align:center;color-scheme:light}
.scanbox::backdrop{background:#1d0a10cc}.scanbox h2{margin:0 0 10px;font-size:22px;color:#8a1538}.scanbox p{margin:10px 0;min-height:1.5em}.scanbox .bad{color:#8a1538}
.scanbox .lens{position:relative;border-radius:14px;overflow:hidden;background:#1d1514;aspect-ratio:4/3}.scanbox video{width:100%;height:100%;object-fit:cover;display:block}
.scanbox .lens::after{content:'';position:absolute;inset:28% 7%;border:3px solid #e3bd66;border-radius:12px;box-shadow:0 0 0 999px #0005}
.scanbox button{font:inherit;min-height:52px;padding:6px 28px;border:0;border-radius:12px;background:#8a1538;color:#fff;cursor:pointer}
`;
function dialog(...kids) {
  if (!document.getElementById('scan-style')) document.head.append(el('style', { id: 'scan-style', textContent: STYLE }));
  const d = el('dialog', { className: 'scanbox', dir: 'rtl' }, ...kids); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d;
}

export const digits = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
// The number inside whatever a barcode holds (a link, letters or zeros before it); `has` says which numbers belong to a request.
export const refIn = (text, has) => { const all = digits(text).match(/\d+/g) || []; return [...all, ...all.map(n => n.replace(/^0+/, ''))].find(has) || digits(text).trim(); };

// A barcode reader types like a keyboard, only much faster, and usually ends with Enter. Calls `got(text, box)` with what it typed,
// where `box` is the search box it typed into, or null when no box was in use. Digits are taken from the key itself, so the keyboard's language does not matter.
export function listen(got) {
  let text = '', first = 0, last = 0, timer, box = null;
  const end = () => { clearTimeout(timer); const t = text, fast = (last - first) / Math.max(1, t.length - 1) < 45; text = ''; if (t.length < 4 || !fast || !/\d{4}|[٠-٩]{4}/.test(t)) return false; got(t, box?.isConnected ? box : null); return true; };
  document.addEventListener('keydown', e => {
    const at = e.target, search = at.matches?.('input[type=search]');
    if (e.ctrlKey || e.metaKey || e.altKey || !search && at.matches?.('input,textarea,select,[contenteditable]') || !search && document.querySelector('dialog[open]:not(.finder)')) { text = ''; return; }
    if (e.key === 'Enter' || e.key === 'Tab') { if (text && e.timeStamp - last < 150 && end()) { e.preventDefault(); e.stopPropagation(); } text = ''; return; }
    if (e.key.length !== 1) return;
    if (!text || e.timeStamp - last > 150) { text = ''; first = e.timeStamp; }
    text += !e.shiftKey && e.code.match(/^(?:Digit|Numpad)(\d)$/)?.[1] || e.key; last = e.timeStamp; box = search ? at : null;
    clearTimeout(timer); timer = setTimeout(end, 200); // some readers send no Enter
  }, true);
}

let library;
const zxing = () => library ||= new Promise((ok, no) => document.head.append(el('script', { src: url('lib/zxing.min.js?v=0.23.0'), onload: () => ok(window.ZXing), onerror: () => { library = null; no(new Error('reader')); } })));
// Returns a function that reads a canvas and gives its text or an empty string. Phones without a built-in reader (iPhone) use the library.
async function reader() {
  const formats = ['code_128', 'code_39', 'code_93', 'ean_13', 'itf', 'qr_code'];
  try {
    const known = await window.BarcodeDetector?.getSupportedFormats() || [], use = formats.filter(f => known.includes(f));
    if (use.includes('code_128') && use.includes('qr_code')) { const b = new BarcodeDetector({ formats: use }); return async c => (await b.detect(c))[0]?.rawValue || ''; }
  } catch {}
  const Z = await zxing(), r = new Z.MultiFormatReader(), F = Z.BarcodeFormat;
  r.setHints(new Map([[Z.DecodeHintType.POSSIBLE_FORMATS, [F.CODE_128, F.CODE_39, F.CODE_93, F.EAN_13, F.ITF, F.QR_CODE]], [Z.DecodeHintType.TRY_HARDER, true]]));
  return async c => { try { return r.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText(); } catch { return ''; } };
}
// Opens the camera and resolves with the text of the first barcode read twice in a row, or an empty string when it is closed.
export function scan() {
  return new Promise(done => {
    const video = el('video', { muted: true, playsInline: true, autoplay: true }), say = el('p', { textContent: 'جاري فتح الكاميرا...' }), close = el('button', { type: 'button', textContent: 'إغلاق', onclick: () => d.close() });
    say.setAttribute('role', 'status'); video.setAttribute('playsinline', '');
    const d = dialog(el('h2', { textContent: 'مسح الباركود' }), el('div', { className: 'lens' }, video), say, close);
    let stream, result = '', open = true;
    const stop = () => { open = false; stream?.getTracks().forEach(t => t.stop()); };
    d.addEventListener('close', () => { stop(); done(result); });
    const fail = text => { say.textContent = text; say.className = 'bad'; };
    (async () => {
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } } }); }
      catch (e) { return fail(e.name === 'NotAllowedError' ? 'الكاميرا ممنوعة. اسمح للموقع باستخدامها من إعدادات المتصفح، أو اكتب رقم المرجع في البحث.' : 'ما قدرنا نفتح الكاميرا. اكتب رقم المرجع في البحث.'); }
      if (!open) return stop();
      video.srcObject = stream; await video.play().catch(() => {});
      let read; try { read = await reader(); } catch { return fail('تعذر تحميل قارئ الباركود. تأكد من الإنترنت وجرب مرة ثانية.'); }
      say.textContent = 'خل الباركود داخل الإطار';
      const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let last = '';
      while (open) {
        if (video.videoWidth) {
          c.width = Math.min(1280, video.videoWidth); c.height = Math.round(video.videoHeight * c.width / video.videoWidth); x.drawImage(video, 0, 0, c.width, c.height);
          const text = await read(c).catch(() => '');
          if (text && text === last && open) { result = text; navigator.vibrate?.(80); return d.close(); }
          if (text) last = text;
        }
        await new Promise(ok => setTimeout(ok, 90));
      }
    })();
  });
}
