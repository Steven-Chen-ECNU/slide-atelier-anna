import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 for(const mode of ['professional','creative']){
  await page.goto(process.env.TEST_URL||'http://127.0.0.1:5179');
  assert.equal(await page.locator('button').count(),1);
  await page.locator('[data-action="start"]').click();
  assert.equal(await page.locator('#page-mode').inputValue(),'auto');
  assert.equal(await page.locator('#page-count-field').isVisible(),false);
  assert.equal(await page.locator('.journey [aria-current="step"]').innerText(),'1\n需求输入\n描述主题与设置');
  assert.equal(await page.locator('#import-html,[data-action="manual"],[data-action="manualStyles"]').count(),0);
  await page.locator('#brief').fill('AI Agent 工作原理，面向计算机本科生，包含架构和流程');
  await page.locator('#page-mode').selectOption('manual');
  await page.locator('#pages').fill('4');
  await page.locator('[data-mode="'+mode+'"]').click();
  await page.locator('[data-action="outline"]').click();
  await page.locator('#title').waitFor();
  assert.equal(await page.locator('.journey [aria-current="step"] strong').innerText(),'编辑大纲');
  assert.equal(await page.getByText('指定风格',{exact:true}).count(),0);
  assert.equal(await page.locator('.outline-row').count(),4);
  await page.locator('[data-action="styles"]').click();
  await page.locator('[data-style]').first().waitFor({timeout:60000});
  assert.equal(await page.locator('.journey [aria-current="step"] strong').innerText(),'选择风格');
  assert.equal(await page.locator('[data-style][aria-pressed="true"]').count(),1);
  assert.equal(await page.locator('.recommend-badge').count(),1);
  assert.equal(await page.locator('[data-action="generate"]').isEnabled(),true);
  await page.locator('[data-style]').first().click();
  await page.locator('[data-action="generate"]').click();
  await page.locator('#stage').waitFor({timeout:60000});
  assert.equal(await page.locator('.journey [aria-current="step"] strong').innerText(),'生成与预览');
  assert.match(await page.locator('#counter').innerText(),/1 \/ 4/);
  await page.locator('[data-action="next"]').click();
  assert.match(await page.locator('#counter').innerText(),/2 \/ 4/);
  await page.locator('#instruction').fill('突出核心概念');
  await page.locator('[data-action="revise"]').click();
  await page.locator('.busy').waitFor({state:'hidden',timeout:60000});
  const dl=page.waitForEvent('download');await page.locator('[data-action="download"]').click();
  assert.match((await dl).suggestedFilename(),/\.html$/);
  await page.locator('[data-action="history"]').first().click();
  await page.locator('[data-action="open"]').first().click();
  await page.locator('#stage').waitFor();
  await page.screenshot({path:'test-results/'+mode+'.png',fullPage:true});
  console.log(mode,'workflow passed');
 }
 assert.deepEqual(errors,[]);
} finally {await browser.close();}

