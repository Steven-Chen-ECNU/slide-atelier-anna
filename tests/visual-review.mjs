import {chromium} from 'playwright-core';
import {readFile,mkdir} from 'node:fs/promises';
const file=process.argv[2]||'test-results/anna/professional.html';
const html=await readFile(file,'utf8');
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const page=await browser.newPage({viewport:{width:1280,height:720}});
try{
 await page.goto('http://127.0.0.1:5179',{waitUntil:'networkidle'});
 const count=await page.evaluate(async html=>{
  const {Player}=await import('/src/player.js');
  document.body.replaceChildren();const el=document.createElement('div');el.style.cssText='position:fixed;inset:0;width:100vw;height:100vh';document.body.append(el);
  window.reviewPlayer=new Player(el,html);return window.reviewPlayer.count;
 },html);
 await mkdir('test-results/visual',{recursive:true});
 for(let i=0;i<count;i++){
  await page.evaluate(i=>window.reviewPlayer.go(i),i);await page.waitForTimeout(1300);
  await page.screenshot({path:'test-results/visual/'+i+'.png'});
 }
 console.log(count,'slides captured');
}finally{await browser.close();}

