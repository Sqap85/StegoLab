import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {packet,HEADER_SIZE} from '../codec.js';
import {asJPEG,jpegCapacity,revealJPEG} from '../jpeg.js';
import {readPNG} from '../png.js';

const sample=name=>readFile(new URL('../samples/'+name,import.meta.url));
const pixels=(w,h)=>Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4===3?255:(i*37)%256);

test('Hazır örneklerin tamamı JPEG katsayılarından birebir geri alınır',async()=>{
  const {width:w,height:h,data}=await readPNG(new Blob([await sample('cover.png')]));
  assert.equal(jpegCapacity(w,h),1804268);
  for(const [name,kind,ext] of [['secret_text.txt',1,'txt'],['secret_audio.wav',2,'wav'],['secret_image.png',3,'png']]){
    const source=new Uint8Array(await sample(name));
    const image=asJPEG(data,w,h,await packet(source,kind,ext,1));
    assert.equal(image.type,'image/jpeg');
    const decoded=await revealJPEG(image);
    assert.equal(decoded.ext,ext);
    assert.equal(decoded.kind,kind);
    assert.deepEqual(decoded.data,source);
  }
});

test('Kısmi bloklarda ve düz renklerde son bayta kadar kapasite kullanılabilir',async()=>{
  assert.equal(jpegCapacity(8,8),0);
  for(const [w,h] of [[24,8],[1,17],[31,35],[128,64]]){
    const n=jpegCapacity(w,h);
    const body=Uint8Array.from({length:n},(_,i)=>(i*59)%256);
    const bytes=await packet(body,3,'jpeg',1);
    for(const data of [pixels(w,h),new Uint8ClampedArray(w*h*4)]){
      const jpeg=asJPEG(data,w,h,bytes);
      const result=await revealJPEG(jpeg);
      assert.deepEqual(result.data,body);
      assert.throws(()=>asJPEG(data,w,h,new Uint8Array(n+HEADER_SIZE+1)),/kapasite/);
    }
  }
});

test('Bozuk veri, farklı JPEG profili, eksik tarama ve geçersiz boyutlar reddedilir',async()=>{
  const bytes=await packet(new TextEncoder().encode('Türk Marşı'),1,'txt',1);
  const data=pixels(32,32);
  const image=asJPEG(data,32,32,bytes);
  bytes[HEADER_SIZE]^=1;
  await assert.rejects(revealJPEG(asJPEG(data,32,32,bytes)),/Doğrulama başarısız/);
  await assert.rejects(revealJPEG(image.slice(0,image.size-3)),/JPEG/);
  const changed=new Uint8Array(await image.arrayBuffer());
  changed[25]^=1; // Quantization table
  await assert.rejects(revealJPEG(new Blob([changed])),/JPEG/);
  assert.throws(()=>asJPEG(data,16384,16384,bytes),/boyut/);
});
