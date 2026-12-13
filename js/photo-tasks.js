'use strict';
window.PhotoTasks = function ({R,TOOL,$,v,show,images,files,blob,canvas,ctx,draw,iw,ih,K,u8}) {
  const limit=()=>{
    if(v('limitKB')!=='custom')return Number(v('limitKB')||0)*1000;
    if(!$('customKB').validity.valid)throw Error('請填入 1 至 50000 的整數 KB。');
    return v('customKB')*1000;
  };
  const bytes=b=>b.size.toLocaleString('zh-TW')+' 位元組';
  const status=(b,n)=>bytes(b)+(!n?'':' · 上限 '+n/1000+' KB · '+(b.size<=n?'已達標':'超過限制，請調整設定'));
  const white=c=>{
    const g=ctx(c);g.globalCompositeOperation='destination-over';g.fillStyle='white';
    g.fillRect(0,0,c.width,c.height);return c;
  };
  async function encode(c,type,q) {
    const b=await blob(c,type,q/100);
    if(!b || b.type!==type)throw Error('無法編碼，請改用 JPG 或先縮小圖片。');
    return b;
  }
  async function fit(c,type,q,n){
    if(type==='image/jpeg')white(c);
    let best=await encode(c,type,q);
    if(!n||best.size<=n||type==='image/png')return best;
    let lo=Math.min(35,q),hi=q;
    best=await encode(c,type,lo);
    if(best.size>n)return best;
    while(hi-lo>1){
      const mid=Math.floor((hi+lo)/2),b=await encode(c,type,mid);
      if(b.size<=n){best=b;lo=mid;}else hi=mid;
    }
    return best;
  }
  window.PhotoTasks.crop=async(item,c)=>{
    item.name=files()[0].name.replace(/\.[^.]*$/,'')+'_crop.jpg';
    const n=limit();
    if(n)item.blob=await fit(c,'image/jpeg',95,n);
    item.note=(item.note?item.note+' · ':'')+status(item.blob,n)+(item.blob.size>n&&n?'，保留尺寸時可另試較低品質':'');
  };
  if(TOOL==='compress'){
    const box=document.querySelector('[data-imgtool]');
    let revision=0,example=null;
    function resetOutput(){
      revision++;window.__err=null;
      if(!v('exact')||!files().length)$('framing').hidden=true;
      $('outCard').hidden=true;window.__out=null;
      $('max').disabled=$('shrink').disabled=v('exact');
      $('fixedFields').hidden=!v('exact');
      $('customField').hidden=v('limitKB')!=='custom';
      if(files().length)$('status').textContent='正在更新預覽…';
      else $('status').textContent='選擇圖片後會在本機處理。';
    }
    for(const event of ['change','input'])box.addEventListener(event,resetOutput);
    resetOutput();
    function settings(){
      const w=v('photoW'),h=v('photoH');
      if(![$('photoW'),$('photoH')].every(e=>e.validity.valid)||w*h>12000000)
        throw Error('寬高請填 1 到 4096 的整數，總像素最多 1,200 萬。');
      return {w,h,x:v('focusX')/100,y:v('focusY')/100,zoom:v('zoom')/100};
    }
    function portrait(im,opt){
      const {w,h,x,y,zoom}=opt;
      const ratio=Math.min(iw(im)/w,ih(im)/h)/zoom,sw=w*ratio,sh=h*ratio;
      const c=canvas(w,h),g=ctx(c);g.imageSmoothingQuality='high';
      g.drawImage(im,(iw(im)-sw)*x,(ih(im)-sh)*y,sw,sh,0,0,w,h);
      return c;
    }
    $('tryPhoto').onclick=async()=>{
      const c=canvas(1600,1000),g=ctx(c),grad=g.createLinearGradient(0,0,1600,1000);
      grad.addColorStop(0,'#123b56');grad.addColorStop(1,'#56dbad');g.fillStyle=grad;g.fillRect(0,0,1600,1000);
      let seed=2406;
      const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
      for(let i=0;i<40000;i++){
        g.fillStyle=i%2?'#fff6':'#13345366';g.beginPath();g.arc(random()*1600,random()*1000,1+random()*5,0,7);g.fill();
      }
      g.fillStyle='#113649';g.fillRect(100,355,1400,290);g.fillStyle='white';g.font='bold 100px sans-serif';g.fillText('1600 × 1000    JPG',190,530);
      const dt=new DataTransfer();
      dt.items.add(new File([await encode(c,'image/jpeg',98)],'sample.jpg',{type:'image/jpeg'}));
      $('exact').checked=false;
      $('photoW').value=600;$('photoH').value=800;$('customKB').value=150;
      $('focusX').value=$('focusY').value=50;$('zoom').value=100;
      $('files').files=dt.files;example=$('files').files[0];$('format').value='image/jpeg';$('limitKB').value='100';$('q').value=80;$('max').value=0;$('shrink').checked=true;
      $('files').dispatchEvent(new Event('change',{bubbles:true}));
    };
    R.compress=async()=>{
      const token=revision,fixed=v('exact')?settings():null;
      if(fixed&&files().length*fixed.w*fixed.h>24000000)throw Error('整批輸出超過 2,400 萬像素，請減少張數。');
      const fs=files(),n=limit(),type=v('format'),q=Math.min(100,Math.max(1,v('q')||75));
      const allow=v('shrink'),max=Math.max(0,v('max')||0),arr=await images(),out=[];
      for(const [i,im] of arr.entries()){
        let scale=Math.min(1,(max||Infinity)/Math.max(iw(im),ih(im))),b,c;
        for(let j=0;j<10;j++){
          if(token!==revision)return;
          c=fixed?portrait(im,fixed):draw(im,iw(im)*scale,ih(im)*scale);b=await fit(c,type,q,n);
          if(fixed||!allow||!n||b.size<=n||Math.min(c.width,c.height)<48)break;
          scale*=Math.min(.88,.94*Math.sqrt(n/b.size));
        }
        const name=fs[i].name.replace(/\.[^.]*$/,'')+'.'+(type==='image/jpeg'?'jpg':type.slice(6));
        out.push({name,blob:b,w:c.width,h:c.height,note:(type==='image/jpeg'?'JPG':type.slice(6).toUpperCase())+(fixed?' · 指定像素已符合'+(fixed.w*fixed.zoom>iw(im)||fixed.h*fixed.zoom>ih(im)?'（已放大，請檢查清晰度）':''):'')+' · 原檔 '+bytes(fs[i])+' → '+status(b,n)+(n&&b.size>n?(type==='image/png'?'，照片可以改用 JPG':fixed?'，已保留指定寬高，請降低起始品質':'，可放寬尺寸或降低品質'):'')});
      }
      if(token!==revision)return;
      await show(out);
      if(token!==revision){$('outCard').hidden=true;window.__out=null;}
      if(token===revision&&fixed){
        const first=$('out').querySelector('.outitem img');
        if(first){$('framing').src=first.src;$('framing').hidden=false;}
      }
      if(fs[0]===example)return 'sample';
    };
  }
  if(TOOL==='img2pdf'){
    document.querySelector('[data-imgtool]').addEventListener('change',e=>{
      if(e.target.id!=='files' && $('out').querySelector('a[download]')){
        $('outCard').hidden=true;$('status').textContent='設定已變更，請重新按「開始處理」。';
      }
    });
    R.img2pdf=async()=>{
      const src=await images(),n=limit(),size=v('page'),margin=Math.min(50,Math.max(0,v('margin')||0))*72/25.4;
      let file,side=Math.min(2480,Math.max(...src.map(im=>Math.max(iw(im),ih(im)))));
      for(let i=0;i<9;i++){
        const pages=[];
        for(const im of src){
          const s=Math.min(1,side/Math.max(iw(im),ih(im))),c=white(draw(im,s*iw(im),s*ih(im)));
          const jpeg=await u8(await encode(c,'image/jpeg',Math.max(36,90-12*i)));
          const a=size==='a4'?[595.28,841.89]:[612,792],land=c.width>c.height&&v('auto');
          const w=c.width,h=c.height;
          pages.push({jpeg,w,h,pw:size==='fit'?iw(im)*72/150:a[land?1:0],ph:size==='fit'?ih(im)*72/150:a[land?0:1],m:size==='fit'?0:margin});
        }
        file=new Blob([K.makePdf(pages)],{type:'application/pdf'});
        if(!n||file.size<=n||side<=180)break;
        side=Math.max(180,Math.floor(side*Math.max(.5,Math.min(.9,Math.sqrt(n/file.size)))));
      }
      await show([{name:'images.pdf',blob:file,note:src.length+' 頁 · '+status(file,n)+'，請放大核對小字'}]);
    };
  }
  const run=R[TOOL];
  R[TOOL]=async()=>{
    const card=$('outCard');
    try{
      const mode=await run();
      if(!window.__out?.length)return;
      document.querySelectorAll('#out .outitem').forEach((el,i)=>{
        const link=el.querySelector('a[download]');
        if(!link||!el.querySelector('img')||(TOOL==='crop'&&i>0))return;
        for(const key of (TOOL==='crop'?['compress','resize']:TOOL==='compress'?['crop','resize']:['compress','crop'])){
          const b=document.createElement('button');b.type='button';b.className='task-action';
          b.textContent={compress:'接著壓縮',crop:'裁切證件照',resize:'調整尺寸'}[key];
          b.onclick=async()=>{
            b.disabled=true;
            try{
              const data=await(await fetch(link.href)).blob();
              await window.Handoff.put(new File([data],link.download,{type:data.type}));location.assign('../'+key+'/');
            }catch(e){b.disabled=false;$('status').textContent='傳遞失敗，請下載後手動選檔。';}
          };
          el.append(b);
        }
      });
      if(mode==='sample')return;
      const met=!limit()||window.__out.every((o,i)=>TOOL==='crop'&&i>0||o.size<=limit());
      document.dispatchEvent(new Event(met?'task-success':'task-oversize'));
    }catch(e){card.hidden=true;if($('framing'))$('framing').hidden=true;throw e;}
  };
};
