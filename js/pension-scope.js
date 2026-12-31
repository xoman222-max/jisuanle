/* 勞退試算限定一般全時受僱者；不將部分工時錯套全時最低級距。 */
(function () {
  var form = document.querySelector('form[data-tool="pension"]');
  if (!form || !window.RATES) return;
  var salary = document.getElementById('salary'), note = document.getElementById('pension-min');
  function scope() {
    var year = window.RATES.currentYear(), minimum = window.RATES.params(year).minWageMonthly;
    salary.min = String(minimum);
    note.textContent = year + ' 年每月最低工資為 ' + minimum.toLocaleString('zh-TW') + ' 元。';
  }
  scope();
  ['input', 'change', 'submit'].forEach(function (event) { form.addEventListener(event, scope, true); });
})();
