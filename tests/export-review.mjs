import {chromium} from 'playwright-core';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const page=await browser.newPage({viewport:{width:1280,height:720}});
await mkdir('examples',{recursive:true});
try{
 for(const [input,name] of [['professional','AI-Agent'],['creative','AURA-One']]){
  await page.goto('http://127.0.0.1:5179',{waitUntil:'networkidle'});
  const html=await readFile('test-results/anna/'+input+'.html','utf8');
  const output=await page.evaluate(async h=>(await import('/src/player.js')).exportHTML(h),html);
  const file=path.resolve('examples/'+name+'.html');await writeFile(file,output);
  await page.goto(pathToFileURL(file).href);
  const before=await page.locator('[data-player-page]').count();assert.equal(before,8);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('[data-player-page]:not([data-player-hidden])').count(),1);
  assert.equal(await page.locator('[data-player-page]:not([data-player-hidden])').getAttribute('data-player-page'),'1');
  console.log(name,'offline export and navigation passed');
 }
}finally{await browser.close();}

