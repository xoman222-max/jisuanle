/* Opt-in only. Never send form fields, file details or raw page/query URLs. */
(function(){
  'use strict';
  const id='G-DX481XTKWC',key='jisuanle-analytics-v1';
  const canonical=document.querySelector('link[rel="canonical"]')?.href;
  if(location.origin!=='https://jisuanle.com'||!canonical||!canonical.startsWith(location.origin+'/'))return;
  const footer=document.querySelector('footer');
  if(!footer)return;
  let allowed=false,started=false,done=false;
  const panel=document.createElement('div');
  panel.className='stats-choice';
  const saved=()=>{try{return localStorage.getItem(key);}catch{return null;}};
  function choice(label,action){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;panel.append(b);
  }
  function select(value){
    try{localStorage.setItem(key,value);}catch{}
    if(value==='yes')enable();
    else if(allowed){
      allowed=false;window['ga-disable-'+id]=true;
      document.cookie.split(';').map(c=>c.split('=')[0].trim()).filter(k=>k==='_ga'||k==='_ga_DX481XTKWC').forEach(k=>{
        for(const suffix of ['','; Domain=jisuanle.com'])document.cookie=k+'=; Max-Age=0; Path=/'+suffix;
      });
      location.reload();return;
    }
    compact();
  }
  function ask(){
    panel.replaceChildren('允許 Google Analytics 使用 Cookie 統計造訪來源與工具使用嗎？ ');
    const a=document.createElement('a');a.href='/privacy/';a.textContent='隱私說明';panel.append(a);
    choice('允許',()=>select('yes'));choice('拒絕',()=>select('no'));
  }
  function compact(){
    footer.append(panel);
    panel.replaceChildren();choice('流量分析設定（'+(allowed?'已允許':'已關閉')+'）',ask);
  }
  function tag(){window.dataLayer.push(arguments);}
  function send(name){
    if(allowed)tag('event',name,{send_to:id,tool_path:new URL(canonical).pathname});
  }
  function enable(){
    if(allowed)return;
    allowed=true;window.dataLayer=window.dataLayer||[];
    let ref='';
    try{ref=new URL(document.referrer).origin;}catch{}
    const options={page_location:canonical,page_referrer:ref,page_title:document.title,
      send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false};
    const query=new URLSearchParams(location.search);
    const source=query.get('utm_source');
    if(['ig','instagram','fb','facebook','line','threads','newsletter'].includes(source)){
      options.campaign_source=source;options.campaign_medium=source==='newsletter'?'email':'social';
    }
    tag('js',new Date());tag('config',id,options);send('page_view');
    const script=document.createElement('script');script.async=true;script.referrerPolicy='origin';
    script.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.append(script);
  }
  footer.append(panel);
  if(saved()==='yes')enable();
  if(saved())compact();
  else{
    ask();
    // Keep the first choice near the task without covering inputs or results.
    const first=document.querySelector('main .hero, main [data-imgtool], main form[data-tool], main form[data-tool2]');
    if(first)first.after(panel);
  }
  const start=e=>{
    if(!window.PhotoTasks&&!document.getElementById('payCheck'))return;
    if(!allowed||started||!e.isTrusted||!e.target.closest('[data-imgtool],form[data-tool],form[data-tool2],#bankPay,#offer,#examplePay'))return;
    if(e.type==='click'&&!e.target.closest('#go,#examplePay,#tryPhoto'))return;
    started=true;send('tool_start');
  };
  for(const name of ['input','change','click'])document.addEventListener(name,start,true);
  document.addEventListener('task-success',()=>{if(started&&!done){done=true;send('tool_complete');}});
  document.addEventListener('task-oversize',()=>{if(started)send('target_missed');});
  document.addEventListener('click',e=>{
    if(!e.isTrusted)return;
    if(e.target.closest('#out a[download]'))send('download_click');
    if(e.target.closest('a[rel~="sponsored"]'))send('affiliate_click');
  });
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null)location.reload();});
})();
