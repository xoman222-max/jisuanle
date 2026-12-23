/* 2027（民國 116 年）連假與請假攻略
 * 資料來源：行政院人事行政總處「116 年（西元 2027 年）中華民國政府行政機關辦公日曆表」（資料開放平臺 CSV，2026/07 版；行政院 2026/05/21 核定）
 * 全年放假 121 天、無補班日。只列「平日」放假日；週六、週日一律當休息日。
 * 範圍：2027/1/1 – 2027/12/31，另加 2028/1/1（週六）、1/2（週日）供年底連假計算（12/31 補假接上）。 */
(function (root) {
  var H = {
    '2027-01-01': '開國紀念日', '2027-02-04': '小年夜', '2027-02-05': '農曆除夕', '2027-02-08': '春節（初三）', '2027-02-09': '補假（春節初一）', '2027-02-10': '補假（春節初二）',
    '2027-03-01': '補假（和平紀念日 2/28 逢週日）', '2027-04-05': '清明節', '2027-04-06': '補假（兒童節 4/4 逢週日）', '2027-04-30': '補假（勞動節 5/1 逢週六）',
    '2027-06-09': '端午節', '2027-09-15': '中秋節', '2027-09-28': '孔子誕辰紀念日／教師節', '2027-10-11': '補假（國慶日 10/10 逢週日）',
    '2027-10-25': '臺灣光復暨金門古寧頭大捷紀念日', '2027-12-24': '補假（行憲紀念日 12/25 逢週六）', '2027-12-31': '補假（2028/1/1 開國紀念日逢週六）'
  };
  var START = Date.UTC(2027, 0, 1), END = Date.UTC(2028, 0, 2), DAY = 864e5, WD = ['日', '一', '二', '三', '四', '五', '六'];
  function key(t) { var d = new Date(t); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  var days = [];
  for (var t = START; t <= END; t += DAY) { var d = new Date(t), w = d.getUTCDay(), k = key(t); days.push({ t: t, key: k, w: w, off: w === 0 || w === 6 || !!H[k] || k === '2028-01-01' || k === '2028-01-02', name: H[k] || '' }); }
  function md(i) { var d = new Date(days[i].t); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + '（' + WD[d.getUTCDay()] + '）'; }
  function mdShort(i) { var d = new Date(days[i].t); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate(); }
  // 不請假的連續休假（≥ minLen 天）
  function blocks(minLen) {
    var out = [], i = 0;
    while (i < days.length) {
      if (!days[i].off) { i++; continue; }
      var j = i; while (j + 1 < days.length && days[j + 1].off) j++;
      var len = j - i + 1, hasHoliday = false;
      for (var k = i; k <= j; k++) if (days[k].name || days[k].key >= '2028-01-01') hasHoliday = true;
      if (len >= (minLen || 3) && hasHoliday) out.push({ from: i, to: j, len: len });
      i = j + 1;
    }
    return out;
  }
  // 最多請 n 天假（只能請平日），找出最長的連休；回傳互不重疊的前 top 組
  // 做法：滑動視窗，視窗內的上班日（＝要請的假）不超過 n 天，且不能再往左延伸；視窗必須包含至少一個放假日（不是只靠週末加請假）
  function best(n, top) {
    n = Math.max(0, Math.min(10, Math.floor(Number(n) || 0))); var cands = [], i, j, k;
    for (i = 0; i < days.length; i++) {
      var used = 0, hol = false, end = i - 1;
      for (j = i; j < days.length; j++) { if (!days[j].off) { if (used === n) break; used++; } if (days[j].name || days[j].key >= '2028-01-01') hol = true; end = j; }
      if (end < i) continue;
      if (i > 0 && (days[i - 1].off || used < n)) continue;                // 左邊還能再延伸，不是最大視窗
      if (!hol) continue;
      var leave = []; for (k = i; k <= end; k++) if (!days[k].off) leave.push(k);
      if (end + 1 < days.length && used < n) {}                            // 到資料尾端
      cands.push({ from: i, to: end, len: end - i + 1, leave: leave });
    }
    cands.sort(function (a, b) { return b.len - a.len || a.leave.length - b.leave.length || a.from - b.from; });
    var picked = [];
    cands.forEach(function (c) { if (picked.length >= (top || 5)) return; if (picked.every(function (p) { return c.to < p.from || c.from > p.to; })) picked.push(c); });
    return picked;
  }
  // 最長連休必須包含指定的官方假日；同一假日可以有多個不同請假方案。
  function bestAround(n, holiday, top) {
    if (!Object.prototype.hasOwnProperty.call(H, holiday)) return [];
    n = Math.max(0, Math.min(10, Math.floor(Number(n) || 0)));
    var anchor = days.findIndex(function(d) { return d.key === holiday; }), out = [];
    for (var i = 0; i <= anchor; i++) {
      var leave = [], end = i - 1;
      for (var j = i; j < days.length; j++) {
        if (!days[j].off) { if (leave.length === n) break; leave.push(j); }
        end = j;
      }
      if (end < anchor || (i > 0 && (days[i - 1].off || leave.length < n))) continue;
      out.push({from:i,to:end,len:end-i+1,leave:leave});
    }
    out.sort(function(a,b){return b.len-a.len || a.leave.length-b.leave.length || a.from-b.from;});
    return out.slice(0,top || 5);
  }
  var api = { H: H, days: days, blocks: blocks, best: best, bestAround: bestAround, md: md, mdShort: mdShort };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.HOLI27 = api;

  var form = document.querySelector('form[data-tool2="holiday27"]'); if (!form) return;
  var out = document.getElementById('result'), sel = document.getElementById('leaveN'), target = document.getElementById('holidayTarget');
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function render() {
    var n = parseInt(sel.value, 10); if (isNaN(n) || n < 0) n = 0;
    var holiday = target ? target.value : '', list = holiday ? bestAround(n, holiday, 5) : best(n, 5), html = '';
    if (!list.length) { out.innerHTML = '<p class="note">請 ' + n + ' 天假，找不到比原本更長的連休。</p>'; return; }
    html += '<div>' + (holiday ? ('指定假日：' + esc(H[holiday]) + '；') : '') + '最多請 ' + n + ' 天假，最長可連休</div><div class="big">' + list[0].len + ' 天</div>';
    html += '<div class="scroll"><table><thead><tr><th>連休期間</th><th>連休天數</th><th>要請的假</th></tr></thead><tbody>' + list.map(function (c) {
      return '<tr><td>' + md(c.from) + ' – ' + md(c.to) + '</td><td>' + c.len + ' 天</td><td>' + (c.leave.length ? c.leave.length + ' 天：' + c.leave.map(mdShort).join('、') : '不用請假') + '</td></tr>';
    }).join('') + '</tbody></table></div><p class="note">' + (holiday ? '列出指定假日最多 5 種方案，日期可能重疊，擇一即可。' : '只列互不重疊的前 5 組；') + '「請假」只會用到平日，週末與放假日不用請。以政府機關辦公日曆為準，公司另有規定時請以公司為準。</p>';
    out.innerHTML = html;
  }
  form.addEventListener('input', render); form.addEventListener('change', render); form.addEventListener('submit', function (e) { e.preventDefault(); render(); });
  render();
})(this);

