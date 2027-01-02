/* 圖片工具介面：所有處理都在瀏覽器內完成，不上傳 */
(function () {
  var K = window.ImgCore, CN = document.documentElement.lang.indexOf('Hans') > 0, ROOT = document.body.getAttribute('data-root') || './';
  var box = document.querySelector('[data-imgtool]'); if (!box) return;
  var TOOL = box.getAttribute('data-imgtool');
  var $ = function (id) { return document.getElementById(id); };
  var v = function (id) { var e = $(id); if (!e) return undefined; if (e.type === 'checkbox') return e.checked; if (e.type === 'number' || e.type === 'range') return parseFloat(e.value); return e.value; };
  var T = CN ? { pick: '请先选择文件', done: '完成', err: '处理失败：', dl: '下载', zip: '全部打包下载（ZIP）', file: '本地直接打开（file://）时无法加载 AI 模型，请改用已部署的网站（http/https）打开本页。', heic: '此浏览器无法解码 HEIC，请在 iPhone 设置“相机→格式→兼容性最佳”，或用 Safari 打开本页。', model: '需要下载 AI 模型约 4.6 MB 与运算引擎约 11–22 MB，首次使用后浏览器会缓存。继续？', copy: '复制', copied: '已复制' }
            : { pick: '請先選擇檔案', done: '完成', err: '處理失敗：', dl: '下載', zip: '全部打包下載（ZIP）', file: '直接用本機檔案開啟（file://）時無法載入 AI 模型，請改用已部署的網站（http/https）開啟本頁。', heic: '此瀏覽器無法解碼 HEIC，請在 iPhone「設定→相機→格式」選「最相容」，或用 Safari 開啟本頁。', model: '需下載 AI 模型約 4.6 MB 與運算引擎約 11–22 MB，首次使用後瀏覽器會快取。繼續？', copy: '複製', copied: '已複製' };
  function msg(s) { $('status').textContent = s; }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function ctx(c) { var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return g; }
  function iw(i) { return i.naturalWidth || i.width; } function ih(i) { return i.naturalHeight || i.height; }
  function files() { return window.__testFiles || [].slice.call(($('files') || {}).files || []); }
  function loadImg(f) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { URL.revokeObjectURL(im.src); ok(im); }; im.onerror = function () { URL.revokeObjectURL(im.src); no(new Error(/heic|heif/i.test(f.type + f.name) ? T.heic : (f.name || 'image') + ' ✕')); }; im.src = URL.createObjectURL(f); }); }
  function images() { var fs = files(); if (!fs.length) throw new Error(T.pick); return Promise.all(fs.map(loadImg)); }
  // Fixed-mm crop and print sheets declare their real pixel density without re-encoding.
  async function printJpegDensity(b, dpi) {
    if (!b || b.type !== 'image/jpeg') return b;
    var d = new Uint8Array(await b.arrayBuffer());
    if (d.length < 4 || d[0] !== 255 || d[1] !== 216) throw new Error('JPEG');
    for (var j = 2; j + 4 <= d.length;) {
      if (d[j] !== 255) break;
      var m = d[j + 1], n = d[j + 2] * 256 + d[j + 3];
      if (m === 218 || m === 217 || n < 2 || j + 2 + n > d.length) break;
      if (m === 224 && n >= 16 && d[j+4] === 74 && d[j+5] === 70 && d[j+6] === 73 && d[j+7] === 70 && d[j+8] === 0) {
        d[j+11] = 1; d[j+12] = dpi >> 8; d[j+13] = dpi & 255;
        d[j+14] = dpi >> 8; d[j+15] = dpi & 255;
        return new Blob([d], { type: b.type });
      }
      j += 2 + n;
    }
    // Canvas encoders without JFIF get a minimal APP0 segment immediately after SOI.
    var app0 = new Uint8Array([255,224,0,16,74,70,73,70,0,1,1,1,dpi>>8,dpi&255,dpi>>8,dpi&255,0,0]);
    return new Blob([d.subarray(0,2),app0,d.subarray(2)], { type: b.type });
  }
  function blob(c, type, q) { return new Promise(function (ok) { c.toBlob(ok, type || 'image/png', q); }).then(function (b) { return c.printDpi === 300 ? printJpegDensity(b,300) : b; }); }
  function u8(b) { return b.arrayBuffer().then(function (a) { return new Uint8Array(a); }); }
  var base = function (n) { return (n || 'image').replace(/\.[^.]+$/, ''); };
  var ext = function (t) { return { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf', 'application/zip': 'zip', 'image/x-icon': 'ico' }[t] || 'bin'; };
  var kb = function (n) { return n > 1000000 ? (n / 1000000).toFixed(2) + ' MB' : (n / 1000).toFixed(1) + ' KB'; };
  // 顯示結果：items [{name, blob, w, h, note}]
  async function show(items, extraHTML) {
    var out = $('out'); out.querySelectorAll('a[download][href^="blob:"]').forEach(function(a){URL.revokeObjectURL(a.href);}); out.innerHTML = extraHTML || ''; $('outCard').hidden = false;
    window.__out = [];
    for (const it of items) {
      var safeName = String(it.name).replace(/[&<>"']/g, function(s){return '&#'+s.charCodeAt(0)+';'}); var url = URL.createObjectURL(it.blob), d = document.createElement('div'); d.className = 'outitem';
      d.innerHTML = (/^image\//.test(it.blob.type) ? '<a href="' + url + '" target="_blank" rel="noopener" title="' + (CN ? '点击在新标签页查看原尺寸' : '點擊在新分頁查看原尺寸') + '"><img src="' + url + '" alt=""></a>' : '') + '<div class="note">' + safeName + (it.w ? '｜' + it.w + ' × ' + it.h : '') + '｜' + kb(it.blob.size) + (it.note ? '｜' + it.note : '') + (/^image\//.test(it.blob.type) ? '｜<a class="fullsize" href="' + url + '" target="_blank" rel="noopener">' + (CN ? '查看原尺寸 ↗' : '查看原尺寸 ↗') + '</a>' : '') + '</div><a class="btn" download="' + safeName + '" href="' + url + '">' + T.dl + '</a>';
      out.appendChild(d); window.__out.push({ name: it.name, type: it.blob.type, size: it.blob.size, width: it.w, height: it.h });
    }
    if (items.length > 1) { var z = new Blob([K.makeZip(await Promise.all(items.map(async function (it) { return { name: it.name, data: await u8(it.blob) }; })))], { type: 'application/zip' }); var a = document.createElement('a'); a.className = 'btn'; a.download = 'images.zip'; a.href = URL.createObjectURL(z); a.textContent = T.zip; out.insertBefore(a, out.firstChild); window.__zip = z.size; }
    msg(T.done);
  }
  async function canvasItem(c, name, type, q, note) { var b = await blob(c, type, q); return { name: base(name) + '.' + ext(b.type), blob: b, w: c.width, h: c.height, note: note }; }
  function draw(img, w, h, fit) { var c = canvas(w, h), g = ctx(c), r = K.fitRect(iw(img), ih(img), c.width, c.height, fit || 'stretch'); if (fit === 'contain') { g.fillStyle = v('bg') || '#ffffff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(img, r.sx, r.sy, r.sw, r.sh, r.dx, r.dy, r.dw, r.dh); return c; }
  function loadScript(u) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = ROOT + u; s.onload = ok; s.onerror = function () { no(new Error('load ' + u)); }; document.head.appendChild(s); }); }
  var flat = function (img, bg) { var c = canvas(iw(img), ih(img)), g = ctx(c); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); } g.drawImage(img, 0, 0); return c; };
  var resizeEpoch = 0;
  var R = {
    compress: async function () { var imgs = await images(), fs = files(), out = []; for (var i = 0; i < imgs.length; i++) { var im = imgs[i], s = Math.min(1, (v('max') || 99999) / Math.max(iw(im), ih(im))), c = draw(im, iw(im) * s, ih(im) * s); var type = v('format'); if (type === 'image/jpeg') { var g = canvas(c.width, c.height), x = ctx(g); x.fillStyle = '#fff'; x.fillRect(0, 0, g.width, g.height); x.drawImage(c, 0, 0); c = g; } var it = await canvasItem(c, fs[i].name, type, v('q') / 100); it.note = kb(fs[i].size) + ' → ' + kb(it.blob.size) + '（' + Math.round((1 - it.blob.size / fs[i].size) * 100) + '%）'; out.push(it); } return show(out); },
    convert: async function () { var imgs = await images(), fs = files(), t = v('format'), out = []; for (var i = 0; i < imgs.length; i++) out.push(await canvasItem(flat(imgs[i], t === 'image/jpeg' ? v('bg') : null), fs[i].name, t, 0.92)); return show(out); },
    resize: async function () {
      var revision = resizeEpoch, p = v('preset'), cw = v('w') || 0, ch = v('h') || 0, pct = v('pct'), fit = v('fit'), type = 'image/' + (v('format') || 'png'), fs = files(), w, h, out = [];
      $('outCard').hidden = true; window.__out = null; window.__zip = null;
      var errors = {en: ['Enter an integer width or height from 1 to 20000 px (leave the other blank or zero to keep the aspect ratio).', 'Enter a whole percentage from 1 to 400.'], ja: ['幅または高さに1〜20000の整数を入力してください（もう一方は空欄または0で縦横比を維持）。', '1〜400の整数のパーセントを入力してください。'], ko: ['너비 또는 높이에 1~20000 사이의 정수를 입력하세요 (다른 쪽은 비우거나 0을 입력하면 비율 유지).', '1~400 사이의 정수 비율을 입력하세요.']};
      var e = errors[document.documentElement.lang.slice(0, 2)] || (CN ? ['请输入1至20000的整数宽度或高度（另一项留空或填0保持比例）。', '请输入1至400的整数百分比。'] : ['請輸入1至20000的整數寬度或高度（另一項留空或填0維持比例）。', '請輸入1至400的整數百分比。']);
      if (p === 'custom' && (!$('w').validity.valid || !$('h').validity.valid || (!cw && !ch))) throw new Error(e[0]);
      if (p === 'percent' && (!$('pct').validity.valid || !Number.isFinite(pct))) throw new Error(e[1]);
      var imgs = await images();
      for (var i = 0; i < imgs.length; i++) {
        if (revision !== resizeEpoch) return;
        var im = imgs[i];
        if (p === 'percent') { w = iw(im) * pct / 100; h = ih(im) * pct / 100; }
        else if (p === 'custom') { w = cw || iw(im) * ch / ih(im); h = ch || ih(im) * cw / iw(im); }
        else { var a = p.split('x'); w = +a[0]; h = +a[1]; }
        if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) throw new Error(e[0]);
        var it = await canvasItem(draw(im, w, h, p === 'percent' ? 'stretch' : fit), fs[i].name, type, 0.92);
        it.name = base(fs[i].name) + '_' + it.w + 'x' + it.h + '.' + ext(it.blob.type); out.push(it);
      }
      if (revision === resizeEpoch) return show(out);
    },
    crop: async function () { var im = (await images())[0], p = v('preset').split(':'), ratio, ow, oh; if (p[0] === 'mm') { ow = K.mmToPx(+p[1]); oh = K.mmToPx(+p[2]); ratio = ow / oh; } else if (p[0] === 'free') { ratio = (v('rw') || 1) / (v('rh') || 1); } else { ratio = +p[1] / +p[2]; }
      var b = K.cropBox(iw(im), ih(im), ratio, v('zoom'), v('ox') / 100, v('oy') / 100); if (!ow) { ow = b.w; oh = b.h; } var c = canvas(ow, oh), g = ctx(c); g.fillStyle = '#fff'; g.fillRect(0, 0, ow, oh); g.drawImage(im, b.x, b.y, b.w, b.h, 0, 0, ow, oh);
      if(p[0] === 'mm') c.printDpi = 300;
      var res = [await canvasItem(c, files()[0].name + '_crop', 'image/jpeg', 0.95, p[0] === 'mm' ? p[1] + '×' + p[2] + ' mm @300dpi' : '')];
      if(window.PhotoTasks) await window.PhotoTasks.crop(res[0],c);
      if (p[0] === 'mm' && v('sheet')) { var S = canvas(K.mmToPx(152.4), K.mmToPx(101.6)), sg = ctx(S), gap = K.mmToPx(2), cols = Math.floor((S.width + gap) / (ow + gap)), rows = Math.floor((S.height + gap) / (oh + gap)); sg.fillStyle = '#fff'; sg.fillRect(0, 0, S.width, S.height); for (var r = 0; r < rows; r++) for (var q = 0; q < cols; q++) { sg.drawImage(c, gap + q * (ow + gap), gap + r * (oh + gap)); sg.strokeStyle = '#ccc'; sg.strokeRect(gap + q * (ow + gap), gap + r * (oh + gap), ow, oh); } S.printDpi = 300; res.push(await canvasItem(S, (CN ? '6寸排版' : '4x6排版'), 'image/jpeg', 0.95, cols * rows + (CN ? ' 张' : ' 張'))); }
      return show(res); },
    rotate: async function () { var imgs = await images(), fs = files(), out = []; for (var i = 0; i < imgs.length; i++) { var im = imgs[i], a = +v('angle'), sw = a % 180 ? ih(im) : iw(im), sh = a % 180 ? iw(im) : ih(im), c = canvas(sw, sh), g = ctx(c); g.translate(sw / 2, sh / 2); g.rotate(a * Math.PI / 180); g.scale(v('fliph') ? -1 : 1, v('flipv') ? -1 : 1); g.drawImage(im, -iw(im) / 2, -ih(im) / 2); out.push(await canvasItem(c, fs[i].name + '_r', 'image/png')); } return show(out); },
    removebg: async function () {
      if (location.protocol === 'file:') throw new Error(T.file);
      var im = (await images())[0]; if (!window.__skipConfirm && !window.__rbgSession && !confirm(T.model)) return;
      msg('…'); if (!window.ort) await loadScript('vendor/ort/ort.all.min.js'); ort.env.wasm.wasmPaths = new URL(ROOT + 'vendor/ort/', location.href).href; ort.env.wasm.numThreads = self.crossOriginIsolated ? 4 : 1;
      var s = window.__rbgSession || (window.__rbgSession = await ort.InferenceSession.create(new URL(ROOT + 'models/u2netp.onnx', location.href).href, { executionProviders: navigator.gpu ? ['webgpu', 'wasm'] : ['wasm'] }));
      var S = 320, small = draw(im, S, S), d = ctx(small).getImageData(0, 0, S, S).data;
      var r = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', K.toCHWNorm(d, S, S, [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]), [1, 3, S, S]) });
      var m = K.normMask(r[s.outputNames[0]].data), mc = canvas(S, S), mg = ctx(mc), md = mg.createImageData(S, S); for (var k = 0; k < S * S; k++) { md.data[k * 4 + 3] = m[k]; } mg.putImageData(md, 0, 0);
      var W = iw(im), H = ih(im), c = canvas(W, H), g = ctx(c); g.drawImage(mc, 0, 0, W, H); g.globalCompositeOperation = 'source-in'; g.drawImage(im, 0, 0);
      if (v('bgc') !== 'none') { var c2 = canvas(W, H), g2 = ctx(c2); g2.fillStyle = v('bgc'); g2.fillRect(0, 0, W, H); g2.drawImage(c, 0, 0); c = c2; }
      return show([await canvasItem(c, files()[0].name + '_nobg', 'image/png')]); },
    watermark: async function () { var imgs = await images(), fs = files(), out = []; for (var i = 0; i < imgs.length; i++) { var im = imgs[i], c = flat(im), g = ctx(c), fs2 = Math.max(8, c.width * v('size') / 100); g.globalAlpha = v('opacity') / 100; g.fillStyle = v('color'); g.font = 'bold ' + fs2 + 'px sans-serif'; var text = v('text') || '©'; var tw = g.measureText(text).width;
      if (v('pos') === 'tile') { g.save(); g.translate(c.width / 2, c.height / 2); g.rotate(-Math.PI / 6); for (var y = -c.height; y < c.height; y += fs2 * 4) for (var x = -c.width; x < c.width; x += tw + fs2 * 3) g.fillText(text, x, y); g.restore(); }
      else { var m = fs2 / 2, px = { br: [c.width - tw - m, c.height - m], bl: [m, c.height - m], tr: [c.width - tw - m, fs2 + m], tl: [m, fs2 + m], c: [(c.width - tw) / 2, c.height / 2 + fs2 / 3] }[v('pos')]; g.fillText(text, px[0], px[1]); }
      out.push(await canvasItem(c, fs[i].name + '_wm', 'image/jpeg', 0.92)); } return show(out); },
    grid: async function () { var im = (await images())[0], rects = K.gridRects(iw(im), ih(im), v('rows'), v('cols')), out = []; for (var k = 0; k < rects.length; k++) { var r = rects[k], c = canvas(r.w, r.h); ctx(c).drawImage(im, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h); out.push(await canvasItem(c, String(k + 1).padStart(2, '0') + '_r' + r.row + 'c' + r.col, 'image/png')); } return show(out, '<p class="note">' + (CN ? '按编号 01、02… 顺序为从左上到右下；发朋友圈九宫格请按此顺序上传。' : '編號 01、02… 為由左上到右下；IG 九宮格請從最後一張（右下）開始倒序發佈。') + '</p>'); },
    stitch: async function () { var imgs = await images(), L = K.stitchLayout(imgs.map(function (i) { return { w: iw(i), h: ih(i) }; }), v('dir'), v('gap'), v('cols'), v('target') || 0), c = canvas(L.width, L.height), g = ctx(c); g.fillStyle = v('bg'); g.fillRect(0, 0, c.width, c.height); L.items.forEach(function (it, k) { var im = imgs[k], r = it.cover ? K.fitRect(iw(im), ih(im), it.w, it.h, 'cover') : { sx: 0, sy: 0, sw: iw(im), sh: ih(im), dx: 0, dy: 0, dw: it.w, dh: it.h }; g.drawImage(im, r.sx, r.sy, r.sw, r.sh, it.x + r.dx, it.y + r.dy, r.dw, r.dh); }); return show([await canvasItem(c, 'stitched', 'image/jpeg', 0.92)]); },
    exif: async function () { var f = files()[0]; if (!f) throw new Error(T.pick); var d = await u8(f), e = K.parseExif(d), rows = '';
      if (!e) rows = '<p>' + (CN ? '不是 JPEG 文件，将重新编码以清除元数据。' : '不是 JPEG 檔，將重新編碼以清除中繼資料。') + '</p>';
      else { var keys = Object.keys(e); rows = keys.length ? '<table><tbody>' + keys.map(function (k) { return '<tr><td>' + k + '</td><td>' + (typeof e[k] === 'number' ? +e[k].toFixed(6) : e[k]) + '</td></tr>'; }).join('') + '</tbody></table>' + (e.GPSLatitude != null ? '<p class="err">⚠️ ' + (CN ? '含 GPS 位置，分享前建议清除！' : '含 GPS 位置，分享前建議清除！') + '</p>' : '') : '<p>' + (CN ? '没有 EXIF 数据。' : '沒有 EXIF 資料。') + '</p>'; }
      var s = e ? K.stripJpegMeta(d) : null, b = s ? new Blob([s], { type: 'image/jpeg' }) : await blob(flat(await loadImg(f)), 'image/png'); window.__exif = e;
      return show([{ name: base(f.name) + '_clean.' + ext(b.type), blob: b, note: CN ? '已移除元数据' : '已移除中繼資料' }], rows); },
    filters: async function () { var im = (await images())[0], c = flat(im), g = ctx(c), d = g.getImageData(0, 0, c.width, c.height); d.data.set(K.applyFilters(d.data, { brightness: v('br') / 100, contrast: v('ct') / 100, saturate: v('st') / 100, grayscale: v('gs') / 100, sepia: v('sp') / 100, invert: v('inv') })); g.putImageData(d, 0, 0); return show([await canvasItem(c, files()[0].name + '_filter', 'image/jpeg', 0.92)]); },
    mosaic: async function () { var file = files()[0], mode = v('mode'), stamp = mzVersion, im = (await images())[0], c = flat(im), g = ctx(c), W = c.width, H = c.height, RG = mzRegions().map(function (q) { return { x: W * q.x / 100, y: H * q.y / 100, w: W * Math.min(q.w, 100 - q.x) / 100, h: H * Math.min(q.h, 100 - q.y) / 100 }; });
      if (mode === 'solid') {
        // 整數邊界、不透明像素，避免半透明邊緣或把原像素帶入 PNG。
        g.fillStyle = '#000000';
        RG = RG.filter(function (r) { return r.w > 0 && r.h > 0; });
        RG.forEach(function (r) {
          var left = Math.floor(r.x), top = Math.floor(r.y);
          var right = Math.min(W, Math.ceil(r.x + r.w)), bottom = Math.min(H, Math.ceil(r.y + r.h));
          g.fillRect(left, top, right - left, bottom - top);
        });
      } else if (RG.length) { if (mode === 'blur') { var t = canvas(W, H), tg = ctx(t); tg.filter = 'blur(' + Math.max(2, v('block') / 2) + 'px)'; tg.drawImage(c, 0, 0); if (tg.filter && tg.filter.indexOf('blur') === 0) { g.save(); g.beginPath(); RG.forEach(function (r) { g.rect(r.x, r.y, r.w, r.h); }); g.clip(); g.drawImage(t, 0, 0); g.restore(); } else { var d0 = g.getImageData(0, 0, W, H); RG.forEach(function (r) { d0.data.set(K.pixelate(d0.data, W, H, r, v('block'))); }); g.putImageData(d0, 0, 0); } }
      else { var d = g.getImageData(0, 0, W, H); RG.forEach(function (r) { d.data.set(K.pixelate(d.data, W, H, r, v('block') * Math.max(1, W / 800))); }); g.putImageData(d, 0, 0); } }
      var solid = mode === 'solid';
      var item = await canvasItem(c, solid ? base(file.name) + '_redacted.png' : file.name + '_mosaic', solid ? 'image/png' : 'image/jpeg', 0.92);
      if (stamp !== mzVersion) return;
      window.__mzCount = RG.length; var oo = $('out'); oo.style.minHeight = oo.offsetHeight + 'px';
      await show([item]); mosaicUI();
      if (solid && !RG.length) { mzHideLinks(); msg('請先框住要遮蔽的區域，再下載。'); } },
    meme: async function () { var im = (await images())[0], c = flat(im); if (window.MemeX) { await window.MemeX.paint(c); return show([await canvasItem(c, files()[0].name + '_meme', 'image/jpeg', 0.92)]); } var g = ctx(c), fs = c.width * v('size') / 100; g.font = '900 ' + fs + 'px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = fs / 8; g.strokeStyle = v('stroke'); g.fillStyle = v('color');
      [[v('top'), fs * 1.1], [v('bottom'), c.height - fs * 0.35]].forEach(function (p) { if (!p[0]) return; g.textBaseline = 'alphabetic'; g.strokeText(p[0], c.width / 2, p[1], c.width * 0.95); g.fillText(p[0], c.width / 2, p[1], c.width * 0.95); });
      return show([await canvasItem(c, files()[0].name + '_meme', 'image/jpeg', 0.92)]); },
    img2pdf: async function () { var imgs = await images(), pages = []; for (var i = 0; i < imgs.length; i++) { var im = imgs[i], s = Math.min(1, 2480 / Math.max(iw(im), ih(im))), c = draw(im, iw(im) * s, ih(im) * s), g = canvas(c.width, c.height), x = ctx(g); x.fillStyle = '#fff'; x.fillRect(0, 0, g.width, g.height); x.drawImage(c, 0, 0); var j = await u8(await blob(g, 'image/jpeg', 0.9)), size = v('page'), pw, ph;
      if (size === 'fit') { pw = g.width * 72 / 150; ph = g.height * 72 / 150; } else { var a4 = size === 'a4' ? [595.28, 841.89] : [612, 792], land = g.width > g.height && v('auto'); pw = land ? a4[1] : a4[0]; ph = land ? a4[0] : a4[1]; var m = v('margin') * 72 / 25.4; pages.push({ jpeg: j, w: g.width, h: g.height, pw: pw, ph: ph, m: m }); continue; } pages.push({ jpeg: j, w: g.width, h: g.height, pw: pw, ph: ph }); }
      var pdf = K.makePdf(pages); return show([{ name: 'images.pdf', blob: new Blob([pdf], { type: 'application/pdf' }), note: pages.length + (CN ? ' 页' : ' 頁') }]); },
    pdf2img: async function () { var f = files()[0]; if (!f) throw new Error(T.pick); if (!window.pdfjsLib) await loadScript('vendor/pdfjs/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(ROOT + 'vendor/pdfjs/pdf.worker.min.js', location.href).href;
      var doc = await pdfjsLib.getDocument({ data: await u8(f), isEvalSupported: false }).promise, out = [], n = Math.min(doc.numPages, 50);
      for (var p = 1; p <= n; p++) { var pg = await doc.getPage(p), vp = pg.getViewport({ scale: v('dpi') / 72 }), c = canvas(vp.width, vp.height), g = ctx(c); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: g, viewport: vp }).promise; out.push(await canvasItem(c, base(f.name) + '_p' + p, v('format'), 0.92)); msg(p + '/' + n); }
      return show(out, doc.numPages > 50 ? '<p class="note">' + (CN ? '只转换前 50 页' : '只轉換前 50 頁') + '</p>' : ''); },
    color: async function () { var im = (await images())[0], s = Math.min(1, 900 / Math.max(iw(im), ih(im))), c = draw(im, iw(im) * s, ih(im) * s), g = ctx(c), d = g.getImageData(0, 0, c.width, c.height).data, pal = K.palette(d, v('k') || 6);
      var sw = function (h) { var r = parseInt(h.slice(1, 3), 16), gg = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16), l = K.hsl(r, gg, b); return '<div class="sw"><i style="background:' + h + '"></i><b>' + h + '</b><small>rgb(' + r + ',' + gg + ',' + b + ')　hsl(' + l.join(',') + ')</small></div>'; };
      $('out').innerHTML = '<p class="note">' + (CN ? '点击图片任意位置取色：' : '點擊圖片任意位置取色：') + '<span id="picked"></span></p>'; $('outCard').hidden = false; c.style.cursor = 'crosshair'; $('out').appendChild(c);
      var p = document.createElement('div'); p.className = 'palette'; p.innerHTML = '<h3>' + (CN ? '主色调色板' : '主色調色盤') + '</h3>' + pal.map(function (x) { return sw(x.hex); }).join(''); $('out').appendChild(p);
      c.addEventListener('click', function (e) { var r = c.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) * c.width / r.width), y = Math.floor((e.clientY - r.top) * c.height / r.height), q = g.getImageData(x, y, 1, 1).data; $('picked').innerHTML = sw(K.hex(q[0], q[1], q[2])); });
      window.__out = pal; msg(T.done); },
    favicon: async function () { var im = (await images())[0], sizes = [16, 32, 48, 180, 192, 512], items = [], ico = []; for (var k = 0; k < sizes.length; k++) { var z = sizes[k], c = draw(im, z, z, 'cover'); if (v('round')) { var r = canvas(z, z), g = ctx(r); g.beginPath(); g.arc(z / 2, z / 2, z / 2, 0, 7); g.clip(); g.drawImage(c, 0, 0); c = r; } var b = await blob(c, 'image/png'), name = z === 180 ? 'apple-touch-icon.png' : 'icon-' + z + '.png'; items.push({ name: name, blob: b, w: z, h: z }); if (z <= 48) ico.push({ size: z, data: await u8(b) }); }
      items.unshift({ name: 'favicon.ico', blob: new Blob([K.makeIco(ico)], { type: 'image/x-icon' }), note: '16/32/48' });
      var html = '&lt;link rel="icon" href="/favicon.ico" sizes="any"&gt;\n&lt;link rel="icon" type="image/png" sizes="32x32" href="/icon-32.png"&gt;\n&lt;link rel="apple-touch-icon" href="/apple-touch-icon.png"&gt;';
      return show(items, '<p class="note">' + (CN ? '把以下代码贴到网页 &lt;head&gt;：' : '把以下程式碼貼到網頁 &lt;head&gt;：') + '</p><pre class="code">' + html + '</pre>'); },
    qr: async function () { if (v('qmode') === 'read') { var im = (await images())[0]; if (!window.jsQR) await loadScript('vendor/jsqr/jsQR.js'); var s = Math.min(1, 1500 / Math.max(iw(im), ih(im))), c = draw(im, iw(im) * s, ih(im) * s), d = ctx(c).getImageData(0, 0, c.width, c.height), r = jsQR(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' });
        window.__qrText = r ? r.data : null; $('outCard').hidden = false; var safe = r ? r.data.replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }) : ''; $('out').innerHTML = r ? '<p>' + (CN ? '内容：' : '內容：') + '</p><pre class="code">' + safe + '</pre>' + (/^https?:\/\//.test(r.data) ? '<p class="note">⚠️ ' + (CN ? '打开链接前请确认网址可信。' : '開啟連結前請確認網址可信。') + '</p>' : '') : '<p class="err">' + (CN ? '找不到 QR Code，请换一张更清晰的图片。' : '找不到 QR Code，請換一張更清晰的圖片。') + '</p>'; msg(T.done); return; }
      if (!window.qrcode) await loadScript('vendor/qrcode/qrcode.js'); var text = v('text'); if (!text) throw new Error(CN ? '请输入内容' : '請輸入內容'); qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; var q = qrcode(0, v('ecc')); q.addData(text, 'Byte'); q.make();
      var n = q.getModuleCount(), px = v('px'), m = 4, c2 = canvas((n + m * 2) * px, (n + m * 2) * px), g = ctx(c2); g.fillStyle = v('bgcol'); g.fillRect(0, 0, c2.width, c2.height); g.fillStyle = v('fg'); for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + m) * px, (y + m) * px, px, px);
      return show([await canvasItem(c2, 'qrcode', 'image/png')]); },
    base64: async function () { if (v('bmode') === 'decode') { var s = ($('b64in').value || '').trim(); if (!s) throw new Error(T.pick); if (!/^data:/.test(s)) s = 'data:image/png;base64,' + s; var b = await (await fetch(s)).blob(), im = await loadImg(b); return show([{ name: 'decoded.' + ext(b.type), blob: b, w: iw(im), h: ih(im) }]); }
      var f = files()[0]; if (!f) throw new Error(T.pick); var url = await new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.readAsDataURL(f); });
      $('outCard').hidden = false; $('out').innerHTML = '<p class="note">' + kb(f.size) + ' → Base64 ' + kb(url.length) + '（+' + Math.round((url.length / f.size - 1) * 100) + '%）</p><textarea id="b64out" rows="8" style="width:100%" readonly></textarea><p><button type="button" class="btn" id="cp">' + T.copy + '</button></p><pre class="code" id="css"></pre>';
      $('b64out').value = url; $('css').textContent = 'background-image: url("' + url.slice(0, 60) + '…");'; $('cp').onclick = function () { navigator.clipboard && navigator.clipboard.writeText(url); this.textContent = T.copied; }; window.__out = [{ length: url.length, prefix: url.slice(0, 22) }]; msg(T.done); },
    gif: async function () { var imgs = await images(); if (!window.GIF) { await loadScript('vendor/gifjs/gif.js'); await loadScript('vendor/gifjs/gif.worker.src.js'); }
      var wurl = URL.createObjectURL(new Blob([window.GIF_WORKER_SRC], { type: 'application/javascript' })), w = v('width'), h = Math.round(w * ih(imgs[0]) / iw(imgs[0]));
      var gif = new GIF({ workers: 2, quality: 10, width: w, height: h, workerScript: wurl, repeat: v('loop') ? 0 : -1, background: '#ffffff' });
      imgs.forEach(function (im) { gif.addFrame(draw(im, w, h, v('fit')), { delay: v('delay'), copy: true }); });
      var b = await new Promise(function (ok) { gif.on('progress', function (p) { msg(Math.round(p * 100) + '%'); }); gif.on('finished', ok); gif.render(); });
      return show([{ name: 'animation.gif', blob: b, w: w, h: h, note: imgs.length + ' frames' }]); }
  };
  // 依選項切換顯示區塊（data-show="id=value"）
  function toggle() { [].forEach.call(document.querySelectorAll('[data-show]'), function (el) { var p = el.getAttribute('data-show').split('='), ok = p[1].split('|').indexOf(String(v(p[0]))) >= 0; el.style.display = ok ? '' : 'none'; }); }
  if (window.PhotoTasks) window.PhotoTasks({R, TOOL, $, v, show, images, files, blob, canvas, ctx, draw, iw, ih, K, u8});
  box.addEventListener('change', toggle); toggle();
  $('go').addEventListener('click', async function () { window.__out = null; window.__err = null; msg('…'); try { await R[TOOL](); } catch (e) { msg(T.err + (e.message || e)); window.__err = String(e.message || e); } });
  // 自動預覽：便宜的本機處理在選圖與調整選項時自動執行（防抖）；重型（AI／GIF／PDF）只顯示原圖，仍需按按鈕
  var AUTO = { compress: 1, convert: 1, resize: 1, crop: 1, rotate: 1, watermark: 1, grid: 1, stitch: 1, filters: 1, mosaic: 1, color: 1, favicon: 1, exif: 1, qr: 1, base64: 1 };
  var ORIG = { removebg: 1, gif: 1, img2pdf: 1 };
  // 自動處理的工具不需要「開始處理」按鈕：隱藏（qr／base64 有需手動的模式，保留）
  if (AUTO[TOOL] && TOOL !== 'qr' && TOOL !== 'base64') { var gb = $('go'); if (gb) (gb.parentNode && gb.parentNode.tagName === 'P' && gb.parentNode.children.length === 1 ? gb.parentNode : gb).hidden = true; }
  function previewOriginals() { var fs = files().filter(function (f) { return /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name); }); if (!fs.length) return; var out = $('out'); out.querySelectorAll('a[download][href^="blob:"]').forEach(function(a){URL.revokeObjectURL(a.href);}); out.innerHTML = ''; $('outCard').hidden = false;
    fs.slice(0, 30).forEach(function (f) { var d = document.createElement('div'), im = new Image(); d.className = 'outitem'; im.alt = ''; im.src = URL.createObjectURL(f); im.onerror = function () { d.innerHTML = '<p class="note">' + (/heic|heif/i.test(f.type + f.name) ? T.heic : 'Invalid image') + '</p>'; }; d.appendChild(im); var n = document.createElement('div'); n.className = 'note'; n.textContent = f.name + '｜' + kb(f.size); d.appendChild(n); out.appendChild(d); });
    window.__preview = fs.length; }
  var busy = false, again = false, tmr = 0;
  async function autoRun() { if (window.__mzDrag) { clearTimeout(tmr); tmr = setTimeout(autoRun, 120); return; } if (busy) { again = true; return; } busy = true; try { do { again = false; if (TOOL === 'qr' && v('qmode') !== 'read') break; if (TOOL === 'base64' && v('bmode') === 'decode') break; if (!files().length) break; window.__err = null; await R[TOOL](); } while (again); } catch (e) { msg(T.err + (e.message || e)); window.__err = String(e.message || e); } busy = false; }
  function schedule(e) { if (TOOL === 'resize') { resizeEpoch++; $('outCard').hidden = true; window.__out = null; window.__zip = null; } if (TOOL === 'mosaic') mzInvalidate(); if (e && e.target && e.target.id === 'files' && ORIG[TOOL]) { previewOriginals(); return; } if (!AUTO[TOOL]) return; if (e && e.target && /^(b64in|text)$/.test(e.target.id) && TOOL !== 'qr') return; clearTimeout(tmr); tmr = setTimeout(autoRun, e && e.target && e.target.id === 'files' ? 0 : 250); }
  box.addEventListener('change', schedule); box.addEventListener('input', schedule);
  // 馬賽克多區域：每次在預覽圖上拖曳新增一個區域；點選區域可選取（滑桿編輯選取的區域）；× 刪除、清除全部。框線只是覆蓋層，不會進入下載檔
  var MZ = null, MZS = 0, mzVersion = 0;
  function mzHideLinks() {
    $('out').querySelectorAll('a[download], a.fullsize').forEach(function (a) { a.hidden = true; a.style.display = 'none'; });
  }
  function mzInvalidate() {
    mzVersion++;
    var strength = $('mz-strength');
    if (strength) { var solid = v('mode') === 'solid'; strength.hidden = solid; $('block').disabled = solid; }
    mzHideLinks();
  }
  var MZL = { en: ['Tip: drag on the image to add an area; tap an area to select it (sliders edit the selected one).', 'Clear all', 'Delete area'], es: ['Consejo: arrastra sobre la imagen para añadir una zona; toca una zona para seleccionarla (los controles editan la seleccionada).', 'Borrar todo', 'Eliminar zona'], id: ['Tips: seret di gambar untuk menambah area; ketuk area untuk memilihnya (slider mengubah area terpilih).', 'Hapus semua', 'Hapus area'], ja: ['ヒント：画像上をドラッグで範囲を追加、範囲をタップで選択（スライダーは選択中の範囲を編集）。', 'すべてクリア', '範囲を削除'], ko: ['팁: 이미지 위를 드래그해 영역을 추가하고, 영역을 탭해 선택하세요(슬라이더는 선택한 영역을 편집).', '모두 지우기', '영역 삭제'], th: ['เคล็ดลับ: ลากบนรูปเพื่อเพิ่มพื้นที่ แตะพื้นที่เพื่อเลือก (แถบเลื่อนจะแก้พื้นที่ที่เลือก)', 'ล้างทั้งหมด', 'ลบพื้นที่'], vi: ['Mẹo: kéo trên ảnh để thêm vùng; chạm vào vùng để chọn (thanh trượt chỉnh vùng đang chọn).', 'Xóa tất cả', 'Xóa vùng'] };
  var mzT = MZL[document.documentElement.lang.slice(0, 2)] || (CN ? ['提示：在图片上拖曳可新增打码区域；点选区域可选取（滑杆调整选取的区域）。', '清除全部', '删除区域'] : ['提示：在圖片上拖曳可新增打碼區域；點選區域可選取（滑桿調整選取的區域）。', '清除全部', '刪除區域']);
  function mzRegions() { if (!MZ) MZ = [{ x: v('x'), y: v('y'), w: v('w'), h: v('h') }]; window.__mzRegions = MZ; return MZ; }
  function mzSliders(q) { [['x', q.x], ['y', q.y], ['w', q.w], ['h', q.h]].forEach(function (a) { var el = $(a[0]); el.value = Math.round(a[1]); var o = $(a[0] + '_v'); if (o) o.value = el.value; }); }
  function mzRerun() { mzInvalidate(); clearTimeout(tmr); tmr = setTimeout(autoRun, 50); }
  function mzDraw() { var wrap = $('out').querySelector('.mz-wrap'); if (!wrap) return; [].slice.call(wrap.querySelectorAll('.mz-rect')).forEach(function (e) { e.remove(); });
    MZ.forEach(function (q, i) { var sel = i === MZS, r = document.createElement('div'); r.className = 'mz-rect' + (sel ? ' mz-sel' : ''); r.style.cssText = 'position:absolute;pointer-events:none;border-radius:2px;' + (sel ? 'border:3px dashed #ef4444;outline:2px dashed #fff;outline-offset:-5px;box-shadow:0 0 0 1px rgba(0,0,0,.4)' : 'border:2px dashed #fff;outline:1px dashed #ef4444;outline-offset:-3px;opacity:.85');
      r.style.left = q.x + '%'; r.style.top = q.y + '%'; r.style.width = Math.min(q.w, 100 - q.x) + '%'; r.style.height = Math.min(q.h, 100 - q.y) + '%';
      if (sel) { var x = document.createElement('button'); x.type = 'button'; x.className = 'mz-del'; x.textContent = '×'; x.title = x.ariaLabel = mzT[2]; x.style.cssText = 'position:absolute;top:-2px;right:-2px;transform:translate(40%,-40%);pointer-events:auto;width:28px;height:28px;min-width:0;padding:0;margin:0;border-radius:50%;border:2px solid #fff;background:#ef4444;color:#fff;font:bold 18px/22px sans-serif;cursor:pointer;touch-action:manipulation';
        x.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); x.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); MZ.splice(MZS, 1); MZS = Math.max(0, MZ.length - 1); if (MZ[MZS]) mzSliders(MZ[MZS]); mzRerun(); }); r.appendChild(x); }
      wrap.appendChild(r); }); }
  function mzMakeBar() { var bar = $('mzBar'); if (bar) return; bar = document.createElement('p'); bar.id = 'mzBar'; bar.className = 'note mz-bar'; bar.style.minHeight = '3em'; bar.textContent = mzT[0] + ' '; var clr = document.createElement('button'); clr.type = 'button'; clr.className = 'secondary outline mz-clear'; clr.textContent = mzT[1]; clr.style.cssText = 'padding:.2rem .7rem;margin:0 0 0 .3rem;width:auto;display:inline-block;font-size:.85rem';
    clr.addEventListener('click', function () { MZ = []; MZS = 0; mzRerun(); }); bar.appendChild(clr); $('out').parentNode.insertBefore(bar, $('out')); }
  function mosaicUI() { var im = $('out').querySelector('.outitem img'); if (!im) return; var a = im.parentNode, wrap = document.createElement('div');
    wrap.className = 'mz-wrap'; wrap.style.cssText = 'position:relative;width:fit-content;max-width:100%;margin:0 auto;touch-action:none;cursor:crosshair;user-select:none;-webkit-user-select:none';
    a.parentNode.insertBefore(wrap, a); wrap.appendChild(im); a.remove(); im.style.marginBottom = '0'; im.draggable = false;
    im.decode ? im.decode().then(function () { $('out').style.minHeight = ''; }, function () { $('out').style.minHeight = ''; }) : ($('out').style.minHeight = '');
    mzMakeBar();
    var live = document.createElement('div'); live.style.cssText = 'position:absolute;pointer-events:none;border:2px dashed #ef4444;display:none'; wrap.appendChild(live); mzDraw();
    var st = null, cur = null; function pt(e) { var r = im.getBoundingClientRect(); return { x: Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)), y: Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100)) }; }
    wrap.addEventListener('pointerdown', function (e) { e.preventDefault(); window.__mzDrag = true; st = pt(e); cur = null; try { wrap.setPointerCapture(e.pointerId); } catch (_) {} });
    wrap.addEventListener('pointermove', function (e) { if (!st) return; var p = pt(e); cur = { x: Math.min(st.x, p.x), y: Math.min(st.y, p.y), w: Math.abs(p.x - st.x), h: Math.abs(p.y - st.y) }; if (cur.w < 1 && cur.h < 1) return; live.style.display = 'block'; live.style.left = cur.x + '%'; live.style.top = cur.y + '%'; live.style.width = cur.w + '%'; live.style.height = cur.h + '%'; });
    function end() { window.__mzDrag = false; if (!st) return; var s0 = st; st = null; live.style.display = 'none';
      if (cur && cur.w >= 1 && cur.h >= 1) { var q = { x: Math.round(cur.x), y: Math.round(cur.y), w: Math.max(1, Math.round(cur.w)), h: Math.max(1, Math.round(cur.h)) }; MZ.push(q); MZS = MZ.length - 1; mzSliders(q); mzRerun(); return; }
      for (var i = MZ.length - 1; i >= 0; i--) { var q2 = MZ[i]; if (s0.x >= q2.x && s0.x <= q2.x + q2.w && s0.y >= q2.y && s0.y <= q2.y + q2.h) { MZS = i; mzSliders(q2); mzDraw(); return; } } }
    wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', function () { window.__mzDrag = false; st = null; live.style.display = 'none'; }); }
  if (TOOL === 'mosaic') mzMakeBar();
  // 滑桿編輯選取的區域（框線即時移動，重新處理有防抖）；沒有區域時以滑桿新增一個
  if (TOOL === 'mosaic') box.addEventListener('input', function (e) { if (!/^[xywh]$/.test(e.target.id)) return; mzRegions(); var q = { x: v('x'), y: v('y'), w: v('w'), h: v('h') }; if (!MZ.length) { MZ.push(q); MZS = 0; } else MZ[MZS] = q; mzDraw(); }, true);
  if (location.protocol === 'file:' && TOOL === 'removebg') msg(T.file);
})();
