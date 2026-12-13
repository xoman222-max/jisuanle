/* 年終獎金實領試算（台灣） */
(function (root) {
  // 財政部 115、116 年薪資所得扣繳稅額表，居住者非每月給付薪資。
  var rates = (typeof module !== 'undefined' && module.exports) ? require('../rates.js') : root.RATES;
  var CONFIG = {
    verified: '2026-12-13',
    whThreshold: 90501,   // 居住者非每月給付薪資起扣標準：單次給付「達」此金額按全額扣 5%（115、116 年度，財政部稅務入口網 1506）
    whRate: 0.05,
    nhiRate: 0.0211,      // 二代健保補充保費費率（110/1/1 起）
    nhiMultiple: 4,       // 全年累計獎金超過「當月投保金額 × 4」的部分才計收
    nhiCapPerPay: 10000000, // 超過部分單次以 1,000 萬元為限
    // 每月最低工資：給付當時有效者（115 年 29,500、116/1/1 起 30,900，行政院已核定）；依今天日期（台北時間）由 rates.js 決定
    minWage: rates.params().minWageMonthly,
    nrLowMult: 1.5,       // 非居住者：全月薪資給付總額 ≤ 最低工資 × 1.5 → 6%，否則 18%
    nrLowRate: 0.06,
    nrRate: 0.18
  };

  /* 健保投保金額：沿用勞健保試算的 Calc.healthGrade（js/rates.js 的 healthGrades＝健保署「投保金額分級表」），
     取「≥ 月薪」的最小級距，超過最高級（313,000）以最高級計。 */
  var TWN = (typeof module !== 'undefined' && module.exports) ? require('./tw.js') : null;
  function insuredGrade(salary, year) { var T = TWN || root.Calc || {}; return salary > 0 && T.healthGrade ? T.healthGrade(salary, year) : salary; }

  /* opts: { salary, insured, payments: [金額...], resident: true, year, priorBonus }；insured 未填時依月薪自動對應投保金額級距 */
  function calc(opts, C) {
    var year = opts.year, prior = Math.max(0, Math.round(+opts.priorBonus || 0));
    C = C || Object.assign({}, CONFIG, { minWage: rates.params(year).minWageMonthly });
    var salary = Math.max(0, +opts.salary || 0), insured = +opts.insured > 0 ? +opts.insured : insuredGrade(salary, year), resident = opts.resident !== false;
    var pays = (opts.payments || []).map(function (x) { return Math.max(0, Math.round(+x || 0)); }).filter(function (x) { return x > 0; });
    var nrLine = C.minWage * C.nrLowMult, cum = 0, nhiCum = 0, rows = [];
    pays.forEach(function (amt) {
      var tax, rule;
      if (resident) {
        if (amt >= C.whThreshold) { tax = Math.round(amt * C.whRate); rule = '達 ' + C.whThreshold.toLocaleString() + ' 元 → 全額 × 5%'; }
        else { tax = 0; rule = '未達 ' + C.whThreshold.toLocaleString() + ' 元 → 免預扣'; }
      } else {
        var month = salary + amt, low = month <= nrLine;
        tax = Math.round(amt * (low ? C.nrLowRate : C.nrRate)); rule = '非居住者：當月薪資＋獎金 ' + month.toLocaleString() + ' 元' + (low ? ' ≤ ' : ' > ') + nrLine.toLocaleString() + ' → ' + (low ? '6%' : '18%');
      }
      cum += amt;
      var over = prior + cum - insured * C.nhiMultiple, base = Math.min(Math.max(0, over), amt, C.nhiCapPerPay), nhi = Math.round(base * C.nhiRate);
      nhiCum += nhi;
      rows.push({ amount: amt, tax: tax, rule: rule, nhiBase: base, nhi: nhi, net: amt - tax - nhi });
    });
    var tax = rows.reduce(function (s, r) { return s + r.tax; }, 0);
    return { total: cum, priorBonus: prior, cumulative: prior + cum, insured: insured, nhiLine: insured * C.nhiMultiple, tax: tax, nhi: nhiCum, net: cum - tax - nhiCum, rows: rows, nrLine: nrLine };
  }

  var api = { CONFIG: CONFIG, calc: calc, insuredGrade: insuredGrade };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.BONUSTW = api;

  function fmt(n) { return Number(n).toLocaleString('zh-TW', { maximumFractionDigits: 0 }); }
  function $(id) { return document.getElementById(id); }
  function n(id) { var x = parseFloat(($(id) || {}).value); return isNaN(x) ? 0 : x; }
  var form = document.querySelector('form[data-tool2="bonus-tw"]'); if (!form) return;
  var out = $('result'), insTouched = false;
  $('bonusYear').value = rates.currentYear();
  $('insured').addEventListener('input', function () { insTouched = $('insured').value !== ''; });
  function sync() {
    var byAmt = $('mode').value === 'amount', split = $('payway').value === 'split';
    $('fMode').hidden = split; $('fMonths').hidden = byAmt || split; $('fAmount').hidden = !byAmt || split; $('fSplit').hidden = !split;
    var g = insuredGrade(n('salary'), $('bonusYear').value), note = $('insNote');
    if (!insTouched && document.activeElement !== $('insured')) $('insured').value = g || '';
    if (note) note.textContent = insTouched ? '已手動修改；清空就會改回依分級表自動對應。'
      : (g ? '已依健保投保金額分級表自動對應：月薪 ' + fmt(n('salary')) + ' 元 → 投保金額 ' + fmt(g) + ' 元。薪資單上不同可以直接改。' : '');
    $('gradeHint').hidden = !rates.params($('bonusYear').value).healthGradesDraft;
  }
  function render() {
    sync();
    var salary = n('salary'), split = $('payway').value === 'split', pays;
    if (split) pays = [n('p1'), n('p2'), n('p3')];
    else pays = [$('mode').value === 'amount' ? n('amount') : Math.round(salary * n('months'))];
    if (!$('priorBonus').validity.valid || !(n('insured') > 0) || salary < 0) {
      out.textContent = '請核對月薪、投保金額和先前獎金。投保金額須大於零，先前獎金請填非負整數。'; return;
    }
    if (split && $('resident').value === 'no' && pays.filter(x=>x>0).length>1) {
      out.textContent = '非居住者須按全月給付總額判斷稅率，此處僅支援單筆獎金。請向給付單位核對分次給付。'; return;
    }
    var r = calc({ year: $('bonusYear').value, priorBonus: n('priorBonus'), salary: salary, insured: n('insured'), payments: pays, resident: $('resident').value !== 'no' });
    if (!r.total) { out.innerHTML = '<p class="note">輸入月薪與年終月數（或金額）就會自動計算。</p>'; return; }
    var rows = [['年終獎金總額', fmt(r.total) + ' 元']];
    r.rows.forEach(function (x, i) { rows.push([(r.rows.length > 1 ? '第 ' + (i + 1) + ' 筆 ' : '') + fmt(x.amount) + ' 元 所得稅預扣', fmt(x.tax) + ' 元（' + x.rule + '）']); });
    rows.push(['所得稅預扣合計', fmt(r.tax) + ' 元']);
    rows.push(['同單位今年先前獎金', fmt(r.priorBonus) + ' 元'], ['含本次累計／四倍投保門檻', fmt(r.cumulative) + ' ／ ' + fmt(r.nhiLine) + ' 元']);
    r.rows.forEach(function (x,i) {
      rows.push([(r.rows.length>1?'第 '+(i+1)+' 筆':'本次')+'補充保費', fmt(x.nhiBase)+' 元 × 2.11% ≈ '+fmt(x.nhi)+' 元']);
    });
    rows.push(['健保補充保費合計', fmt(r.nhi)+' 元']);
    if (r.rows.length > 1) r.rows.forEach(function (x, i) { rows.push(['　第 ' + (i + 1) + ' 筆實領', fmt(x.net) + ' 元（扣稅 ' + fmt(x.tax) + '、補充保費 ' + fmt(x.nhi) + '）']); });
    out.innerHTML = '<div>實領金額</div><div class="big">' + fmt(r.net) + ' 元</div><div class="kv">' + rows.map(function (p) { return '<div>' + p[0] + '</div><div>' + p[1] + '</div>'; }).join('') + '</div><p class="note">居住者的 5% 為預扣，結算時多退少補。實際以公司申報為準。</p>';
  }
  form.addEventListener('input', render); form.addEventListener('change', render); render();
})(this);
