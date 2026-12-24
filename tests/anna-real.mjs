// This test uses real Anna AI and consumes quota. Run only with RUN_REAL_ANNA=1.
import {chromium} from 'playwright-core';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
if(process.env.RUN_REAL_ANNA!=='1') throw new Error('Set RUN_REAL_ANNA=1 to allow real billed calls');
await mkdir('test-results/anna',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
const report=[];
try{
 await page.goto(process.env.ANNA_URL||'http://localhost:5181/');
 const frame=page.frameLocator('iframe[src*="/anna-apps/"]');
 await frame.locator('[data-action="start"]').click({timeout:60000});
 const wait=async selector=>{
   const f=page.frames().find(f=>f.url().includes('/anna-apps/'));
   await f.waitForFunction(s=>document.querySelector(s)||document.querySelector('.alert'),selector,{timeout:600000});
   const error=await f.locator('.alert').allTextContents();
   if(error.length)throw new Error(error.join(' '));
 };
 for(const [mode,n] of [['professional',2],['creative',3]].filter(([m])=>!process.env.TEST_MODE||m===process.env.TEST_MODE)){
  const start=Date.now();
  const brief=await readFile('../ppt-bench/final/PPT-15/prompt-'+n+'.txt','utf8');
  await frame.locator('#brief').fill(brief);
  await frame.locator('#page-mode').selectOption('manual');
  await frame.locator('#pages').fill('8');
  await frame.locator('[data-mode="'+mode+'"]').click();
  await frame.locator('[data-action="outline"]').click();
  await wait('#title');console.log(mode,'outline ready');
  await frame.locator('[data-action="styles"]').click();
  await wait('[data-style]');console.log(mode,'styles ready');
  if(process.env.STYLE_LABEL)await frame.locator('[data-style]').filter({hasText:process.env.STYLE_LABEL}).first().click();
  else await frame.locator('[data-style]').first().click();
  await frame.locator('[data-action="generate"]').click();
  await wait('#stage');console.log(mode,'generated');
  const counter=await frame.locator('#counter').innerText();
  await frame.locator('#stage').screenshot({path:'test-results/anna/'+mode+'-cover.png'});
  const dl=page.waitForEvent('download');await frame.locator('[data-action="download"]').click();
  await (await dl).saveAs('test-results/anna/'+mode+'.html');
  const qa=[];
  const count=Number(counter.split('/')[1].trim());
  for(let i=0;i<count;i++){
   qa.push(await frame.locator('#qa').innerText());
   if(i<count-1)await frame.locator('[data-action="next"]').click();
  }
  report.push({mode,counter,seconds:Math.round((Date.now()-start)/1000),qa});
  await writeFile('test-results/anna/report.json',JSON.stringify(report,null,2));
  console.log(mode,counter,'finished');
  await frame.locator('[data-action="home"]').first().click();
 }
}finally{await browser.close();}

