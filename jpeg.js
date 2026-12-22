// StegoLab JPEG profile: baseline sequential JFIF, 4:4:4, one interleaved scan.
// ITU-T T.81, Annexes A, B and F. The payload lives in quantized coefficients,
// not in metadata. Read the scan directly, since decoding to RGB loses bits.
import {HEADER_SIZE,unpack} from './codec.js?v=4';

const STEP=3;
const ORDER=[
   0, 1, 8,16, 9, 2, 3,10,17,24,32,25,18,11, 4, 5,
  12,19,26,33,40,48,41,34,27,20,13, 6, 7,14,21,28,
  35,42,49,56,57,50,43,36,29,22,15,23,30,37,44,51,
  58,59,52,45,38,31,39,46,53,60,61,54,47,55,62,63
];
// Leave DC and the first seven AC values alone. The other 56 carry 7 bytes
// per component, including replicated edge blocks on non-multiple-of-8 images.
const FIRST=8, PER_COMPONENT=(64-FIRST)/8;
const blocks=(w,h)=>Math.ceil(w/8)*Math.ceil(h/8);
export const jpegCapacity=(w,h)=>Math.max(0,blocks(w,h)*3*PER_COMPONENT-HEADER_SIZE);

function checkSize(w,h){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>16000000||Math.max(w,h)>16384)
    throw Error('JPEG boyutu desteklenmiyor. En fazla 16 megapiksel kullanın.');
}
function invalid(){
  throw Error('StegoLab JPEG verisi okunamadı. Yeniden sıkıştırılmamış özgün dosyayı seçin.');
}

// Canonical Huffman tables. DC categories use four bits. For AC, assign
// short codes to common run/size pairs, then cover every other legal pair.
const acSymbols=[1,2,3,0,0x11,4,5,0xf0];
for(let run=0;run<16;run++){
  for(let size=1;size<=10;size++){
    const symbol=run*16+size;
    if(!acSymbols.includes(symbol))acSymbols.push(symbol);
  }
}
const acCounts=[0,1,2,4,0,0,0,0,0,acSymbols.length-7,0,0,0,0,0,0];
const codeLengths=acCounts.flatMap((n,i)=>n?[i+1]:[]);
const acCodes=new Uint16Array(256), acLengths=new Uint8Array(256);
const firstCode=[], firstIndex=[];
for(let len=1,code=0,index=0;len<=16;len++,code*=2){
  firstCode[len]=code;
  firstIndex[len]=index;
  for(let i=0;i<acCounts[len-1];i++){
    const sym=acSymbols[index++];
    acCodes[sym]=code++;
    acLengths[sym]=len;
  }
}

function header(w,h){
  const out=[255,216];
  function segment(id,values){
    const n=values.length+2;
    out.push(255,id,n>>8,n&255,...values);
  }
  segment(0xe0,[74,70,73,70,0,1,1,0,0,1,0,1,0,0]); // JFIF
  segment(0xdb,[0,...Array(64).fill(STEP)]);
  const dimensions=out.length+5; // SOF0 marker, length and sample precision
  segment(0xc0,[8,h>>8,h&255,w>>8,w&255,3,1,17,0,2,17,0,3,17,0]);
  segment(0xc4,[0,0,0,0,12,...Array(12).fill(0),...Array.from({length:12},(_,i)=>i),
    0x10,...acCounts,...acSymbols]);
  segment(0xda,[3,1,0,2,0,3,0,0,63,0]);
  return {bytes:Uint8Array.from(out),dimensions};
}

// Separable, orthonormal 8x8 DCT. Transpose during each pass.
const basis=Float64Array.from({length:64},(_,i)=>{
  const u=i>>3, x=i&7;
  return (u?0.5:Math.SQRT1_2/2)*Math.cos((2*x+1)*u*Math.PI/16);
});
function transform(src,dst){
  for(let y=0;y<8;y++){
    const row=y*8;
    for(let u=0;u<64;u+=8){
      let sum=0;
      for(let x=0;x<8;x++)sum+=src[row+x]*basis[u+x];
      dst[u+y]=sum;
    }
  }
}

function writer(prefix){
  const limit=40*1024**2;
  let bytes=new Uint8Array(65536), pos=prefix.length, buffer=0, count=0;
  bytes.set(prefix);
  function emit(v){
    if(pos===bytes.length){
      if(pos>=limit)throw Error('JPEG çıktısı 40 MB sınırını aşıyor. Daha küçük bir görsel seçin.');
      const next=new Uint8Array(Math.min(limit,pos*2));
      next.set(bytes);
      bytes=next;
    }
    bytes[pos++]=v;
  }
  function put(value,n){
    buffer=(buffer<<n)|value;
    count+=n;
    while(count>=8){
      count-=8;
      const b=(buffer>>>count)&255;
      emit(b);
      if(b===255)emit(0);
    }
  }
  function ac(symbol){
    put(acCodes[symbol],acLengths[symbol]);
  }
  function coefficient(v,run){
    const n=32-Math.clz32(Math.abs(v));
    if(run<0)put(n,4);
    else ac(run*16+n);
    if(n)put(v<0?v+(1<<n)-1:v,n);
  }
  function finish(){
    if(count)put((1<<(8-count))-1,8-count);
    emit(255);emit(217);
    return new Blob([bytes.subarray(0,pos)],{type:'image/jpeg'});
  }
  return {coefficient,ac,finish};
}

