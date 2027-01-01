/* 通用金融計算（純函式） */
(function (root) {
  function r2(x) { return Math.round(x * 100) / 100; }
  // 房貸：principal 本金, annualRate %, years, graceYears 寬限期(只繳息), method 'equal'本息均攤 | 'principal'本金均攤
  function mortgage(o) {
    var P = o.principal, rate = o.annualRate, years = o.years, grace = o.graceYears == null ? 0 : o.graceYears;
    if (![P, rate, years, grace].every(Number.isFinite) || P <= 0 || rate < 0 || years <= 0 || grace < 0) return null;
    var i = rate / 100 / 12, n = Math.round(years * 12), g = Math.round(grace * 12);
    if (n < 1 || n > 480 || g >= n) return null;
    var rows = [], bal = P, totalInt = 0, m = n - g, pay;
    // Stable annuity denominator even when the interest rate is very near zero.
    var monthly = i === 0 ? P / m : P * (i / -Math.expm1(-m * Math.log1p(i)));
    if (!Number.isFinite(monthly)) return null;
    for (var k = 1; k <= n; k++) {
      var interest = bal * i, princ;
      if (k <= g) { princ = 0; pay = interest; }
      else if (o.method === 'principal') { princ = P / m; pay = princ + interest; }
      else { pay = monthly; princ = pay - interest; }
      // The last payment settles the remaining principal, including numerical residue.
      if (k === n) { princ = bal; pay = princ + interest; }
      bal -= princ; if (Math.abs(bal) < 1e-6) bal = 0;
      totalInt += interest;
      if (![pay, princ, interest, bal, totalInt, P + totalInt].every(Number.isFinite)) return null;
      rows.push({ month: k, payment: pay, principal: princ, interest: interest, balance: bal });
    }
    var after = rows[g] ? rows[g].payment : 0;
    return { rows: rows, totalInterest: totalInt, totalPayment: P + totalInt, gracePayment: g ? rows[0].payment : 0, firstPayment: after, lastPayment: rows[n - 1].payment };
  }
  // 由每期付款反推年利率(APR)：實拿金額 = principal - fee，n 期，每期 payment
  function aprFromInstallments(principal, payment, n, fee) {
    if (fee == null) fee = 0;
    if (![principal, payment, n, fee].every(Number.isFinite) || principal <= 0 || payment <= 0 ||
        !Number.isInteger(n) || n < 1 || n > 600 || fee < 0 || fee >= principal) return null;
    var net = principal - fee, paid = payment * n;
    if (!Number.isFinite(paid) || paid < net) return null;
    // The upfront fee is added once by the caller.
    var interestOnly = paid - principal;
    if (paid === net) return { monthly: 0, apr: 0, effective: 0, totalInterest: interestOnly };
    // Stable annuity present value, including rates close to zero.
    var pv = function (r) { return r === 0 ? paid : payment * (-Math.expm1(-n * Math.log1p(r)) / r); };
    // The supported monthly rate is at most 100%; never return a clipped rate.
    if (pv(1) > net) return null;
    var lo = 0, hi = 1;
    for (var k = 0; k < 120; k++) { var mid = (lo + hi) / 2; if (pv(mid) > net) lo = mid; else hi = mid; }
    var r = (lo + hi) / 2;
    return { monthly: r, apr: r * 12 * 100, effective: (Math.pow(1 + r, 12) - 1) * 100, totalInterest: interestOnly };
  }
  // 存款/複利：principal, annualRate %, years, freq 每年複利次數(0=單利), monthly 每月定期投入
  function deposit(o) {
    var P = o.principal == null ? 0 : o.principal, rate = o.annualRate, t = o.years, f = o.freq, M = o.monthly == null ? 0 : o.monthly;
    if (![P, rate, t, f, M].every(Number.isFinite) || P < 0 || M < 0 || !(t > 0) || t > 80 || rate < 0 || [0, 1, 12].indexOf(f) < 0) return null;
    var r = rate / 100, n = Math.round(t * 12), fv, contrib = P + M * n;
    if (!f) { // 單利
      fv = P * (1 + r * t) + M * (n + r * n * (n - 1) / 24);
    } else {
      var logAnnual = f * Math.log1p(r / f), logMonthly = logAnnual / 12;
      fv = P * Math.exp(logAnnual * t);
      // Stable annuity factor for rates close to zero; deposits occur at month end.
      fv += logMonthly === 0 ? M * n : M * (Math.expm1(n * logMonthly) / Math.expm1(logMonthly));
    }
    if (![fv, contrib, fv - contrib].every(Number.isFinite)) return null;
    return { total: fv, contributed: contrib, interest: fv - contrib };
  }
  // 提前還款（等額本息）：balance 剩餘本金, annualRate %, months 剩餘月數, prepay, mode 'shorten'|'reduce'
  function prepay(o) {
    var rate = o.annualRate, B = o.balance, n = o.months, X = o.prepay;
    if (![B, rate, n, X].every(Number.isFinite) || B <= 0 || rate <= 0 || X <= 0 || X > B ||
        !Number.isInteger(n) || n < 1 || n > 480 || (o.mode !== 'shorten' && o.mode !== 'reduce')) return null;
    var i = rate / 100 / 12;
    var pmt = function (b, m) { return b * (i / -Math.expm1(-m * Math.log1p(i))); };
    var oldPay = pmt(B, n), oldInt = oldPay * n - B, nb = B - X;
    if (![oldPay, oldInt, nb].every(Number.isFinite)) return null;
    if (nb === 0) return { oldPayment: oldPay, newPayment: 0, newMonths: 0, interestSaved: oldInt, oldInterest: oldInt, newInterest: 0 };
    var newPay, newMonths, newInt;
    if (o.mode === 'reduce') { newMonths = n; newPay = pmt(nb, n); newInt = newPay * n - nb; }
    else {
      // Walk monthly dues, bounded by the original term; the final installment may be smaller.
      var bal = nb, intSum = 0;
      newPay = Math.min(oldPay, nb + nb * i);
      for (newMonths = 1; newMonths <= n; newMonths++) {
        var it = bal * i, due = bal + it;
        intSum += it;
        if (![it, due, intSum].every(Number.isFinite)) return null;
        if (newMonths === n || due - oldPay <= Math.max(1e-9, Math.abs(due) * 1e-12)) break;
        bal = due - oldPay;
      }
      newInt = intSum;
    }
    if (![newPay, newInt, oldInt - newInt].every(Number.isFinite)) return null;
    return { oldPayment: oldPay, newPayment: newPay, newMonths: newMonths, oldInterest: oldInt, newInterest: newInt, interestSaved: oldInt - newInt };
  }
  var api = { mortgage: mortgage, aprFromInstallments: aprFromInstallments, deposit: deposit, prepay: prepay, r2: r2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.Calc = root.Calc || {}; for (var k in api) root.Calc[k] = api[k]; }
})(this);
