/* All values stay in this page, using the existing calculator engines. */
(function(){
  'use strict';
  const el=id=>document.getElementById(id),num=id=>Number(el(id).value);
  const fmt=n=>n.toLocaleString('zh-TW'),money=n=>fmt(n)+' 元';
  const block=el('payCheck');
  const diff=n=>n===0?'相同':(n>0?'多 ':'少 ')+money(Math.abs(n));
  function render(e){
    const rows=[],salary=num('salary');
    block.replaceChildren();
    if(el('payway')){
      if(el('resident').value!=='yes'){
        block.textContent='此比較僅適用居住者，其他身分請核對上方逐筆試算及給付月份。';return;
      }
      const insured=num('insured'),year=el('bonusYear').value,priorBonus=num('priorBonus');
      if(!el('priorBonus').validity.valid||salary<0)return;
      const total=el('payway').value==='split'?['p1','p2','p3'].reduce((a,k)=>a+Math.max(0,Math.round(num(k))),0):
        Math.round(el('mode').value==='amount'?num('amount'):salary*num('months'));
      if(!(total>1&&insured>0))return;
      const part=Math.floor(total/2);
      const calc=payments=>window.BONUSTW.calc({year,priorBonus,salary,insured,payments,resident:true});
      const a=calc([total]),b=calc([part,total-part]);
      rows.push(['年終總額',money(total)],['一次發 · 預扣／補充保費',money(a.tax)+' ／ '+money(a.nhi)],
        ['一次發實領',money(a.net)],['分兩次 · 預扣／補充保費',money(b.tax)+' ／ '+money(b.nhi)],
        ['分兩次實領',money(b.net)],['分兩次與一次相比',diff(b.net-a.net)]);
    }else{
      const calc=(pay,dep)=>window.Calc.takeHomeTW(pay,dep,num('self'),num('yr'));
      const a=calc(salary,num('dep'));
      if(!a)return;
      rows.push(['勞保／就保／健保投保級距',fmt(a.laborGrade)+' ／ '+fmt(a.employmentGrade)+' ／ '+money(a.healthGrade)],
        ['勞保（普通事故）自付',money(a.laborOrdinary.employee)],['就保自付',money(a.employment.employee)],['健保自付（含眷屬）',money(a.health.employee)],['勞退自提',money(a.pension.self)]);
      if(el('bankPay')){
        rows.push(['試算實領',money(a.net)]);
        if(el('bankPay').value!==''&&num('bankPay')>=0)rows.push(['實際入帳比試算',diff(num('bankPay')-a.net)]);
        const b=calc(num('offer'),num('dep'));
        if(b)rows.push(['另一份工作（相同條件）',money(b.net)+'／月'],['每月比目前',diff(b.net-a.net)],['按 12 個月估計，不含獎金',diff(12*(b.net-a.net))]);
      }else{
        const base=calc(salary,0);
        rows.push(['無眷屬時健保自付',money(base.health.employee)],['眷屬增加的保費',money(a.health.employee-base.health.employee)],['自付及自提合計',money(a.employeeTotal)]);
      }
    }
    const dl=document.createElement('dl');
    for(const [label,value] of rows){
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=label;dd.textContent=value;dl.append(dt,dd);
    }
    block.append(dl);
    if(e && (e.type==='change'||!e.isTrusted))document.dispatchEvent(new Event('task-success'));
  }
  if(el('examplePay'))el('examplePay').onclick=()=>{
    for(const [id,n] of Object.entries({yr:115,salary:45000,dep:0,self:0,bankPay:42945,offer:48000}))el(id).value=n;
    el('salary').dispatchEvent(new Event('input',{bubbles:true}));
  };
  ['input','change'].forEach(t=>document.querySelector('main').addEventListener(t,render));
  render();
})();
