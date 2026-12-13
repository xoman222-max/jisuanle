/* Opt-in only. Never send form fields, file details or raw page/query URLs. */
(function(){
  'use strict';
  const id='G-DX481XTKWC',key='jisuanle-analytics-v1';
  const canonical=document.querySelector('link[rel="canonical"]')?.href;
  if(location.origin!=='https://jisuanle.com'||!canonical||!canonical.startsWith(location.origin+'/'))return;
  const footer=document.querySelector('footer');
  if(!footer)return;
  const lang=document.documentElement.lang;
  const [prompt,href,policy,yes,no,settings,on,off]=lang.startsWith('en')?
    ['Allow Google Analytics cookies to measure traffic and tool use? ','/en/privacy/','Privacy','Allow','Decline','Analytics settings','On','Off']:
    lang.includes('Hans')?['允许 Google Analytics 使用 Cookie 统计访问来源与工具使用吗？ ','/cn/privacy/','隐私说明','允许','拒绝','流量分析设置','已允许','已关闭']:
    ['允許 Google Analytics 使用 Cookie 統計造訪來源與工具使用嗎？ ','/privacy/','隱私說明','允許','拒絕','流量分析設定','已允許','已關閉'];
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
    panel.replaceChildren(prompt);
    const a=document.createElement('a');a.href=href;a.textContent=policy;panel.append(a);
    choice(yes,()=>select('yes'));choice(no,()=>select('no'));
  }
  function compact(){
    footer.append(panel);
    panel.replaceChildren();choice(settings+' ('+(allowed?on:off)+')',ask);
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
    const token=name=>(query.get('utm_'+name)||'').toLowerCase();
    const raw=token('source'),source=raw==='ig'?'instagram':raw==='fb'?'facebook':raw;
    if(['ig','instagram','fb','facebook','line','threads','newsletter'].includes(source)){
      options.campaign_source=source;
      const medium=token('medium'),campaign=token('campaign');
      options.campaign_medium=['social','paid_social','email','referral'].includes(medium)?medium:(source==='newsletter'?'email':'social');
      if(['photo','bonus','salary','holiday','tools'].includes(campaign))options.campaign_name=campaign;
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
  const searched=()=>document.querySelector('input[type=search]#q')?.value.trim();
  const complete=()=>{
    if(allowed&&started&&!done){done=true;send('tool_complete');}
  };
  let example=false;
  const start=e=>{
    if(!allowed||!e.isTrusted)return;
    if(e.target.closest('#tryPhoto,#examplePay')){
      if(e.type==='click'){example=true;send('example_try');}
      return;
    }
    if(!e.target.closest('[data-imgtool],form[data-tool],form[data-tool2],#bankPay,#offer'))return;
    if(e.type==='click'&&!e.target.closest('#go'))return;
    if(e.target.matches('input[type=file]')&&!e.target.files.length)return;
    example=false;
    if(!started){started=true;send('tool_start');}
  };
  for(const name of ['input','change','click'])document.addEventListener(name,start,true);
  document.addEventListener('task-success',()=>{if(!example)complete();});
  document.addEventListener('task-oversize',()=>{if(started&&!example)send('target_missed');});
  // Only a new rendered result following a user interaction counts.
  const result=document.getElementById('result');
  if(result&&!document.getElementById('payCheck')){
    new MutationObserver(()=>{
      if(result.querySelector('.big,.kv')&&!result.querySelector('.err'))complete();
    }).observe(result,{childList:true,subtree:true});
  }
  const output=document.getElementById('out');
  if(output&&!window.PhotoTasks&&document.querySelector('[data-imgtool]')){
    new MutationObserver(()=>{
      if(output.querySelector('a[download]'))complete();
    }).observe(output,{childList:true,subtree:true});
  }
  document.addEventListener('click',e=>{
    if(!e.isTrusted)return;
    if(e.target.closest('#out a[download]')&&!example)send('download_click');
    if(e.target.closest('a[rel~="sponsored"]'))send('affiliate_click');
    if(e.target.closest('a.tool')&&searched())send('search_tool_select');
  });
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null)location.reload();});
})();
