if(process.env.RUN_REAL_APS!=='1')throw new Error('Set RUN_REAL_APS=1 to access real staging storage');
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const p=await b.newPage();
try{
 await p.goto('http://localhost:5182/');
 const f=p.frameLocator('iframe[src*="/anna-apps/"]');
 await f.locator('#brief').waitFor({timeout:60000});
 await f.locator('#import-html').setInputFiles('examples/AI-Agent.html');
 await f.locator('#stage').waitFor();
 await f.locator('[data-action="save"]').click();
 const frame=p.frames().find(x=>x.url().includes('/anna-apps/'));
 await frame.waitForFunction(()=>!document.querySelector('.busy'),null,{timeout:90000});
 const errors=await f.locator('.alert').allTextContents();assert.deepEqual(errors,[]);
 await f.locator('[data-action="history"]').first().click();
 await f.locator('[data-action="open"]').first().waitFor({timeout:90000});
 const id=await f.locator('[data-action="open"]').first().getAttribute('data-id');
 await f.locator('[data-action="open"]').first().click();
 await f.locator('#stage').waitFor();
 await f.locator('[data-action="next"]').click();
 assert.match(await f.locator('#counter').innerText(),/2 \/ 8/);
 console.log('Real APS save, list, reload and playback passed');
 // Remove only the test record created in this run.
 await frame.evaluate(async id=>{
   const {AnnaAppRuntime}=await import('/static/anna-apps/_sdk/latest/index.js');
   const anna=await AnnaAppRuntime.connect();
   const got=await anna.storage.get({key:'index:'+id,scope:'app'});const v=got.value??got.result?.value;
   if(!v?.prefix)throw new Error('Cannot identify test revision');
   for(let i=0;i<v.parts;i++)await anna.storage.delete({key:v.prefix+':'+i,scope:'app'});
   await anna.storage.delete({key:'index:'+id,scope:'app'});
 },id);
 console.log('Test record removed');
}finally{await b.close();}
