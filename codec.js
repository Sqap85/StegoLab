// StegoLab v1. RGB channels in scan order, alpha skipped. Multi-byte fields are big-endian.
const utf8 = new TextEncoder(), text = new TextDecoder();
const types = [[],['txt'],['wav','mp3'],['png','jpg','jpeg','bmp','webp']];
export const capacity = (pixels, bits) => Math.max(0, Math.floor(pixels * 3 * bits / 8) - 52);

async function digest(prefix, data) {
  const bytes = new Uint8Array(20 + data.length);
  bytes.set(prefix); bytes.set(data, 20);
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
}
export async function packet(data, kind, ext, bits) {
  if (!types[kind]?.includes(ext) || !data.length) throw Error('İçerik boş veya türü geçersiz.');
  const result = new Uint8Array(data.length + 52);
  result.set(utf8.encode('SLAB'));
  result.set([1,bits,kind],4);
  result.set(utf8.encode(ext),7);
  new DataView(result.buffer).setUint32(16, data.length);
  result.set(await digest(result.subarray(0,20), data),20);
  result.set(data,52);
  return result;
}
export function hide(rgba, bytes, bits) {
  if (bytes.length * 8 > rgba.length / 4 * 3 * bits) throw Error('Kapasite aşıldı.');
  const out = rgba.slice(), mask = (1 << bits) - 1;
  let carry = 0, count = 0, at = 0;
  for (let i = 0; i < bytes.length || count > 0;) {
    if (count < bits) {
      carry = (carry << 8) | (bytes[i++] || 0);
      count += 8;
    }
    if ((at & 3) === 3) at++;
    count -= bits;
    out[at] = (out[at] & ~mask) | ((carry >>> count) & mask);
    at++;
    if (i > bytes.length) break;
  }
  return out;
}
function read(rgba, bits, n) {
  const out = new Uint8Array(n), mask = (1 << bits) - 1;
  let carry = 0, count = 0, pos = 0;
  for (let i = 0; pos < n && i < rgba.length; i++) {
    if ((i & 3) === 3) continue;
    carry = (carry << bits) | (rgba[i] & mask);
    count += bits;
    if (count >= 8) {
      count -= 8;
      out[pos++] = (carry >>> count) & 255;
    }
  }
  return out;
}
export async function reveal(rgba) {
  for (let bits=1; bits<=4; bits++) {
    const h=read(rgba,bits,52);
    if (text.decode(h.subarray(0,4)) !== 'SLAB') continue;
    const size=Number(new DataView(h.buffer).getBigUint64(12));
    const kind=h[6], ext=text.decode(h.subarray(7,12)).replace(/\0+$/,'');
    if (h[4]!==1 || h[5]!==bits || !size || size>capacity(rgba.length/4,bits) || !types[kind]?.includes(ext))
      throw Error('Dosya başlığı eksik veya bozuk.');
    const data=read(rgba,bits,52+size).subarray(52);
    const hash=await digest(h.subarray(0,20),data);
    if (!hash.every((v,i)=>h[20+i]===v)) throw Error('Doğrulama başarısız. Görüntünün özgün PNG kopyasını kullanın.');
    return {kind,ext,data,bits};
  }
  throw Error('StegoLab verisi bulunamadı. Gizleme işleminden indirdiğiniz PNG’yi seçin.');
}
export function measure(a,b,show=false) {
  let sum=0, changed=0, peak=0;
  const diff=show ? new Uint8ClampedArray(a.length) : null;
  for (let i=0; i<a.length; i+=4) {
    let any=0;
    for(let j=i;j<i+3;j++){
      const d=Math.abs(a[j]-b[j]);
      sum+=d*d; any|=d; if(d>peak) peak=d;
      if(diff) diff[j]=d;
    }
    if(any) changed++;
    if(diff) diff[i+3]=255;
  }
  const mse=sum/(a.length/4*3), factor=255/(peak||1);
  if(diff) for(let i=0;i<diff.length;i+=4) for(let j=i;j<i+3;j++) diff[j]*=factor;
  return {changed,peak,mse,psnr:10*Math.log10(255*255/mse),diff,factor};
}
