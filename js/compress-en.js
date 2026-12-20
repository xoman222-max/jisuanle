'use strict';
window.PhotoTasks = function ({R,TOOL,$,v,show,images,files,blob,canvas,ctx,draw,iw,ih,K,u8}) {
  const limit=()=>{
    if(v('limitKB')!=='custom')return Number(v('limitKB')||0)*1000;
    if(!$('customKB').validity.valid || !Number.isInteger(v('customKB')))throw Error('Enter a whole number from 1 to 50000 KB.');
    return v('customKB')*1000;
  };
  const bytes=b=>b.size.toLocaleString('en-US')+' bytes';
  const status=(b,n)=>bytes(b)+(!n?'':' · Limit '+n/1000+' KB · '+(b.size<=n?'Within limit':'Over limit'));
  const white=c=>{
    const g=ctx(c);g.globalCompositeOperation='destination-over';g.fillStyle='white';
    g.fillRect(0,0,c.width,c.height);return c;
  };
  async function encode(c,type,q) {
    const b=await blob(c,type,q/100);
    if(!b || b.type!==type)throw Error('Encoding failed. Try JPG or a smaller image.');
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
      if(files().length)$('status').textContent='Updating preview…';
      else $('status').textContent='Choose a local image to begin.';
    }
    for(const event of ['change','input'])box.addEventListener(event,resetOutput);
    resetOutput();
    function settings(){
      const w=v('photoW'),h=v('photoH');
      if(![$('photoW'),$('photoH')].every(e=>e.validity.valid)||w*h>12000000)
        throw Error('Use whole numbers from 1 to 4096, up to 12 million pixels.');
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
      if(fixed&&files().length*fixed.w*fixed.h>24000000)throw Error('Batch exceeds 24 million pixels. Choose fewer images.');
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
        out.push({name,blob:b,w:c.width,h:c.height,note:(type==='image/jpeg'?'JPG':type.slice(6).toUpperCase())+(fixed?' · Exact dimensions'+(fixed.w*fixed.zoom>iw(im)||fixed.h*fixed.zoom>ih(im)?' (enlarged, check sharpness)':''):'')+' · Original '+bytes(fs[i])+' → '+status(b,n)+(n&&b.size>n?(type==='image/png'?'. Try JPG for photos.':fixed?'. Dimensions preserved. Lower the starting quality.':'. Try smaller dimensions or lower quality.'):'')});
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
};
