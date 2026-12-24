// Deterministic fixtures for offline development. Never used as a fallback for Anna.
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function mockDeck(plan,engine='professional',style=''){
 const creative=engine==='creative', palettes=[['#10283c','#65d6c0','#f4f5eb'],['#f5eee1','#a32d21','#22231e'],['#192044','#f4bd55','#f9f4e9']];
 const [bg,accent,fg]=palettes[(style.length||0)%3];
 const css='*{box-sizing:border-box}body{margin:0;background:'+bg+';color:'+fg+';font-family:Arial,"Microsoft Yahei",sans-serif}.slide{width:1920px;height:1080px;position:relative;overflow:hidden;padding:100px 130px;background:'+bg+';color:'+fg+'}.kicker{font-size:25px;letter-spacing:5px;color:'+accent+'}h1{font-size:86px;line-height:1.1;margin:65px 0 40px;max-width:1500px}p{font-size:40px;line-height:1.45;max-width:1400px}.rule{height:5px;background:'+accent+';width:160px;margin:32px 0}.cards{display:flex;gap:32px;margin-top:50px}.card{flex:1;border-top:4px solid '+accent+';padding:28px 12px;font-size:34px;line-height:1.4}.num{font-size:100px;color:'+accent+';opacity:.8}.foot{position:absolute;bottom:65px;left:130px;font-size:24px;letter-spacing:4px;color:'+accent+'}.art{position:absolute;right:60px;bottom:70px;opacity:.7}.hero{max-width:1050px}';
 const slides=plan.slides.map((s,i)=>'<section class="slide" data-slide-id="slide-'+(i+1)+'"><div class="kicker">'+esc(creative?'STUDIO / VISUAL NOTES':'RESEARCH / BRIEFING')+'</div><div class="'+(creative?'hero':'')+'"><h1>'+esc(s.title)+'</h1><div class="rule"></div>'+(i===0?'<p>'+esc(plan.title)+'</p>':'<div class="cards">'+(s.points||[]).slice(0,3).map((p,j)=>'<div class="card"><div class="num">0'+(j+1)+'</div>'+esc(p)+'</div>').join('')+'</div>')+'</div>'+(creative?'<svg class="art" width="540" height="340" viewBox="0 0 540 340"><circle cx="340" cy="160" r="130" fill="none" stroke="'+accent+'" stroke-width="4"/><circle cx="340" cy="160" r="95" fill="none" stroke="'+accent+'" stroke-width="3"/><path d="M10 310L490 30" stroke="'+accent+'" stroke-width="3"/></svg>':'')+'<div class="foot">'+String(i+1).padStart(2,'0')+' / '+plan.slides.length+'</div></section>').join('');
 return '<!doctype html><html><head><meta charset="utf-8"><style>'+css+'</style></head><body>'+slides+'</body></html>';
}
export class MockTransport {
 constructor(){this.calls=[];}
 async complete(messages){
  const system=messages[0].content, data=JSON.parse(messages[1].content);
  this.calls.push({model:'offline-fixture',quota:0});
  if(system.includes('[OUTLINE]')){
    const b=data.brief, n=Math.max(1,Math.min(40,Number(b.pages)||(/(\d+)\s*页/.exec(b.text)?.[1] ? Number(/(\d+)\s*页/.exec(b.text)[1]) : b.text.length>100?10:6)));
    const title=b.text.slice(0,45), engine=data.mode==='auto' ? (/发布|艺术|品牌|创意/.test(b.text)?'creative':'professional'):data.mode;
    return JSON.stringify({title,engine,recommendedStyle:engine==='creative'?'biennale-yellow':'canvas',reason:'离线规则模拟，真实路由由 Anna 判断',slides:Array.from({length:n},(_,i)=>({title:i===0?title:['背景与目标','核心概念','工作机制','关键分析','案例与应用','实践建议','总结与展望'][(i-1)%7],points:[b.text.slice(0,55),'根据用户资料进一步展开'],visual:'自由排版'}))});
  }
  if(system.includes('[SHORTLIST]')) return JSON.stringify({ids:data.index.slice(0,3).map(x=>x.slug)});
  if(system.includes('[PREVIEWS]')){
    const sections=data.specs.map(s=>'<section data-style-preview="'+esc(s.id)+'" class="slide" style="background:#193348;color:#fff;padding:100px;width:1920px;height:1080px"><h1 style="font-size:90px">'+esc(data.title)+'</h1><p style="font-size:40px">'+esc(s.label)+'</p></section>').join('');
    return '<!doctype html><html><head></head><body>'+sections+'</body></html>';
  }
  if(system.includes('[REVISE]')) return '<!doctype html><html><head></head><body>'+data.section+'</body></html>';
  if(system.includes('[GENERATE BATCH]')){
    let html=mockDeck({title:data.title,slides:data.pages},system.includes('[CREATIVE]')?'creative':'professional',data.style);
    return html.replace(/data-slide-id="slide-(\d+)"/g,(_,n)=>'data-slide-id="'+data.pages[Number(n)-1].anchor+'"');
  }
  return mockDeck(data.plan,system.includes('[CREATIVE]')?'creative':'professional',data.style);
 }
}
