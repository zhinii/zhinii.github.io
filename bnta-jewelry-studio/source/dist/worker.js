import {computeJob} from './design.js';
self.onmessage=e=>{try{const result=computeJob(e.data);self.postMessage({id:e.data.id,result});}catch(error){self.postMessage({id:e.data.id,error:error.message});}};
