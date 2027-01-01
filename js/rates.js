/* 台灣費率與常數 —— 每年更新請只改這個檔案
 * 資料更新日期 (as of): 2026-12-31
 */
(function (root) {
  var R = {
    updated: '2026-12-31',
    // 基本工資 115年(2026)：月 29,500、時 196
    // 來源: https://www.mol.gov.tw/ (115.1.1 生效)；https://www.jfcpa.com.tw/storage/app/public/filesdata/December2025/si3cK1jN0vhHNNHLBRly.pdf  as of 2026-10-10
    minWageMonthly: 29500,
    minWageHourly: 196,
    // 勞保：普通事故 11.5% + 就業保險 1% = 12.5%；勞工20% 雇主70% 政府10%
    // 來源: https://www.bli.gov.tw/0005475.htm (勞工保險投保薪資分級表 115.1.1 起適用) as of 2026-10-10
    laborRateOrdinary: 0.115,
    laborRateEmployment: 0.01,
    laborShare: { employee: 0.2, employer: 0.7, gov: 0.1 },
    laborGrades: [29500, 30300, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800],
    // 職業災害保險：行業別費率不同，此處以平均 0.21% 估算（含通勤 0.07%？依勞保局公告），全數雇主負擔，投保上限 72,800
    // 來源: https://www.bli.gov.tw/ (職災保險) as of 2026-10-10 —— 平均費率為估算值
    occRate: 0.0021,
    occMaxWage: 72800,
    // 健保：費率 5.17%，本人30% 雇主60% 政府10%，平均眷口數 0.56，眷屬最多計 3 口
    // 來源: https://www.nhi.gov.tw/ch/cp-19418-9eefb-2576-1.html (115.1.1 生效) as of 2026-10-10
    healthRate: 0.0517,
    healthShare: { employee: 0.3, employer: 0.6, gov: 0.1 },
    healthAvgDependents: 0.56,
    healthMaxDependents: 3,
    healthGrades: [29500, 30300, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800, 48200, 50600, 53000, 55400, 57800, 60800, 63800, 66800, 69800, 72800, 76500, 80200, 83900, 87600, 92100, 96600, 101100, 105600, 110100, 115500, 120900, 126300, 131700, 137100, 142500, 147900, 150000, 156400, 162800, 169200, 175600, 182000, 189500, 197000, 204500, 212000, 219500, 228200, 236900, 245600, 254300, 263000, 273000, 283000, 293000, 303000, 313000],
    // 勞退新制：雇主至少 6%，勞工自願提繳 0~6%，月提繳工資上限 150,000
    // 來源: https://www.bli.gov.tw/ (勞工退休金月提繳分級表) as of 2026-10-10
    pensionEmployerRate: 0.06,
    pensionMaxSelfRate: 0.06,
    pensionMaxWage: 150000,
    // 綜合所得稅（財政部公告）
    // 114年度(115年5月申報): https://gazette.nat.gov.tw/EG_FileManager/eguploadpub/eg030223/ch04/type3/gov30/num16/Eg.htm
    // 115年度(116年5月申報): https://gazette.nat.gov.tw/EG_FileManager/eguploadpub/eg031224/ch04/type3/gov30/num12/Eg.htm  as of 2026-10-10
    // 基本生活費獨立公告：116年度尚無正式金額，不沿用115年度。
    taxBasicLiving: { '114': 213000, '115': 220000 },
    tax: {
      '115': { exemption: 101000, exemption70: 151500, exemptionChild: 151500, standard: 136000, standardMarried: 272000, salaryDeduction: 227000,
        brackets: [[610000, 0.05, 0], [1380000, 0.12, 42700], [2770000, 0.20, 153100], [5190000, 0.30, 430100], [Infinity, 0.40, 949100]] },
      '114': { exemption: 97000, exemption70: 145500, standard: 131000, standardMarried: 262000, salaryDeduction: 218000,
        brackets: [[590000, 0.05, 0], [1330000, 0.12, 41300], [2660000, 0.20, 147700], [4980000, 0.30, 413700], [Infinity, 0.40, 911700]] }
    },
    // 加班費倍率（勞基法第24條、第39條）
    overtime: { first2: 4 / 3, next2: 5 / 3, rest9to12: 8 / 3 },
    // 資遣費新制（勞工退休金條例第12條）：每滿一年 0.5 個月，最高 6 個月
    severancePerYear: 0.5,
    severanceMaxMonths: 6
  };
  // 116 年（2027/1/1 起）：基本工資、勞保費率與分級表、勞退分級表為已公告；健保分級表已於 115/12/31 正式公布
  // 勞保：勞動部 115/11/17 勞動保2字第1150092891號令（分級表 10 級，第 1 級 30,900）；勞保局 115/11/17 公告：普通事故費率 12% + 就保 1% = 13%
  // 116 年就保獨立分級：115/12/30 勞動保1字第1150102990號令，116/1/1施行 https://www.bli.gov.tw/Files/26857；分擔表 https://www.bli.gov.tw/Files/26665
  // 健保費率：衛福部健保會 115/9 決議 116 年維持 5.17%；健保投保金額分級表第 1 級 30,900：健保署正式分級表 https://www.nhi.gov.tw/ch/cp-20818-66daa-2569-1.html；受僱者保費表 https://www.nhi.gov.tw/ch/cp-20789-fd959-2576-1.html
  // 其餘（職災、勞退 6%、負擔比例、健保眷口數）沿用上方 115 年數值
  // 116 年度（117 年 5 月申報）：財政部 115/12/1 公告免予調整，各項金額同 115 年度
  R.tax['116'] = R.tax['115'];
  R.byYear = {
    '115': {},
    '116': {
      minWageMonthly: 30900, minWageHourly: 205,
      laborRateOrdinary: 0.12,
      laborGrades: [30900, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800],
      employmentGrades: [30900, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800, 48200, 50600],
      healthGrades: [30900].concat(R.healthGrades.slice(2)),
      healthGradesDraft: false
    }
  };
  // 依台北時間判斷預設年度：2027-01-01 起用 116，之前用 115
  R.currentYear = function () {
    var d; try { d = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' }); } catch (e) { d = ''; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { var t = new Date(Date.now() + 8 * 3600 * 1000); d = t.toISOString().slice(0, 10); }
    return d >= '2027-01-01' ? '116' : '115';
  };
  R.params = function (year) {
    var o = {}, k, y = R.byYear[year] || R.byYear[R.currentYear()];
    for (k in R) if (k !== 'byYear' && typeof R[k] !== 'function') o[k] = R[k];
    for (k in y) o[k] = y[k];
    return o;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = R; else root.RATES = R;
})(this);
