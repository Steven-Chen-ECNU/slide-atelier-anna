import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const page=await browser.newPage();
try {
  await page.goto('http://127.0.0.1:5179',{waitUntil:'networkidle'});
  const result=await page.evaluate(async()=>{
    const {generate}=await import('/src/engines.js');
    const {MockTransport}=await import('/src/mock.js');
    const plan={title:'测试',slides:Array.from({length:8},(_,i)=>({id:'slide-'+(i+1),title:'第 '+(i+1)+' 页',points:['内容']}))};
    const options={engine:'professional',style:'canvas',brief:{text:'测试'},plan};
    const mock=new MockTransport(),calls=[];
    let checkpoint=null,fail=true;
    const llm={async complete(messages,limit){
      const data=JSON.parse(messages[1].content);
      calls.push(data.pages?.[0]?.anchor||'other');
      if(fail && data.pages?.[0]?.anchor==='slide-4')throw new Error('network unavailable');
      return mock.complete(messages,limit);
    }};
    try{await generate(llm,{...options,onCheckpoint:c=>checkpoint=c});}catch{}
    const first=checkpoint?.next;
    fail=false;
    const html=await generate(llm,{...options,checkpoint,onCheckpoint:c=>checkpoint=c});
    return {first,last:checkpoint?.next,calls,pages:(html.match(/data-slide-id="slide-/g)||[]).length};
  });
  assert.equal(result.first,3);
  assert.equal(result.last,8);
  assert.equal(result.pages,8);
  assert.deepEqual(result.calls,['slide-1','slide-4','slide-4','slide-7']);
  console.log('Generation checkpoint and resume passed');
}finally{await browser.close();}
