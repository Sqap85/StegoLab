import {asJPEG,revealJPEG} from './jpeg.js';

// Run the DCT and entropy coding off the UI thread. Verify the generated
// bytes with the same reader used when opening an image from disk.
self.onmessage=async ({data:{file,rgba,width,height,packet}})=>{
  try{
    const image=file || asJPEG(rgba,width,height,packet);
    const result=await revealJPEG(image);
    self.postMessage({image,result},[result.data.buffer]);
  }catch(err){
    self.postMessage({error:err.message});
  }
};
