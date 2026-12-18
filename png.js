// Keep the RGB samples byte-exact. Rendering a PNG to canvas and reading it
// back can change low bits, even for fully opaque images.
const magic = Uint8Array.of(137,80,78,71,13,10,26,10);
const crcTable = Uint32Array.from({length:256}, (_,n)=>{
  for (let k=0;k<8;k++) n=(n>>>1)^((n&1)?0xedb88320:0);
  return n;
});
function crc32(bytes){
  let crc=0xffffffff;
  for (let i=0;i<bytes.length;i++) crc=(crc>>>8)^crcTable[(crc^bytes[i])&255];
  return (crc^0xffffffff)>>>0;
}
function chunk(name, data=new Uint8Array()){
  const bytes=new Uint8Array(12+data.length);
  const view=new DataView(bytes.buffer);
  view.setUint32(0,data.length);
  bytes.set(new TextEncoder().encode(name),4);
  bytes.set(data,8);
  view.setUint32(8+data.length,crc32(bytes.subarray(4,8+data.length)));
  return bytes;
}
export async function asPNG(rgba,width,height){
  const header=new Uint8Array(13);
  const view=new DataView(header.buffer);
  view.setUint32(0,width);
  view.setUint32(4,height);
  header.set([8,2],8); // 8-bit truecolor, no alpha
  const rows=new Uint8Array((width*3+1)*height);
  let src=0,dst=0;
  for(let y=0;y<height;y++){
    rows[dst++]=1; // Sub: store the difference from the previous pixel.
    let r=0,g=0,b=0;
    for(let x=0;x<width;x++,src+=4){
      rows[dst++]=rgba[src]-r;
      rows[dst++]=rgba[src+1]-g;
      rows[dst++]=rgba[src+2]-b;
      r=rgba[src];g=rgba[src+1];b=rgba[src+2];
    }
  }
  const compressed=new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate'));
  const data=new Uint8Array(await new Response(compressed).arrayBuffer());
  return new Blob([magic,chunk('IHDR',header),chunk('IDAT',data),chunk('IEND')],{type:'image/png'});
}

function paeth(left,up,corner){
  const l=Math.abs(up-corner),u=Math.abs(left-corner),c=Math.abs(left+up-2*corner);
  return l<=u && l<=c ? left : u<=c ? up : corner;
}
function invalid(){throw Error('PNG dosyası bozuk veya eksik. Dosyayı yeniden indirin.');}

// Decode the non-interlaced 8-bit RGB/RGBA PNGs produced by both StegoLab
// versions. Other image formats can still use the browser for cover import.
export async function readPNG(blob){
  const bytes=new Uint8Array(await blob.arrayBuffer());
  if(!magic.every((v,i)=>bytes[i]===v))return null;
  const view=new DataView(bytes.buffer);
  if(bytes.length<33 || view.getUint32(8)!==13 || view.getUint32(12)!==0x49484452)invalid();
  const width=view.getUint32(16),height=view.getUint32(20);
  if(!width || !height || width*height>16000000 || Math.max(width,height)>16384)
    throw Error('Görüntü boyutu desteklenmiyor. En fazla 16 megapiksel kullanın.');
  if(bytes[24]!==8 || ![2,6].includes(bytes[25]) || bytes[28]!==0)return null;
  if(bytes[26] || bytes[27])invalid();
  const channels=bytes[25]===2?3:4;
  const parts=[];
  let end=false;
  for(let at=8;at+12<=bytes.length;){
    const len=view.getUint32(at), name=view.getUint32(at+4), next=at+len+12;
    if(next>bytes.length || crc32(bytes.subarray(at+4,next-4))!==view.getUint32(next-4))invalid();
    if(name===0x49444154 && len)parts.push(bytes.subarray(at+8,next-4)); // IDAT
    if(name===0x49454e44){end=true;break} // IEND
    at=next;
  }
  if(!end || !parts.length)invalid();

  // Bound the decompressed output by the declared dimensions.
  const stride=width*channels+1;
  const rows=new Uint8Array(height*stride);
  const reader=new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  let offset=0;
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      if(offset+value.length>rows.length){await reader.cancel();invalid()}
      rows.set(value,offset);
      offset+=value.length;
    }
  }catch{invalid()}
  if(offset!==rows.length)invalid();

  const data=new Uint8ClampedArray(width*height*4);
  let out=0;
  for(let row=0;row<rows.length;row+=stride){
    const filter=rows[row],start=row+1;
    if(filter>4)invalid();
    for(let j=start;j<row+stride;j++){
      const left=j-start>=channels?rows[j-channels]:0;
      const up=row?rows[j-stride]:0;
      if(filter===1)rows[j]+=left;
      else if(filter===2)rows[j]+=up;
      else if(filter===3)rows[j]+=(left+up)>>>1;
      else if(filter===4)rows[j]+=paeth(left,up,row && j-start>=channels?rows[j-stride-channels]:0);
    }
    for(let j=start;j<row+stride;j+=channels){
      data[out++]=rows[j]; data[out++]=rows[j+1]; data[out++]=rows[j+2]; data[out++]=255;
    }
  }
  return {data,width,height};
}
