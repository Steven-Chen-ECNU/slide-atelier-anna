if(process.env.RUN_REAL_ANNA!=='1')throw new Error('Set RUN_REAL_ANNA=1 to allow billed routing');
import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const p=await b.newPage();
try{
 await p.goto('http://localhost:5181/');
 const f=p.frameLocator('iframe[src*="/anna-apps/"]');await f.locator('[data-action="start"]').click();
 await f.locator('#brief').fill('请制作一份面向计算机本科生的 AI Agent 技术科普，介绍架构、工具调用和记忆。');
 await f.locator('#page-mode').selectOption('manual');
 await f.locator('#pages').fill('4');
 await f.locator('[data-action="outline"]').click();
 const frame=p.frames().find(x=>x.url().includes('/anna-apps/'));
 await frame.waitForFunction(()=>document.querySelector('#title')||document.querySelector('.alert'),null,{timeout:180000});
 const error=await f.locator('.alert').allTextContents();if(error.length)throw Error(error.join(' '));
 console.log('Auto route:',await f.locator('.sectionhead .tag').innerText(),'pages:',await f.locator('.outline-row').count());
}finally{await b.close();}
