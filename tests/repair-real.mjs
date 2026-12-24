import {chromium} from 'playwright-core';
import {mkdir,writeFile} from 'node:fs/promises';
if(process.env.RUN_REAL_ANNA!=='1')throw new Error('Real Anna calls require RUN_REAL_ANNA=1');
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const p=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
try{
 await p.goto('http://localhost:5181/');
 const f=p.frameLocator('iframe[src*="/anna-apps/"]');
 await f.locator('#brief').waitFor({timeout:60000});
 await f.locator('[data-mode="creative"]').click();
 await f.locator('#import-html').setInputFiles('test-results/anna/creative.html');
 await f.locator('#stage').waitFor();
 const frame=p.frames().find(x=>x.url().includes('/anna-apps/'));
 for(const page of [4,8]){
  await f.locator('[data-action="prev"]').click({trial:true});
  let pos=Number((await f.locator('#counter').innerText()).split('/')[0]);
  while(pos<page){await f.locator('[data-action="next"]').click();pos++;}
  await f.locator('#instruction').fill('补全缺失的 CSS 类定义，修复文字和 SVG 图形的布局。保持本页内容和海报风格，确保大字号、留白、图形完整。');
  await f.locator('[data-action="revise"]').click();
  await frame.waitForFunction(()=>!document.querySelector('.busy'),null,{timeout:600000});
  const err=await f.locator('.alert').allTextContents();if(err.length)throw new Error(err.join(' '));
  console.log('repaired',page);
 }
 const dl=p.waitForEvent('download');await f.locator('[data-action="download"]').click();
 await (await dl).saveAs('test-results/anna/creative-repaired.html');
}finally{await browser.close();}

