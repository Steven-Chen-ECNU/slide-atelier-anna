if(process.env.RUN_REAL_APS!=='1')throw new Error('Set RUN_REAL_APS=1 to access real staging storage');
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {seedFixture,removeFixture,openFixture} from './fixture.mjs';
const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const p=await b.newPage();
let frame,id;
try{
 await p.goto('http://localhost:5182/');
 const f=p.frameLocator('iframe[src*="/anna-apps/"]');
 await f.locator('[data-action="start"]').waitFor({timeout:60000});
 frame=p.frames().find(x=>x.url().includes('/anna-apps/'));
 id=await seedFixture(frame,await readFile('examples/AI-Agent.html','utf8'));
 await openFixture(f,id);
 await f.locator('#stage').waitFor();
 await f.locator('[data-action="save"]').click();
 await frame.waitForFunction(()=>!document.querySelector('.busy'),null,{timeout:90000});
 const errors=await f.locator('.alert').allTextContents();assert.deepEqual(errors,[]);
 await f.locator('[data-action="history"]').first().click();
 await f.locator('[data-action="open"]').first().waitFor({timeout:90000});
 await f.locator('[data-action="open"]').first().click();
 await f.locator('#stage').waitFor();
 await f.locator('[data-action="next"]').click();
 assert.match(await f.locator('#counter').innerText(),/2 \/ 8/);
 console.log('Real APS save, list, reload and playback passed');
 await removeFixture(frame,id);id=null;
 console.log('Test record removed');
}finally{try{if(frame&&id)await removeFixture(frame,id);}finally{await b.close();}}
