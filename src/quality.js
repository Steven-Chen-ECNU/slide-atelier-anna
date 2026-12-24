import {Player} from './player.js';

const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const area=r=>Math.max(0,r.right-r.left)*Math.max(0,r.bottom-r.top);
function intersection(a,b){
  return {left:Math.max(a.left,b.left),right:Math.min(a.right,b.right),
    top:Math.max(a.top,b.top),bottom:Math.min(a.bottom,b.bottom)};
}

// Inspect at the design resolution, independently of the editor viewport.
export async function inspectDeck(html,shouldContinue=()=>true){
  const host=document.createElement('div');
  host.style.cssText='position:fixed;left:-24000px;top:0;width:1920px;height:1080px;pointer-events:none';
  document.body.append(host);
  let player;
  try{
    player=new Player(host,html);
    const freeze=document.createElement('style');
    freeze.textContent='*,*::before,*::after{animation-duration:.001ms!important;animation-delay:0s!important;transition:none!important}';
    player.root.append(freeze);
    await document.fonts.ready;
    const results=[];
    for(let i=0;i<player.count;i++){
      if(!shouldContinue())throw new Error('检查已取消');
      player.go(i);
      await frame();await frame();
      const page=player.pages[i],issues=player.inspect(),bounds=player.stage.getBoundingClientRect();
      const walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
      const runs=[];
      while(walker.nextNode() && runs.length<180){
        const node=walker.currentNode,el=node.parentElement;
        if(!el || !node.textContent.trim() || el.closest('svg,style,script') ||
          !el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
        const range=document.createRange();range.selectNodeContents(node);
        const rects=[...range.getClientRects()].filter(r=>area(r)>4);
        if(!rects.length)continue;
        let clip={left:bounds.left,right:bounds.right,top:bounds.top,bottom:bounds.bottom};
        for(let p=el;p&&p!==player.stage;p=p.parentElement){
          const c=getComputedStyle(p),r=p.getBoundingClientRect();
          if(/hidden|clip|auto|scroll/.test(c.overflowX))clip={...clip,left:Math.max(clip.left,r.left),right:Math.min(clip.right,r.right)};
          if(/hidden|clip|auto|scroll/.test(c.overflowY))clip={...clip,top:Math.max(clip.top,r.top),bottom:Math.min(clip.bottom,r.bottom)};
        }
        if(rects.some(r=>area(intersection(r,clip))<area(r)*.92))issues.push('文字可能被裁切');
        runs.push({el,rects});
      }
      let overlaps=0;
      for(let a=0;a<runs.length;a++)for(let b=a+1;b<runs.length;b++){
        const x=runs[a],y=runs[b];
        if(x.el===y.el || x.el.contains(y.el) || y.el.contains(x.el))continue;
        // Font bounding boxes include ascenders and descenders. Require a
        // substantial intersection to avoid flagging adjacent display text.
        if(x.rects.some(r=>y.rects.some(s=>area(intersection(r,s))>Math.min(area(r),area(s))*.7)))overlaps++;
      }
      if(overlaps)issues.push('文字可能重叠 · '+overlaps+' 处');
      results.push({page:i,issues:[...new Set(issues)]});
    }
    return results;
  }finally{player?.destroy();host.remove();}
}
