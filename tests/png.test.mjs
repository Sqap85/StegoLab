// node --test tests/png.test.mjs (Node 22+)
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readPNG, asPNG} from '../png.js';
import {capacity, packet, hide, reveal} from '../codec.js';

const sample = name => readFile(new URL('../samples/'+name,import.meta.url));
test('Hazır örnekler PNG kaydı ve geri okuma sonrasında birebir aynı', async () => {
  const {width,height,data}=await readPNG(new Blob([await sample('cover.png')]));
  assert.equal(capacity(width*height,1),2059868);
  for (const [name,kind,ext] of [['secret_text.txt',1,'txt'],['secret_audio.wav',2,'wav'],['secret_image.png',3,'png']]){
    const source=new Uint8Array(await sample(name));
    const embedded=hide(data,await packet(source,kind,ext,1),1);
    const png=await asPNG(embedded,width,height);
    const decoded=await readPNG(png);
    assert.deepEqual(decoded.data,embedded);
    assert.deepEqual((await reveal(decoded.data)).data,source);
  }
});
test('1–4 LSB ile kanal değerleri korunur ve tek bit bozulması reddedilir',async ()=>{
  const source=new TextEncoder().encode('Bir görüntüde gizli mesaj');
  const pixels=Uint8ClampedArray.from({length:37*11*4},(_,i)=>i%4===3?255:(i*37)%256);
  for(const bits of [1,2,3,4]){
    const out=hide(pixels,await packet(source,1,'txt',bits),bits);
    const png=await asPNG(out,37,11);
    const decoded=await readPNG(png);
    assert.deepEqual(decoded.data,out);
    assert.deepEqual((await reveal(decoded.data)).data,source);
    decoded.data[Math.ceil(416/bits/3)*4+4]^=1;
    await assert.rejects(reveal(decoded.data),/Doğrulama başarısız/);
    const bytes=new Uint8Array(await png.arrayBuffer());
    bytes[42]^=1;
    await assert.rejects(readPNG(new Blob([bytes])),/PNG dosyası bozuk/);
  }
});
