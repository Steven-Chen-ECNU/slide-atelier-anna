import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const page=await browser.newPage();
const outgoing=[];
page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:5179')&&!r.url().startsWith('data:'))outgoing.push(r.url());});
try{
 await page.goto('http://127.0.0.1:5179',{waitUntil:'networkidle'});
 const result=await page.evaluate(async()=>{
  const {Player,exportHTML}=await import('/src/player.js');
  const attack='<html><head><style>@import "https://evil.invalid/a"; .slide{background:url(https://evil.invalid/b)} :host{position:fixed} .x{color:red}</style></head><body><section data-slide-id="slide-1" class="slide"><h1 onclick="window.pwned=1">Safe</h1><script>window.pwned=1<\/script><img src="https://evil.invalid/c" onerror="window.pwned=2"><svg><foreignObject><iframe src="https://evil.invalid/d"></iframe></foreignObject></svg></section></body></html>';
  const host=document.createElement('div');host.style.cssText='width:800px;height:450px';document.body.append(host);
  const p=new Player(host,attack);
  const output=exportHTML(attack);await new Promise(r=>setTimeout(r,300));
  return {pwned:!!window.pwned,html:host.shadowRoot.innerHTML,output};
 });
 assert.equal(result.pwned,false);
 assert.ok(!result.html.includes('evil.invalid'));
 assert.ok(!result.output.includes('evil.invalid'));
 assert.deepEqual(outgoing,[]);
 console.log('sanitization and network isolation passed');
}finally{await browser.close();}

