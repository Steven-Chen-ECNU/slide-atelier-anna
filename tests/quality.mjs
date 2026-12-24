import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const page=await browser.newPage();
try{
  await page.goto('http://127.0.0.1:5179',{waitUntil:'networkidle'});
  const bad='<style>.slide{position:relative;width:1920px;height:1080px;overflow:hidden}.slide p{position:absolute;left:100px;top:100px;font:60px sans-serif;margin:0}.slide .clip{left:1900px;top:400px}</style><section class="slide"><p>重叠文字测试</p><p>重叠文字测试</p><p class="clip">裁切文字测试</p></section>';
  const inspect=async html=>page.evaluate(async h=>(await import('/src/quality.js')).inspectDeck(h),html);
  const results=await inspect(bad);
  assert.equal(results.length,1);
  assert(results[0].issues.some(s=>s.includes('重叠')),JSON.stringify(results));
  assert(results[0].issues.some(s=>s.includes('裁切')),JSON.stringify(results));
  for(const file of (await readdir('examples')).filter(f=>f.endsWith('.html'))){
    const r=await inspect(await readFile('examples/'+file,'utf8'));
    console.log(file, r.length+' pages', r.filter(p=>p.issues.length));
  }
  console.log('Local quality checks passed');
}finally{await browser.close();}
