// Generate small, deterministic PNGs locally. Use the normal file input and encoder.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const button = byId('try-example');
  const gif = !!byId('delay');
  const input = byId(gif ? 'files' : 'file');
  if (!button || !input || !window.DataTransfer || !window.File || !HTMLCanvasElement.prototype.toBlob) return;
  const hasFile = () => input.files.length || window.__testFiles || window.__handoff;
  const refresh = () => { button.hidden = !!hasFile(); };
  input.addEventListener('change', refresh);
  refresh();

  function frame(i) {
    const c = document.createElement('canvas');
    c.width = 320; c.height = 180;
    const g = c.getContext('2d');
    g.fillStyle = '#f1f5f9'; g.fillRect(0, 0, 320, 180);
    if (gif) {
      g.fillStyle = '#1e293b'; g.fillRect(24, 88, 272, 4);
      for (let j = 0; j < 8; j++) {
        g.fillStyle = j <= i ? '#0f766e' : '#cbd5e1';
        g.fillRect(24 + j * 35, 138, 27, 8);
      }
      g.fillStyle = '#1d4ed8'; g.beginPath();
      g.arc(34 + i * 36, 90 - [0, 30, 44, 48, 48, 44, 30, 0][i], 17, 0, 2 * Math.PI);
      g.fill();
    } else {
      g.fillStyle = '#0f172a'; g.font = 'bold 40px sans-serif'; g.fillText('B8  O0  I1', 18, 56);
      for (let w = 1; w <= 4; w++) {
        for (let j = 0; j < 8; j++) g.fillRect(20 + (w - 1) * 73 + j * 2 * w, 82, w, 66);
      }
      g.fillStyle = '#0f766e'; g.fillRect(20, 156, 280, 4);
    }
    return new Promise((resolve, reject) => c.toBlob(blob => {
      if (blob) resolve(new File([blob], 'sample-' + (i + 1) + '.png', {type: 'image/png'}));
      else reject(new Error('PNG'));
    }));
  }

  button.addEventListener('click', async () => {
    if (hasFile()) return;
    button.disabled = true;
    try {
      const dt = new DataTransfer();
      const files = await Promise.all(Array.from({length: gif ? 8 : 1}, (_, i) => frame(i)));
      if (hasFile()) return;
      files.forEach(file => dt.items.add(file));
      input.files = dt.files;
      if (!input.files.length) throw new Error('FileList');
      if (gif) {
        byId('width').value = 320; byId('delay').value = 100; byId('loop').checked = true;
      } else {
        const mode = byId('mode');
        mode.value = 'basic'; mode.dispatchEvent(new Event('change', {bubbles: true}));
        byId('scale').value = 2; byId('sharp').value = 0.5;
        // The native image loader sets its source before displaying this preview.
        const sample = input.files[0];
        function ready(e) {
          if (e.target.id !== 'srcPreview') return;
          document.removeEventListener('load', ready, true);
          if (input.files[0] === sample && mode.value === 'basic') byId('go').click();
        }
        document.addEventListener('load', ready, true);
      }
      input.dispatchEvent(new Event('change', {bubbles: true}));
      if (gif) byId('go').click();
    } catch (_) {
      button.hidden = true;
      input.focus();
    } finally {
      button.disabled = false;
    }
  });
})();
