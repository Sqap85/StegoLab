import {capacity,packet,hide,reveal,measure} from './codec.js?v=4';
import {asPNG,readPNG} from './png.js';
import {jpegCapacity} from './jpeg.js';
const $=id=>document.getElementById(id);
const fmt=(x,n=0)=>x.toLocaleString('tr-TR',{maximumFractionDigits:n,minimumFractionDigits:n});
const byteCount=v=>fmt(v)+' bayt';
const mime={txt:'text/plain',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',bmp:'image/bmp',wav:'audio/wav',mp3:'audio/mpeg'};
const examples=[null,['Alice’s Adventures in Wonderland','txt','secret_text.txt'],['Mozart · Türk Marşı','wav','secret_audio.wav'],['Van Gogh · Yıldızlı Gece','png','secret_image.png']];
const urls={};
function link(key,blob) {
  if(urls[key]) URL.revokeObjectURL(urls[key]);
  return urls[key]=URL.createObjectURL(blob);
}
let kind=2, ext='wav', data, carrier, saved, loading=0, busy=false, width=1920, height=2861;
const depth=()=>Number($('bits').value);
const isJPEG=()=>$('format').value==='jpeg';
function jpegJob(request){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./jpeg-worker.js',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{
      worker.terminate();
      if(data.error)reject(Error(data.error));
      else resolve(data);
    };
    worker.onerror=()=>{
      worker.terminate();
      reject(Error('JPEG işlenemedi. Sayfayı yenileyip tekrar deneyin.'));
    };
    worker.postMessage(request);
  });
}
function notice(t='') {
  $('notice').hidden=!t; $('notice').textContent=t;
}
function clear(){
  notice(); $('result').hidden=$('output').hidden=true;
}
function refresh(){
  const jpeg=isJPEG(), limit=jpeg?jpegCapacity(width,height):capacity(width*height,depth()), n=data?.length||0;
  const use=limit?n/limit*100:0;
  $('bitSettings').hidden=jpeg;
  $('jpegHint').hidden=!jpeg;
  const overflow=jpeg && n>limit;
  const bits=overflow && [1,2,3,4].find(b=>capacity(width*height,b)>=n);
  $('jpegInfo').hidden=overflow;
  $('tooLarge').hidden=!overflow || !!bits;
  $('usePng').hidden=!bits;
  if(bits){
    $('usePng').value=bits;
    $('usePng').textContent='PNG’ye geç ('+bits+' bit)';
  }
  $('size').textContent=byteCount(n);
  $('space').textContent=limit<n?'Kapasite aşıldı · Net alan '+byteCount(limit):'Net alan · '+byteCount(limit);
  $('use').textContent=limit?'%'+fmt(use,2):'—';
  $('use').style.color=n>limit?'#9a1932':'';
  $('embed').disabled=busy||!n||n>limit;
  $('use').title=byteCount(limit);
  document.querySelector('progress').value=Math.min(use,100);
}
function mode(write){
  if(busy)return;
  clear();
  $('encode').hidden=!write; $('decode').hidden=write;
  $('write').setAttribute('aria-pressed',write); $('read').setAttribute('aria-pressed',!write);
}
async function job(status,work){
  if(busy)return;
  busy=true;notice(status);
  const controls=[...document.querySelectorAll('button,input,select,textarea')];
  controls.forEach(c=>c.disabled=true);
  try{
    await new Promise(r=>setTimeout(r,30));
    await work();notice();
  }catch(err){notice(err.message);$('notice').scrollIntoView({block:'nearest'})}
  finally {busy=false;controls.forEach(c=>c.disabled=false);refresh()}
}
async function sample(name) {
  const res=await fetch('samples/'+name);
  if(!res.ok)throw Error('Örnek yüklenemedi. Bağlantıyı kontrol edin veya kendi dosyanızı seçin.');
  return res.blob();
}
function sizeCheck(file){
  if(file.size>40*1024**2)throw Error('Dosya boyutu 40 MB sınırını aşıyor.');
  if(!file.size)throw Error('Dosya boş.');
}
async function imageFormat(file){
  const [a,b,c]=new Uint8Array(await file.slice(0,3).arrayBuffer());
  if(a===255 && b===216 && c===255)return 'jpeg';
  if(a===137 && b===80 && c===78)return 'png';
}
async function pixels(blob) {
  sizeCheck(blob);
  const png=blob.type==='image/jpeg'?null:await readPNG(blob);
  if(png)return png;
  const img=new Image();
  const url=URL.createObjectURL(blob);
  img.src=url;
  try{
    await img.decode();
    const w=img.naturalWidth,h=img.naturalHeight;
    if(w*h>16000000 || Math.max(w,h)>16384)throw Error('Lütfen 16 megapikselden küçük bir görüntü seçin.');
    const cvs=document.createElement('canvas');cvs.width=w;cvs.height=h;
    const ctx=cvs.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(img,0,0);
    const image=ctx.getImageData(0,0,w,h);
    for(let i=3;i<image.data.length;i+=4)image.data[i]=255;
    cvs.width=cvs.height=0;
    return image;
  }catch(err){throw Error(err instanceof DOMException?'Görüntü okunamadı. Geçerli bir PNG, JPEG, WebP veya BMP seçin.':err.message)}
  finally {URL.revokeObjectURL(url)}
}
function pick(id,callback){
  $(id).onchange=()=>{
    const f=$(id).files[0]; $(id).value='';
    if(f)callback(f);
  };
}
async function source(k,file){
  const token=++loading;
  kind=k;data=null;clear();refresh();$('player').pause();
  document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.kind===k));
  $('message').hidden=k!==1;$('player').hidden=k!==2;$('picture').hidden=k!==3;
  $('payloadFile').accept=['','.txt','.wav,.mp3','.png,.jpg,.jpeg,.webp,.bmp'][k];
  $('embed').textContent=['','Metni gizle','Sesi gizle','Görüntüyü gizle'][k];
  const [name,suffix,path]=examples[k];
  $('sourceName').textContent=file?.name||name;
  $('message').value='';$('player').removeAttribute('src');$('picture').removeAttribute('src');
  $('demo').textContent=file?'Örneğe dön':'Örneği yenile';
  try{
    const blob=file||await sample(path);
    sizeCheck(blob);
    const body=new Uint8Array(await blob.arrayBuffer());
    if(token!==loading)return;
    ext=file?file.name.split('.').pop().toLowerCase():suffix;
    if(!$('payloadFile').accept.split(',').includes('.'+ext))throw Error('Desteklenmeyen dosya türü.');
    if(k===1) $('message').value=new TextDecoder('utf-8',{fatal:true}).decode(body);
    if(k===2){
      const head=String.fromCharCode(...body.subarray(0,12));
      if(ext==='wav'?(!head.startsWith('RIFF')||!head.endsWith('WAVE')):(!head.startsWith('ID3')&&!(body[0]===255&&(body[1]&224)===224)))throw Error('Geçersiz ses dosyası.');
      $('player').src=link('sound',blob);
    }
    if(k===3) {
      const img=new Image();img.src=link('secret',blob);await img.decode();
      if(token!==loading)return;
      $('picture').src=img.src;
    }
    data=body;
  }catch(err){if(token===loading)notice(err instanceof TypeError?'Örneği yükleyemedik. Geçerli bir dosya seçin veya tekrar deneyin.':err.message)}
  refresh();
}
$('message').oninput=()=>{
  loading++;clear();data=new TextEncoder().encode($('message').value);ext='txt';
  $('sourceName').textContent='Kendi metniniz';$('demo').textContent='Örneğe dön';refresh();
};
$('message').onfocus=()=>{if($('sourceName').textContent===examples[1][0])$('message').select()};
$('format').onchange=$('bits').onchange=()=>{clear();refresh()};
$('usePng').onclick=()=>{
  $('format').value='png';$('bits').value=$('usePng').value;
  clear();refresh();$('format').focus();
};
$('demo').onclick=()=>source(kind);
document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{if(+b.dataset.kind!==kind)source(+b.dataset.kind)});
document.querySelector('.brand').onclick=$('write').onclick=()=>mode(true);
$('read').onclick=()=>mode(false);
$('restore').onclick=()=>{
  clear();carrier=null;width=1920;height=2861;
  $('format').value='png';
  $('portrait').src='samples/portrait.png';$('coverTitle').textContent='Mona Lisa';
  $('dimensions').textContent='1.920 × 2.861 piksel';$('restore').hidden=true;refresh();
};
pick('coverFile',f=>job('Görüntü okunuyor…',async()=>{
  const format=await imageFormat(f);
  const newImage=await pixels(f);clear();carrier=newImage;
  $('format').value=format||'png';
  width=carrier.width;height=carrier.height;
  $('portrait').src=link('portrait',f);$('coverTitle').textContent=f.name;
  $('dimensions').textContent=fmt(width)+' × '+fmt(height)+' piksel';$('restore').hidden=false;
}));
pick('payloadFile',f=>source(kind,f));
function pixel(){
  if(!saved)return;
  const {a,b,w,h}=saved;
  const x=Math.min(w-1,Math.max(0,Math.floor(+$('x').value)));
  const y=Math.min(h-1,Math.max(0,Math.floor(+$('y').value)));
  const i=(x+y*w)*4;
  $('pixel').textContent=['R','G','B'].map((l,j)=>{
    const u=a[i+j],v=b[i+j];
    const bin=n=>n.toString(2).padStart(8,'0');
    return l+'  '+bin(u)+' → '+bin(v)+'  '+u+' → '+v;
  }).join('\n');
}
$('x').oninput=$('y').oninput=pixel;
$('next').onclick=()=>{
  const {a,b,w}=saved;
  let start=(+$('x').value+ +$('y').value*w)*4;
  if(!Number.isInteger(start)||start<0||start>=a.length)start=0;
  for(let t=4;t<=a.length;t+=4){
    const i=(start+t)%a.length;
    if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]){
      $('x').value=i/4%w;$('y').value=Math.floor(i/4/w);pixel();return;
    }
  }
};
$('embed').onclick=()=>job('Pikseller işleniyor ve dosya doğrulanıyor…',async()=>{
  $('result').hidden=$('output').hidden=true;
  $('player').pause();
  if(!carrier)carrier=await pixels(await sample('cover.png'));
  const jpeg=isJPEG(), a=carrier.data, bits=jpeg?1:depth(), count=width*height;
  const bytes=await packet(data,kind,ext,bits);
  let b,image,check;
  if(jpeg){
    ({image,result:check}=await jpegJob({rgba:a,width,height,packet:bytes}));
    b=(await pixels(image)).data;
  }else{
    b=hide(a,bytes,bits);
    image=await asPNG(b,width,height);
    check=await reveal((await readPNG(image)).data);
  }
  if(check.data.length!==data.length || !data.every((v,i)=>check.data[i]===v))
    throw Error('Oluşturulan dosya doğrulanamadı. Lütfen tekrar deneyin.');
  const stats=measure(a,b,true);
  $('diff').src=link('diff',await asPNG(stats.diff,width,height));
  $('factor').textContent='Fark × '+fmt(stats.factor,stats.factor%1?1:0);
  $('before').src=$('portrait').src;
  $('saveImage').download=jpeg?'StegoLab.jpg':'StegoLab.png';
  $('saveImage').textContent=jpeg?'JPEG’i indir':'PNG’yi indir';
  $('after').src=$('saveImage').href=link('image',image);
  $('stats').textContent=fmt(stats.changed)+' piksel değişti (%'+fmt(stats.changed/count*100,2)+'). En büyük kanal farkı '+stats.peak+'. MSE '+fmt(stats.mse,5)+' · PSNR '+fmt(stats.psnr,2)+' dB.';
  if(jpeg)$('stats').textContent+=' Bu ölçümler JPEG sıkıştırmasının etkisini de içerir.';
  saved={a,b,w:width,h:height,image};
  $('x').max=width-1;$('y').max=height-1;$('x').value=$('y').value=0;pixel();
  $('comp').replaceChildren();
  $('comparison').hidden=jpeg;
  if(!jpeg)for(let k=1;k<=4;k++){
    const cap=capacity(count,k);
    const rec=cap<data.length?null:k===bits?stats:measure(a,hide(a,await packet(data,kind,ext,k),k));
    const tr=$('comp').insertRow();
    for(const item of [k,fmt(cap),rec?'%'+fmt(rec.changed/count*100,2):'Sığmıyor',rec?fmt(rec.psnr,2):'–'])tr.insertCell().textContent=item;
  }
  $('result').hidden=$('last').hidden=false;
  $('result').scrollIntoView({block:'start'});
});
async function extract(file){
  $('output').hidden=true;
  await job('Görüntüdeki veri okunuyor…',async()=>{
    sizeCheck(file);
    const format=await imageFormat(file);
    const jpeg=format==='jpeg';
    let result;
    if(jpeg)result=(await jpegJob({file})).result;
    else if(format==='png')
      result=await reveal((await pixels(file)).data);
    else throw Error('StegoLab ile oluşturduğunuz PNG veya JPEG dosyasını seçin.');
    const {kind:k,ext:suffix,data:body,bits}=result;
    const url=link('file',new Blob([body],{type:mime[suffix]}));
    $('check').textContent='SHA-256 doğrulandı · '+(jpeg?'JPEG · DCT':bits+' LSB')+' · '+suffix.toUpperCase()+' · '+byteCount(body.length);
    const tag=document.createElement(['','textarea','audio','img'][k]);
    if(k===1){tag.readOnly=true;tag.value=new TextDecoder().decode(body);tag.setAttribute('aria-label','Çıkarılan metin')}
    else{tag.src=url;if(k===2)tag.controls=true;else tag.alt='Çıkarılan görüntü'}
    $('preview').replaceChildren(tag);
    $('download').href=url;$('download').download='StegoLab.'+suffix;
    $('output').hidden=false;$('output').scrollIntoView({block:'start'});
  });
}
pick('stegoFile',extract);$('last').onclick=$('unpack').onclick=()=>extract(saved.image);
document.querySelector('a[href="#about"]').onclick=()=>document.querySelector('#about details').open=true;
source(2);