export function asJPEG(rgba,w,h,packet){
  checkSize(w,h);
  if(rgba.length!==w*h*4)throw Error('Görüntü boyutu uyuşmuyor.');
  if(packet.length>blocks(w,h)*3*PER_COMPONENT)throw Error('JPEG kapasitesi aşıldı.');
  const out=writer(header(w,h).bytes);
  const planes=Array.from({length:3},()=>new Float64Array(64));
  const tmp=new Float64Array(64), previous=[0,0,0];
  let offset=0;
  for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){
    for(let i=0;i<64;i++){
      const p=4*(Math.min(y+(i>>3),h-1)*w+Math.min(x+(i&7),w-1));
      const r=rgba[p],g=rgba[p+1],b=rgba[p+2];
      planes[0][i]=0.299*r+0.587*g+0.114*b-128;
      planes[1][i]=-0.168736*r-0.331264*g+0.5*b;
      planes[2][i]=0.5*r-0.418688*g-0.081312*b;
    }
    for(let c=0;c<3;c++){
      const plane=planes[c];
      transform(plane,tmp);
      transform(tmp,plane);
      const dc=Math.round(plane[0]/STEP);
      out.coefficient(dc-previous[c],-1);
      previous[c]=dc;
      let run=0;
      for(let k=1;k<64;k++){
        const value=plane[ORDER[k]]/STEP;
        let q=Math.round(value);
        if(k>=FIRST && offset<packet.length*8){
          const bit=(packet[offset>>3]>>(7-(offset&7)))&1;
          // Choose the closest quantized value with the requested parity.
          if((q&1)!==bit)q+=value<q?-1:1;
          offset++;
        }
        if(!q){run++;continue}
        while(run>=16){out.ac(0xf0);run-=16}
        out.coefficient(q,run);
        run=0;
      }
      if(run)out.ac(0);
    }
  }
  return out.finish();
}

// Accept only our fixed JPEG profile. No arbitrary Huffman tables or
// dimensions are trusted, and zero runs also contribute payload bits.
export async function revealJPEG(blob){
  if(blob.size>40*1024**2)invalid();
  const bytes=new Uint8Array(await blob.arrayBuffer());
  if(bytes[0]!==255 || bytes[1]!==216 || bytes[2]!==255 || bytes[3]!==224)invalid();
  const {dimensions}=header(0,0);
  if(bytes.length<dimensions+4)invalid();
  const view=new DataView(bytes.buffer);
  const h=view.getUint16(dimensions), w=view.getUint16(dimensions+2);
  checkSize(w,h);
  const prefix=header(w,h).bytes;
  if(!prefix.every((v,i)=>bytes[i]===v))invalid();
  let pos=prefix.length,count=0,buffer=0;
  function get(n){
    while(count<n){
      if(pos>=bytes.length)invalid();
      const b=bytes[pos++];
      if(b===255 && bytes[pos++]!==0)invalid();
      buffer=(buffer<<8)|b;
      count+=8;
    }
    count-=n;
    return (buffer>>>count)&((1<<n)-1);
  }
  function ac(){
    let code=0,used=0;
    for(const len of codeLengths){
      code=(code<<(len-used))|get(len-used);
      const index=code-firstCode[len];
      if(index<acCounts[len-1])return acSymbols[firstIndex[len]+index];
      used=len;
    }
    invalid();
  }
  const packet=new Uint8Array(blocks(w,h)*3*PER_COMPONENT);
  for(let base=0;base<packet.length;base+=PER_COMPONENT){
    const dcSize=get(4);
    if(dcSize>11)invalid();
    get(dcSize);
    let k=1;
    while(k<64){
      const symbol=ac();
      if(symbol===0)break;
      if(symbol===0xf0){
        k+=16;
        if(k>64)invalid();
        continue;
      }
      k+=symbol>>4;
      if(k>=64)invalid();
      const n=symbol&15, magnitude=get(n);
      const value=magnitude<(1<<(n-1))?magnitude+1-(1<<n):magnitude;
      if(k>=FIRST)packet[base+((k-FIRST)>>3)]|=(value&1)<<(7-(k&7));
      k++;
    }
  }
  if(pos+2!==bytes.length || bytes[pos]!==255 || bytes[pos+1]!==217 ||
     (buffer&((1<<count)-1))!==((1<<count)-1))invalid();
  return unpack(packet,1);
}
