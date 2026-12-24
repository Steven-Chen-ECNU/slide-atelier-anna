import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';

const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const page=await browser.newPage({viewport:{width:1280,height:720}});
// Reproduce a generated viewport wrapper and a scoped palette.
const html=`<!doctype html><html><body><style>
@scope ([data-deck-batch="0"]) {
  :root{--paper:#202c61;--ink:rgba(245,220,100,.35)}
  .deck{width:1100px;height:720px;position:relative;overflow:hidden;background:#111}
  .slide{position:absolute;inset:0;width:1920px;height:1080px;background:var(--paper);color:var(--ink)}
  h1{font-size:100px;line-height:.95}
  p{font-size:16px;opacity:.6}
}
</style><div class="deck-batch" data-deck-batch="0"><div class="deck">
<section class="slide" data-slide-id="slide-1"><h1>艺术与技术</h1><p>正文内容需要清晰可读</p></section>
<section class="slide" data-slide-id="slide-2"><h1>第二页</h1></section>
</div></div></body></html>`;
try{
  await page.goto('http://127.0.0.1:5179');
  const result=await page.evaluate(async html=>{
    const {Player,exportHTML}=await import('/src/player.js');
    document.body.replaceChildren();
    const host=document.createElement('div');host.style.cssText='width:1280px;height:720px';document.body.append(host);
    const player=new Player(host,html);
    const rect=e=>{const r=e.getBoundingClientRect();return [r.width,r.height].map(Math.round);};
    const p=player.pages[0],deck=player.root.querySelector('.deck'),text=p.querySelector('p');
    const output={canvas:rect(p),viewport:rect(deck),background:getComputedStyle(p).backgroundColor,
      color:getComputedStyle(text).color,opacity:getComputedStyle(text).opacity,font:getComputedStyle(text).fontSize,
      exported:exportHTML(html)};
    player.go(1);output.secondVisible=!!player.pages[1].getClientRects().length;
    player.destroy();return output;
  },html);
  assert.deepEqual(result.canvas,[1280,720]);
  assert.deepEqual(result.viewport,[1280,720]);
  assert.equal(result.background,'rgb(32, 44, 97)');
  assert.equal(result.opacity,'1');
  assert.equal(result.font,'20px');
  assert.equal(result.secondVisible,true);
  assert.notEqual(result.color,'rgba(245, 220, 100, 0.35)');
  const standalone=await browser.newPage({viewport:{width:1280,height:720}});
  await standalone.setContent(result.exported);
  const exported=await standalone.evaluate(()=>{
    const p=document.querySelector('[data-player-page]'),r=p.getBoundingClientRect();
    return {size:[r.width,r.height].map(Math.round),background:getComputedStyle(p).backgroundColor};
  });
  assert.deepEqual(exported.size,[1280,720]);
  assert.equal(exported.background,result.background);
  await standalone.close();
  const timeline=await page.evaluate(async()=>{
    const {Player}=await import('/src/player.js');
    const host=document.createElement('div');host.style.cssText='width:1280px;height:720px';document.body.append(host);
    const html='<style>.slide{width:1920px;height:1080px}.timeline{position:relative;height:250px}.tl-axis{position:absolute;top:120px}.tl-node{position:absolute;top:0;height:0}.tl-dot{position:absolute;top:114px;width:12px;height:12px}.tl-name,.tl-label,.tl-sub{position:absolute;bottom:172px}</style><section class="slide" data-slide-id="slide-1"><div class="timeline"><div class="tl-axis"></div><div class="tl-node top"><i class="tl-dot"></i><b class="tl-name">标题</b><span class="tl-label">时间</span><span class="tl-sub">说明</span></div></div></section>';
    const p=new Player(host,html);
    const axis=p.root.querySelector('.tl-axis').getBoundingClientRect(),dot=p.root.querySelector('.tl-dot').getBoundingClientRect();
    const aligned=Math.abs(axis.top-(dot.top+dot.height/2))<2;
    p.destroy();host.remove();return aligned;
  });
  assert.equal(timeline,true);
  console.log('Viewport, scoped colors, readability and standalone export passed');
}finally{await browser.close();}
