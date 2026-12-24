import {chromium} from 'playwright-core';
import {mkdir,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {seedFixture,removeFixture,openFixture} from './fixture.mjs';
const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const p=await b.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
let target,id;
try{
 await mkdir('test-results/formats',{recursive:true});
 await p.goto(process.env.ANNA_HARNESS_URL||'http://127.0.0.1:5179');
 const scope=process.env.ANNA_HARNESS_URL?p.frameLocator('iframe[src*="/anna-apps/"]'):p;
 await scope.locator('[data-action="start"]').waitFor();
 target=process.env.ANNA_HARNESS_URL?p.frames().find(f=>f.url().includes('/anna-apps/')):p;
 id=await seedFixture(target,await readFile('examples/AURA-One.html','utf8'),'creative');
 await openFixture(scope,id);
 for(const format of ['pdf','pptx']){
  const download=p.waitForEvent('download',{timeout:240000});
  await scope.locator('[data-action="'+format+'"]').click();
  const d=await download;const file='test-results/formats/sample.'+format;await d.saveAs(file);
  const bytes=await readFile(file);assert.ok(bytes.length>1000);
  assert.equal(bytes.subarray(0,format==='pdf'?4:2).toString(),format==='pdf'?'%PDF':'PK');
  await scope.locator('.busy').waitFor({state:'hidden',timeout:240000});
  const errors=await scope.locator('.alert').allTextContents();assert.deepEqual(errors,[]);
  console.log(format,bytes.length,'bytes');
 }
}finally{try{if(target&&id)await removeFixture(target,id);}finally{await b.close();}}

