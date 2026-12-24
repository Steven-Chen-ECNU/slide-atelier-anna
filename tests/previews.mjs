import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const page=await browser.newPage();
try{
 await page.goto('http://127.0.0.1:5179',{waitUntil:'networkidle'});
 const result=await page.evaluate(async()=>{
  const {previewStyles,styleChoices}=await import('/src/engines.js');
  const plan={title:'莫言：从高密东北乡到诺贝尔文学殿堂',slides:[{title:'人物概览',points:['中国当代作家']}]};
  const brief={text:plan.title};
  let calls=0;
  const truncated={async complete(){calls++;throw Error('模型输出被截断，请减少页数或重试');}};
  const professional=await previewStyles(truncated,'professional',await styleChoices(truncated,'professional',brief,plan),brief,plan);
  const professionalCalls=calls;
  const creative=await previewStyles(truncated,'creative',[{id:'biennale-yellow',label:'Biennale Yellow'}],brief,plan);
  let networkError=false;
  try{await previewStyles({async complete(){throw Error('network unavailable');}},'creative',[{id:'biennale-yellow',label:'Biennale Yellow'}],brief,plan);}
  catch(e){networkError=e.message.includes('network');}
  return {professionalCalls,calls,professional:professional.map(p=>[p.id,p.previewKind,p.html.includes(plan.title),p.html]),creative:creative[0].previewKind,networkError};
 });
 assert.equal(result.professionalCalls,0);
 assert.equal(result.professional.length,4);
 assert.equal(new Set(result.professional.map(p=>p[3])).size,4);
 assert(result.professional.every(p=>p[1]==='study'&&p[2]));
 assert.equal(result.creative,'study');
 assert.equal(result.calls,1);
 assert.equal(result.networkError,true);
 console.log('Professional previews and creative truncation recovery passed');
}finally{await browser.close();}
