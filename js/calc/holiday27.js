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
  // RFC 5545: date-only DTSTART, exclusive DTEND, UTF-8 byte-wise line folding.
  function icsText(value) {
    return String(value).replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  }
  function foldIcs(line) {
    var encoder = new TextEncoder(), rows = [], row = '', bytes = 0;
    for (var ch of line) {
      var n = encoder.encode(ch).length;
      if (bytes + n > 75) { rows.push(row); row = ' '; bytes = 1; }
      row += ch; bytes += n;
    }
    rows.push(row);
    return rows.join('\r\n');
  }
  function planToICS(plan, now) {
    if (!plan || !Number.isInteger(plan.from) || !Number.isInteger(plan.to) ||
        plan.from < 0 || plan.to >= days.length || plan.from > plan.to || !Array.isArray(plan.leave) ||
        plan.len !== plan.to - plan.from + 1) throw new Error('無效的請假方案');
    var leave = [];
    for (var i = plan.from; i <= plan.to; i++) if (!days[i].off) leave.push(i);
    if (leave.length > 10 || leave.length !== plan.leave.length ||
        !leave.every(function(v, j) { return v === plan.leave[j]; })) throw new Error('無效的請假日期');
    if (!days.slice(plan.from, plan.to + 1).some(function(d) { return d.name || d.key >= '2028-01-01'; })) throw new Error('不包含官方假日');
    var date = function(t) { return key(t).replace(/-/g, ''); };
    var start = date(days[plan.from].t), end = date(days[plan.to].t + DAY);
    var stamp = (now || new Date()).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    var summary = '連休 ' + plan.len + ' 天｜請假規劃（未核准）';
    var description = '規劃期間：' + days[plan.from].key + ' 至 ' + days[plan.to].key +
      '\n需請假 ' + leave.length + ' 天：' + (leave.length ? leave.map(function(i){return days[i].key;}).join('、') : '不用請假') +
      '\n本事件僅供個人規劃，並非已核准假單；依公司規定確認。\n來源：https://jisuanle.com/holiday-2027/';
    return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//jisuanle.com//Holiday Plan//ZH-TW','CALSCALE:GREGORIAN',
      'BEGIN:VEVENT','UID:holiday27-' + start + '-' + end + '@jisuanle.com','DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + start,'DTEND;VALUE=DATE:' + end,'SUMMARY:' + icsText(summary),
      'DESCRIPTION:' + icsText(description),'STATUS:TENTATIVE','TRANSP:TRANSPARENT','END:VEVENT','END:VCALENDAR'].map(foldIcs).join('\r\n') + '\r\n';
  }
  var api = { H: H, days: days, blocks: blocks, best: best, bestAround: bestAround, md: md, mdShort: mdShort, planToICS: planToICS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.HOLI27 = api;

  var form = document.querySelector('form[data-tool2="holiday27"]'); if (!form) return;
  var out = document.getElementById('result'), sel = document.getElementById('leaveN'), target = document.getElementById('holidayTarget');
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  var currentPlans = [];
  function render() {
    var n = parseInt(sel.value, 10); if (isNaN(n) || n < 0) n = 0;
    var holiday = target ? target.value : '', list = holiday ? bestAround(n, holiday, 5) : best(n, 5), html = '';
    currentPlans = list;
    if (!list.length) { out.innerHTML = '<p class="note">請 ' + n + ' 天假，找不到比原本更長的連休。</p>'; return; }
    html += '<div>' + (holiday ? ('指定假日：' + esc(H[holiday]) + '；') : '') + '最多請 ' + n + ' 天假，最長可連休</div><div class="big">' + list[0].len + ' 天</div>';
    html += '<div class="scroll"><table><thead><tr><th>連休期間</th><th>連休天數</th><th>要請的假</th><th>日曆</th></tr></thead><tbody>' + list.map(function (c, index) {
      return '<tr><td>' + md(c.from) + ' – ' + md(c.to) + '</td><td>' + c.len + ' 天</td><td>' + (c.leave.length ? c.leave.length + ' 天：' + c.leave.map(mdShort).join('、') : '不用請假') + '</td><td><button type="button" data-holiday-ics="' + index + '">下載 ICS</button></td></tr>';
    }).join('') + '</tbody></table></div><p class="note">' + (holiday ? '列出指定假日最多 5 種方案，日期可能重疊，擇一即可。' : '只列互不重疊的前 5 組；') + '「請假」只會用到平日，週末與放假日不用請。以政府機關辦公日曆為準，公司另有規定時請以公司為準。</p><p class="note">下載 ICS 可手動匯入個人行事曆；只下載選定的一個方案，檔案標記為全天、暫定、不佔用時間，並列出需請假的日期。避免重複匯入；下載不會替你請假或寫入日曆。</p>';
    out.innerHTML = html;
  }
  out.addEventListener('click', function(e) {
    var button = e.target.closest && e.target.closest('button[data-holiday-ics]');
    if (!button || !out.contains(button)) return;
    var plan = currentPlans[Number(button.getAttribute('data-holiday-ics'))]; if (!plan) return;
    var url = URL.createObjectURL(new Blob([planToICS(plan)], {type:'text/calendar;charset=utf-8'}));
    var a = document.createElement('a');
    a.href = url; a.download = 'holiday-plan-' + days[plan.from].key + '-' + days[plan.to].key + '.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){URL.revokeObjectURL(url);}, 1000);
  });
  form.addEventListener('input', render); form.addEventListener('change', render); form.addEventListener('submit', function (e) { e.preventDefault(); render(); });
  render();
})(this);

