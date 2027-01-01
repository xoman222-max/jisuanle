/* 介面：讀取表單 → 呼叫 Calc 純函式 → 顯示結果 */
(function () {
  var C = window.Calc, CN = document.documentElement.lang.indexOf('Hans') > 0;
  var cur = function (x, d) { return (CN ? '¥' : 'NT$') + Number(x).toLocaleString(CN ? 'zh-CN' : 'zh-TW', { minimumFractionDigits: d || 0, maximumFractionDigits: d == null ? 0 : d }); };
  var num = function (x, d) { return Number(x).toLocaleString('zh-TW', { maximumFractionDigits: d == null ? 2 : d }); };
  var pct = function (x) { return num(x * 100, 2) + '%'; };
  function el(id) { return document.getElementById(id); }
  function v(id) { var e = el(id); if (!e) return undefined; if (e.type === 'checkbox') return e.checked; if (e.tagName === 'SELECT' || e.type === 'date') return e.value; return e.value === '' ? NaN : parseFloat(e.value); }
  function kv(pairs) { return '<div class="kv">' + pairs.map(function (p) { return '<div>' + p[0] + '</div><div>' + p[1] + '</div>'; }).join('') + '</div>'; }
  function big(label, val) { return '<div>' + label + '</div><div class="big">' + val + '</div>'; }
  function table(head, rows) { return '<div class="scroll"><table><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  var T = CN ? { err: '请检查输入是否正确（需为有效的正数）', emp: '个人', er: '单位' } : { err: '請檢查輸入是否正確（需為有效的正數）', emp: '勞工自付', er: '雇主' };
  var R = {
    salary: function () { var r = C.takeHomeTW(v('salary'), v('dep'), v('self'), v('yr')); return r && big('每月實領', cur(r.net)) + kv([['勞保自付（普通事故）', cur(r.laborOrdinary.employee)], ['就保自付', cur(r.employment.employee)], ['健保自付（含眷屬）', cur(r.health.employee)], ['勞退自提', cur(r.pension.self)], ['扣除合計', cur(r.employeeTotal)], ['投保級距（勞保 / 就保 / 健保）', cur(r.laborGrade) + ' / ' + cur(r.employmentGrade) + ' / ' + cur(r.healthGrade)], ['雇主另提勞退 6%', cur(r.pension.employer)]]) + '<p class="note">未含所得稅預扣（月薪超過財政部公告門檻才需扣繳 5%）與福利金等。</p>'; },
    insurance: function () { var r = C.insuranceTW(v('salary'), v('dep'), v('self'), v('yr')); return r && kv([['勞保投保薪資', cur(r.laborGrade)], ['就保投保薪資', cur(r.employmentGrade)], ['健保投保金額', cur(r.healthGrade)], ['勞退提繳工資', cur(r.pensionWage)]]) + table(['項目', '勞工', '雇主', '政府'], [['勞保（普通事故）', cur(r.laborOrdinary.employee), cur(r.laborOrdinary.employer), cur(r.laborOrdinary.gov)], ['就保', cur(r.employment.employee), cur(r.employment.employer), cur(r.employment.gov)], ['健保', cur(r.health.employee), cur(r.health.employer), cur(r.health.gov)], ['職災保險', '-', cur(r.occ), '-'], ['勞退', cur(r.pension.self), cur(r.pension.employer), '-'], ['<b>合計</b>', '<b>' + cur(r.employeeTotal) + '</b>', '<b>' + cur(r.employerTotal) + '</b>', '<b>' + cur(r.labor.gov + r.health.gov) + '</b>']]); },
    tax: function () { var dep = v('dep') || 0, elder = v('elderly') || 0, kids = v('kids') || 0, married = v('married'), people = 1 + (married ? 1 : 0) + dep; if (![dep, elder, kids].every(Number.isInteger) || kids > dep || elder + kids > people || Math.min(dep, elder, kids) < 0) return '<p class="err">請填入正確的整數人數；未成年子女須包含在扶養人數內，70 歲以上及未成年子女合計不得超過申報戶人數。</p>'; var r = C.incomeTaxTW({ year: v('year'), salary: v('salary'), married: married, spouseSalary: v('spouse') || 0, dependents: dep, elderly: elder, children: kids, otherIncome: v('other') || 0, itemized: v('itemized') || 0, includeBasicLiving: true }); if (!r || !Number.isFinite(v('salary'))) return null; var known = r.basicLiving != null; return big('應納稅額（簡化估算）', cur(r.tax)) + kv([['薪資所得（扣除薪資特別扣除額後）', cur(r.salaryIncome)], ['所得合計（扣除薪資特扣後）', cur(r.gross)], ['免稅額', '-' + cur(r.exemption)], [r.usedItemized ? '列舉扣除額' : '標準扣除額', '-' + cur(r.general)], ['基本生活費差額', known ? '-' + cur(r.basicLiving) : '未計入（本年度金額未取得）'], ['綜合所得淨額', cur(r.net)], ['適用稅率', pct(r.rate)]]) + '<p class="note">' + (known ? '基本生活費每人 ' + cur(r.livingPerPerson) + '，僅按目前輸入的免稅額、一般扣除額試算差額。' : '本年度基本生活費金額未取得，暫不扣除差額。') + '未含其他特別扣除額及夫妻分開計稅比較，實際以正式申報為準。</p>'; },
    mortgage: function () { var r = C.mortgage({ principal: v('amount') * (CN ? 1 : 10000), annualRate: v('rate'), years: v('years'), graceYears: v('grace') || 0, method: v('method') }); if (!r) return null; return (r.gracePayment ? big('寬限期每月（只繳息）', cur(r.gracePayment)) : '') + big(v('method') === 'principal' ? '首期月付' : '每月應繳', cur(r.firstPayment)) + kv([['總利息', cur(r.totalInterest)], ['本息總額', cur(r.totalPayment)], ['最後一期', cur(r.lastPayment)]]) + '<h3>攤還表</h3>' + table(['期數', '月付', '本金', '利息', '剩餘本金'], r.rows.map(function (x) { return [x.month, cur(x.payment), cur(x.principal), cur(x.interest), cur(x.balance)]; })); },
    apr: function () { var principal = v('amount'), payment = v('pay'), n = v('n'), fee = v('fee') || 0; if (![principal,payment,n,fee].every(Number.isFinite) || principal <= 0 || payment <= 0 || n < 1 || n > 600 || !Number.isInteger(n) || fee < 0 || fee >= principal) return null; var r = C.aprFromInstallments(principal, payment, n, fee); if (r && r.monthly === 1 && payment * (1 - Math.pow(2, -n)) > principal - fee + 1e-8) return null; return r && big('總費用年百分率（APR 試算）', num(r.effective || 0, 2) + '%') + kv([['月利率', num(r.monthly * 100, 3) + '%'], ['名目年化率（月利率 × 12）', num(r.apr, 2) + '%'], ['總利息 + 費用', cur(r.totalInterest + (v('fee') || 0))]]); },
    deposit: function () { var r = C.deposit({ principal: v('principal') || 0, monthly: v('monthly') || 0, annualRate: v('rate'), years: v('years'), freq: +v('freq') }); return r && big(CN ? '到期本息合计' : '到期本利和', cur(r.total)) + kv([[CN ? '累计本金' : '累計投入本金', cur(r.contributed)], [CN ? '利息收益' : '利息收入', cur(r.interest)]]); },
    pension: function () { var r = C.pensionProjectionTW({ salary: v('salary'), years: v('years'), selfRate: v('self') || 0, returnRate: v('ret') || 0, growth: v('growth') || 0, balance: v('balance') || 0, payoutYears: 24 }); return r && big('退休時專戶累積', cur(r.balance)) + kv([['累計提繳本金', cur(r.contributed)], ['投資收益', cur(r.balance - r.contributed - (v('balance') || 0))], ['月退休金約（分 24 年領）', cur(r.monthly)]]) + '<p class="note">未計物價上漲；實際月退依勞保局年金生命表與利率計算。</p>'; },
    bmi: function () { var r = C.bmi(v('h'), v('w'), CN ? 'cn' : 'tw'); return r && big('BMI', num(r.bmi, 1) + '（' + r.category + '）') + kv([[CN ? '正常体重范围' : '健康體重範圍', num(r.normalMin, 1) + ' – ' + num(r.normalMax, 1) + ' kg'], [CN ? '理想体重 (BMI 22)' : '理想體重 (BMI 22)', num(r.ideal, 1) + ' kg']]); },
    tdee: function () { var r = C.tdee({ sex: v('sex'), age: v('age'), height: v('h'), weight: v('w'), activity: +v('act') }); return r && big('每日總消耗 TDEE', num(r.tdee, 0) + ' 大卡') + kv([['基礎代謝 BMR', num(r.bmr, 0) + ' 大卡'], ['減重建議攝取（-500）', num(r.lose, 0) + ' 大卡'], ['增肌建議攝取（+300）', num(r.gain, 0) + ' 大卡']]); },
    overtime: function () { var r = C.overtimeTW({ monthly: v('monthly'), hours: v('hours'), type: v('type') }); return r && big('加班費', cur(r.pay)) + kv([['平日每小時工資（月薪÷240）', cur(r.hourly, 2)]]); },
    leave: function () { var d = C.ymd(v('start'), v('end')); if (!d) return null; var m = d.years * 12 + d.months, n = C.annualLeaveTW(m); return big('特休天數', n + ' 天') + kv([['年資', d.years + ' 年 ' + d.months + ' 個月']]); },
    severance: function () { var y = v('y') || 0, m = v('m') || 0, d = v('d') || 0; var r = C.severanceTW(v('wage'), y, m, d); if (!r || !(y + m + d > 0)) return null; return big('資遣費（新制估算）', cur(r.amount)) + kv([['年資', num(r.seniority, 3) + ' 年'], ['給付月數（上限 6 個月）', num(r.months, 3)]]) + '<p class="note">月數顯示到小數三位，金額以完整基數計算。適用勞基法第16條的終止事由，另按年資確認預告期間或工資；未計未休特休等項目。</p>'; },
    date: function () { var a = v('a'), b = v('b'), d = C.daysBetween(a, b); if (d === null) return null; var y = d >= 0 ? C.ymd(a, b) : C.ymd(b, a), n = v('n') || 0, add = C.addDays(a, n); if (add === null) return null; var wd = ['日', '一', '二', '三', '四', '五', '六'][new Date(add + 'T00:00:00Z').getUTCDay()]; return big(CN ? '相差天数' : '相差天數', Math.abs(d) + ' 天') + kv([[CN ? '年月日' : '年月日', y.years + ' 年 ' + y.months + ' 月 ' + y.days + ' 日'], [CN ? '工作日（周一至五，含首尾）' : '平日（週一至五，含頭尾）', C.weekdayCount(d >= 0 ? a : b, d >= 0 ? b : a)], ['<b>' + (CN ? '开始日期' : '起始日') + (n >= 0 ? (CN ? '往后 ' : '往後 ') + n : (CN ? '往前 ' : '往前 ') + (-n)) + ' 天</b>', '<b>' + add + '（' + (CN ? '周' : '週') + wd + '）</b>']].concat(CN ? [] : [['起始日民國年', '民國 ' + C.toROC(+a.slice(0, 4)) + ' 年']])); },
    age: function () { var g = C.age(v('birth'), v('on')); if (!g) return null; var z = CN ? { '龍': '龙', '馬': '马', '雞': '鸡', '豬': '猪' }[g.zodiac] || g.zodiac : g.zodiac, st = CN ? g.star.replace('牡羊', '白羊').replace('雙', '双').replace('處', '处').replace('獅', '狮').replace('蠍', '蝎').replace('瓶', '瓶') : g.star; return big(CN ? '周岁' : '週歲（實歲）', g.years + (CN ? ' 岁' : ' 歲')) + kv([[CN ? '精确年龄' : '精確年齡', g.years + ' 年 ' + g.months + (CN ? ' 个月 ' : ' 個月 ') + g.days + ' 天'], [CN ? '虚岁' : '虛歲', g.nominal + (CN ? ' 岁' : ' 歲')], [CN ? '已出生天数' : '已出生天數', g.totalDays.toLocaleString() + ' 天'], [CN ? '下次生日' : '下次生日', g.nextBirthday + (g.daysToNext === 0 ? (CN ? '（就是今天，生日快乐！）' : '（就是今天，生日快樂！）') : (CN ? '（还有 ' : '（還有 ') + g.daysToNext + (CN ? ' 天，满 ' : ' 天，滿 ') + g.nextAge + (CN ? ' 岁）' : ' 歲）'))]].concat(CN ? [] : [['出生年（民國）', g.rocYear > 0 ? '民國 ' + g.rocYear + ' 年' : '民國前 ' + (1 - g.rocYear) + ' 年']]).concat([[CN ? '生肖（按公历年概算）' : '生肖（以西元年概算）', z], [CN ? '星座' : '星座', st]])); },
    units: function () { var cat = v('cat'), val = v('val'), u = C.UNITS[cat]; if (!u || isNaN(val)) return null; var from = v('from'); if (!(from in u.u)) return null; return table([CN ? '单位' : '單位', CN ? '换算结果' : '換算結果'], Object.keys(u.u).map(function (k) { return [k, num(C.convert(cat, val, from, k), 6)]; })); },
    // ---- CN ----
    'cn-tax': function () { var r = C.cumulativeTaxCN(v('salary'), v('ins') || 0, v('special') || 0); if (!r || isNaN(v('salary'))) return null; return big('全年个税', cur(r.annualTax, 2)) + table(['月份', '累计应纳税所得额', '税率', '当月预扣', '税后'], r.rows.map(function (x) { return [x.month + '月', cur(x.taxable, 2), pct(x.rate), cur(x.tax, 2), cur(x.net, 2)]; })); },
    'cn-social': function () { var r = C.socialCN(v('city'), v('salary'), v('hf') / 100); if (!r) return null; var t = C.cumulativeTaxCN(v('salary'), r.personalTotal, v('special') || 0), m1 = t.rows[0]; var p = r.personal, e = r.employer; return big('首月到手', cur(m1.net, 2)) + kv([['缴费基数', cur(r.base)], ['首月个税', cur(m1.tax, 2)], ['全年个税', cur(t.annualTax, 2)]]) + table(['项目', '个人', '单位'], [['养老保险', cur(p.pension, 2), cur(e.pension, 2)], ['医疗保险', cur(p.medical, 2), cur(e.medical, 2)], ['失业保险', cur(p.unemployment, 2), cur(e.unemployment, 2)], ['工伤保险', '-', cur(e.injury, 2)], ['住房公积金', cur(p.housingFund), cur(e.housingFund)], ['<b>合计</b>', '<b>' + cur(r.personalTotal, 2) + '</b>', '<b>' + cur(r.employerTotal, 2) + '</b>']]) + '<p class="note">累计预扣法下，年中收入累计越高，后续月份税率可能上升，到手会减少。</p>'; },
    'cn-bonus': function () { var r = C.bonusTaxCN(v('bonus'), v('taxable') || 0); if (!r || isNaN(v('bonus'))) return null; return big('推荐方式', r.better === 'separate' ? '单独计税' : '并入综合所得') + kv([['年终奖单独计税税额', cur(r.separate, 2)], ['适用税率', pct(r.rate)], ['单独计税：全年总税额', cur(r.separateTotal, 2)], ['并入综合所得：全年总税额', cur(r.combinedTotal, 2)], ['税后年终奖（单独计税）', cur(v('bonus') - r.separate, 2)]]); },
    'cn-mortgage': function () { var w = 10000, t = v('type'), yrs = v('years'), m = v('method'), a, b; if (t === 'combo') { a = C.mortgage({ principal: v('amount') * w, annualRate: v('rate'), years: yrs, method: m }); b = C.mortgage({ principal: v('hfAmount') * w, annualRate: v('hfRate'), years: yrs, method: m }); if (!a || !b) return null; } else { a = C.mortgage({ principal: (t === 'hf' ? v('hfAmount') : v('amount')) * w, annualRate: t === 'hf' ? v('hfRate') : v('rate'), years: yrs, method: m }); if (!a) return null; b = null; }
      var rows = a.rows.map(function (x, k) { var y = b ? b.rows[k] : null; return [x.month, cur(x.payment + (y ? y.payment : 0), 2), cur(x.principal + (y ? y.principal : 0), 2), cur(x.interest + (y ? y.interest : 0), 2), cur(x.balance + (y ? y.balance : 0), 2)]; });
      var first = a.firstPayment + (b ? b.firstPayment : 0), ti = a.totalInterest + (b ? b.totalInterest : 0);
      return big(m === 'principal' ? '首月月供' : '每月月供', cur(first, 2)) + kv([['总利息', cur(ti, 2)], ['还款总额', cur(a.totalPayment + (b ? b.totalPayment : 0), 2)]]) + '<h3>还款明细</h3>' + table(['期数', '月供', '本金', '利息', '剩余本金'], rows); },
    'cn-prepay': function () { var r = C.prepay({ balance: v('balance') * 10000, annualRate: v('rate'), months: v('months'), prepay: v('prepay') * 10000, mode: v('mode') }); return r && big('节省利息', cur(r.interestSaved, 2)) + kv([['原月供', cur(r.oldPayment, 2)], ['新月供', cur(r.newPayment, 2)], ['剩余期数', v('months') + ' → ' + r.newMonths + ' 个月'], ['原剩余利息', cur(r.oldInterest, 2)], ['新剩余利息', cur(r.newInterest, 2)]]); },
    'cn-overtime': function () { var r = C.overtimeCN(v('monthly'), v('hours'), v('type')); return r && big('加班费', cur(r.pay, 2)) + kv([['小时工资（月薪÷21.75÷8）', cur(r.hourly, 2)]]); },
    'cn-leave': function () { var y = v('years'), n = C.annualLeaveCN(y); if (n === null) return null; var cy = v('thisYear'), days = isNaN(cy) ? n : Math.floor(cy / 365 * n); return big('法定年休假', n + ' 天') + kv([['当年剩余日历天数折算', isNaN(cy) ? '-' : days + ' 天']]); },
    'cn-comp': function () { var r = C.compensationCN({ wage: v('wage'), years: v('years') || 0, months: v('months') || 0, avgWage: v('avg') || 0, type: v('type') }); return r && big('经济补偿/赔偿金', cur(r.amount, 2)) + kv([['计算年限 N', r.n], ['计算月工资', cur(r.monthWage, 2) + (r.capped ? '（已按 3 倍封顶）' : '')]]); }
  };
  R['cn-deposit'] = R.deposit; R['cn-bmi'] = R.bmi; R['cn-date'] = R.date; R['cn-age'] = R.age; R['cn-units'] = R.units;
  var yrSel = document.getElementById('yr'); if (yrSel && window.RATES && RATES.currentYear) yrSel.value = RATES.currentYear();
  var form = document.querySelector('form[data-tool]'); if (!form) return;
  var id = form.getAttribute('data-tool'), out = el('result');
  // 單位換算：依類別更新下拉
  var cat = el('cat');
  function fillUnits() { var u = C.UNITS[cat.value].u, f = el('from'), keep = f.value; f.innerHTML = Object.keys(u).map(function (k) { return '<option>' + k + '</option>'; }).join(''); if (keep in u) f.value = keep; }
  if (cat) { cat.addEventListener('change', fillUnits); fillUnits(); }
  var type = el('type');
  function run() {
    var bad = false; [].forEach.call(form.querySelectorAll('input[type=number]'), function (i) { var x = i.value === '' ? (i.required ? NaN : 0) : parseFloat(i.value); var b = isNaN(x) || (i.min !== '' && x < +i.min) || (i.max !== '' && x > +i.max); i.classList.toggle('bad', b); bad = bad || b; });
    var html = null; try { html = bad ? null : R[id](); } catch (e) { html = null; }
    out.innerHTML = html || '<p class="err">' + T.err + '</p>';
  }
  (function () { var t = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; }, td = t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()); [].forEach.call(form.querySelectorAll('input[data-def]'), function (i) { i.value = i.getAttribute('data-def') === 'YEAREND' ? t.getFullYear() + '-12-31' : td; }); })();
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-fill]'); if (!b) return; var f = JSON.parse(b.getAttribute('data-fill')), t = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; }, td = t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()); Object.keys(f).forEach(function (k) { var i = el(k); if (i) i.value = f[k] === 'TODAY' ? td : f[k]; }); run(); var ip = el(Object.keys(f).pop()); if (ip) ip.closest('.f').scrollIntoView({ block: 'center', behavior: 'smooth' }); });
  form.addEventListener('input', run); form.addEventListener('change', run); form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
  run();
})();
(function () {
  var s = document.getElementById('q'); if (!s) return;
  var box = null;
  if (s.closest && s.closest('.hero')) {
    var wrap = document.createElement('div'); wrap.className = 'qwrap';
    s.parentNode.insertBefore(wrap, s); wrap.appendChild(s); s.style.marginTop = '';
    box = document.createElement('div'); box.className = 'qres'; box.id = 'qres'; box.setAttribute('role', 'listbox'); box.hidden = true; wrap.appendChild(box);
    s.setAttribute('autocomplete', 'off'); s.setAttribute('aria-controls', 'qres');
  }
  var sel = -1;
  function items() { return box ? [].slice.call(box.querySelectorAll('a')) : []; }
  function mark() { items().forEach(function (a, i) { a.classList.toggle('on', i === sel); }); }
  function run() {
    var q = s.value.trim().toLowerCase();
    [].forEach.call(document.querySelectorAll('.tool'), function (a) { a.style.display = a.textContent.toLowerCase().indexOf(q) >= 0 ? '' : 'none'; });
    [].forEach.call(document.querySelectorAll('section.cat'), function (sec) { sec.style.display = [].some.call(sec.querySelectorAll('.tool'), function (a) { return a.style.display !== 'none'; }) ? '' : 'none'; });
    if (!box) return;
    box.innerHTML = ''; sel = -1;
    if (!q) { box.hidden = true; return; }
    var seen = {}, n = 0;
    [].forEach.call(document.querySelectorAll('main .tool, main .morelinks a'), function (a) {
      var h = a.getAttribute('href'); if (!h || seen[h] || n >= 8) return;
      if (a.textContent.toLowerCase().indexOf(q) < 0) return; seen[h] = 1; n++;
      var b = a.querySelector('b'), sm = a.querySelector('small'), r = document.createElement('a');
      r.href = h; r.setAttribute('role', 'option');
      var t = document.createElement('b'); t.textContent = (b || a).textContent.trim(); r.appendChild(t);
      if (sm) { var d = document.createElement('small'); d.textContent = sm.textContent.trim(); r.appendChild(d); }
      box.appendChild(r);
    });
    if (!n) { var e = document.createElement('div'); e.className = 'qnone'; e.textContent = '—'; box.appendChild(e); }
    box.hidden = false; if (n) { sel = 0; mark(); }
  }
  s.addEventListener('input', run);
  s.addEventListener('focus', function () { if (box && s.value.trim()) box.hidden = false; });
  s.addEventListener('keydown', function (e) {
    var it = items();
    if (e.key === 'Enter') {
      if (it.length) { e.preventDefault(); location.href = it[Math.max(sel, 0)].href; }
      else if (!box) { var f = [].filter.call(document.querySelectorAll('.tool'), function (a) { return a.style.display !== 'none'; })[0]; if (f) { e.preventDefault(); location.href = f.href; } }
    } else if (box && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && it.length) {
      e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : it.length - 1)) % it.length; mark(); it[sel].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Escape' && box) { box.hidden = true; }
  });
  if (box) document.addEventListener('click', function (e) { if (!e.target.closest('.qwrap')) box.hidden = true; });
})();
