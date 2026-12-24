// Small, local style studies used for selection. Final slides remain AI-authored.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const professional={
 canvas:{bg:'#0a0e1a',ink:'#f5f5f7',accent:'#5ac8fa',layout:'canvas'},
 swiss:{bg:'#fafaf8',ink:'#0a0a0a',accent:'#002fa7',layout:'swiss'},
 editorial:{bg:'#f1efea',ink:'#0a0a0b',accent:'#81796d',layout:'editorial'},
 guizang:{bg:'#f1f3f5',ink:'#0a1f3d',accent:'#315a91',layout:'ink'}
};
function creativePalette(markdown){
 const line=markdown?.match(/Palette:[^\n]*/i)?.[0]||'';
 const colors=[...line.matchAll(/#[0-9a-f]{6}\b/gi)].map(m=>m[0]);
 const named=(names)=>line.match(new RegExp('(?:'+names+')\\s*#([0-9a-f]{6})','i'))?.[1];
 const bg=named('bg|paper|background|dark-void|black')||colors[0]?.slice(1)||'e9e5db';
 const ink=named('ink|text|white|offwhite')||colors[1]?.slice(1)||'17233d';
 const accent=named('primary|accent|sun|neon-cyan|yellow|blue')||colors[2]?.slice(1)||'d97757';
 return {bg:'#'+bg,ink:'#'+ink,accent:'#'+accent,layout:'creative'};
}
export function styleStudy(choice,plan,preview){
 const p=professional[choice.id]||creativePalette(preview);
 const title=esc(String(plan.title||plan.slides?.[0]?.title||'演示文稿').slice(0,100));
 const subtitle=esc(String(plan.slides?.[0]?.points?.[0]||plan.slides?.[0]?.title||'').slice(0,100));
 const font=p.layout==='editorial'||p.layout==='ink'?'Georgia,"Noto Serif SC","Songti SC",serif':'"Microsoft YaHei",Arial,sans-serif';
 const decoration={
  canvas:'<svg viewBox="0 0 520 520"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="260" cy="260" r="185"/><circle cx="260" cy="260" r="145"/><circle cx="260" cy="260" r="105"/><path d="M50 260h420M260 50v420M110 110l300 300M110 410l300-300"/></g></svg>',
  swiss:'<svg viewBox="0 0 520 520"><path fill="currentColor" d="M40 40h440v120H40zM40 180h140v300H40zM200 180h280v300H200z"/><path d="M200 275h280M200 375h280" stroke="#fff" stroke-width="3"/></svg>',
  editorial:'<svg viewBox="0 0 520 520"><g fill="none" stroke="currentColor" stroke-width="2"><path d="M40 70h440M40 450h440M40 90h200M280 90h200M40 420h440"/><path d="M40 130v260M260 130v260M480 130v260"/></g><text x="44" y="330" font-family="Georgia,serif" font-size="190" fill="currentColor">Aa</text></svg>',
  ink:'<svg viewBox="0 0 520 520"><g fill="none" stroke="currentColor" stroke-width="2"><path d="M50 80h420v360H50zM50 170h420M50 260h420M50 350h420M190 80v360M330 80v360"/></g><circle cx="330" cy="260" r="70" fill="currentColor" opacity=".35"/></svg>',
  creative:'<svg viewBox="0 0 520 520"><circle cx="300" cy="220" r="165" fill="currentColor" opacity=".8"/><path d="M45 410L410 45M95 465L465 95" stroke="currentColor" stroke-width="3"/><circle cx="300" cy="220" r="190" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
 }[p.layout];
 const css=`*{box-sizing:border-box} .study{position:relative;width:1920px;height:1080px;overflow:hidden;background:${p.bg};color:${p.ink};font-family:${font};padding:120px 130px} .study .kicker{font:500 24px/1.2 monospace;letter-spacing:4px;color:${p.accent}} .study h1{position:relative;z-index:1;font-size:110px;line-height:1.13;letter-spacing:-.035em;margin:90px 0 36px;max-width:1080px;overflow-wrap:anywhere} .study p{position:relative;z-index:1;font-size:36px;line-height:1.45;max-width:980px;margin:0} .study .art{position:absolute;right:90px;top:235px;width:550px;color:${p.accent};opacity:.75} .study .rule{height:3px;background:${p.accent};width:180px;margin:32px 0} .study .folio{position:absolute;left:130px;bottom:72px;font:24px monospace;letter-spacing:3px;color:${p.accent}} .study.editorial h1,.study.ink h1{max-width:1450px;margin-top:145px} .study.editorial .art,.study.ink .art{width:260px;top:auto;bottom:80px;opacity:.45} .study.swiss h1{font-weight:900} .study.creative .art{opacity:.8}`;
 const klass=p.layout;
 return {...choice,previewKind:'study',html:'<!doctype html><html><head><style>'+css+'</style></head><body><section class="study '+klass+'" data-slide-id="slide-1"><div class="kicker">01 / '+esc(plan.title).slice(0,30)+'</div><div class="art">'+decoration+'</div><h1>'+title+'</h1><div class="rule"></div><p>'+subtitle+'</p><div class="folio">01 / '+String(plan.slides?.length||1).padStart(2,'0')+'</div></section></body></html>'};
}
