import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const p=await b.newPage({viewport:{width:1280,height:850}});
try{
 await p.goto('http://127.0.0.1:5179',{waitUntil:'networkidle'});
 const data=await p.evaluate(async()=>{
  const {outline,styleChoices}=await import('/src/engines.js');
  const model={async complete(){return JSON.stringify({engine:'professional',recommendedStyle:'swiss',title:'艺术史',reason:'适合图文表达',slides:Array.from({length:5},(_,i)=>({title:'第'+i+'页',points:['内容']}))});}};
  const plan=await outline(model,{text:'介绍艺术史',pages:null},'auto');
  const styles=await styleChoices(model,plan.engine,{},plan);
  let rejected=false;try{await outline(model,{text:'介绍艺术史',pages:3},'auto');}catch{rejected=true;}
  return {count:plan.slides.length,style:styles[0].id,recommended:styles[0].recommended,rejected};
 });
 assert.deepEqual(data,{count:5,style:'swiss',recommended:true,rejected:true});
 await p.screenshot({path:'test-results/welcome-motion.png'});
 await p.locator('[data-action="start"]').click();
 await p.locator('#brief').fill('介绍艺术史');
 await p.locator('[data-action="outline"]').click();
 await p.locator('#title').waitFor();
 assert.equal(await p.locator('.outline-row').count(),6);
 await p.locator('[data-action="styles"]').click();
 await p.locator('[data-style]').first().waitFor();
 assert.equal(await p.locator('[data-style][aria-pressed="true"]').count(),1);
 assert.equal(await p.locator('[data-style][aria-pressed="true"] .recommend-badge').count(),1);
 await p.locator('[data-style]').nth(1).click();
 assert.equal(await p.locator('[data-style][aria-pressed="true"]').getAttribute('data-style'),'1');
 console.log('Automatic pages, manual validation and recommended style override passed');
}finally{await b.close();}
