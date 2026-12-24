import {chromium} from 'playwright-core';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
const root=process.env.BENCH_ROOT||'../ppt-bench/final/PPT-15/HTML-sources';
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
const page=await browser.newPage({viewport:{width:1920,height:1080}});
const results=[];
try{
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:5179');
 for(let n=2;n<=6;n++)for(const engine of ['o','f']){
  const html=await readFile(path.join(root,n+engine,'index.html'),'utf8');
  const result=await page.evaluate(async html=>{
   const {Player}=await import('/src/player.js');
   const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;width:1920px;height:1080px;z-index:100';document.body.append(host);
   const player=new Player(host,html);const pages=[];
   for(let i=0;i<player.count;i++){player.go(i);await new Promise(r=>requestAnimationFrame(r));pages.push(player.inspect());}
   player.destroy();host.remove();return pages;
  },html);
  results.push({sample:n+engine,pages:result.length,issues:result.map((x,i)=>({page:i+1,issues:x})).filter(x=>x.issues.length)});
 }
 const report=JSON.stringify(results,null,2);await mkdir('test-results',{recursive:true});await writeFile('test-results/replay.json',report);console.log(report);
}finally{await browser.close();}

