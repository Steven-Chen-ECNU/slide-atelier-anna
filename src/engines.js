import {parseJSON} from './platform.js';
import {professional,getProfessional,getFrontBase,getFrontIndex,getFrontPreview,getFrontDesign} from './resources.js';
export const ENGINES=['professional','creative'];
const routeRules='professional 适合商业、学术、技术、数据和工作总结。creative 适合发布会、艺术、品牌和视觉演讲。综合目的、受众、密度、数据、视觉和指定风格判断。';
const msg=(system,user)=>[{role:'system',content:system},{role:'user',content:user}];
export async function outline(llm,brief,mode='auto'){
  const prompt='[OUTLINE] 你是演示策划。'+routeRules+' 手动模式优先。返回 JSON 对象 {"engine":"professional|creative","reason":"中文理由","title":"标题","slides":[{"title":"页标题","points":["事实或论点"],"visual":"视觉建议"}]}。忠实使用提供的信息，缺数据标记未知。指定页数必须满足。';
  const r=parseJSON(await llm.complete(msg(prompt,JSON.stringify({brief,mode})),4096));
  if(!Array.isArray(r.slides)||!r.slides.length||r.slides.length>40) throw new Error('大纲页数无效');
  if(r.slides.length!==Number(brief.pages)) throw new Error('大纲页数与要求不符，请重新生成或手动编排');
  if(r.slides.some(s=>!s || typeof s.title!=='string')) throw new Error('大纲页面格式无效');
  return {title:String(r.title||'演示文稿'),engine:ENGINES.includes(mode)?mode:ENGINES.includes(r.engine)?r.engine:'professional',reason:String(r.reason||'默认专业模式'),slides:r.slides.map((s,i)=>({...s,id:'slide-'+(i+1),points:Array.isArray(s.points)?s.points.map(String):[]}))};
}
export async function styleChoices(llm,engine,brief,plan){
  if(engine==='professional') return professional.map(x=>({id:x.id,label:x.label}));
  const index=await getFrontIndex();
  const compact=index.map(({slug,name,tagline,mood,best_for})=>({slug,name,tagline,mood,best_for}));
  const r=parseJSON(await llm.complete(msg('[SHORTLIST] 根据用户内容选择三种差异明显的风格，只输出 JSON {"ids":["slug","slug","slug"]}。只从给定索引选择。',JSON.stringify({brief,plan,index:compact})),1000));
  const ids=[...new Set([...(Array.isArray(r.ids)?r.ids:[]),...index.map(x=>x.slug)])].filter(id=>index.some(x=>x.slug===id)).slice(0,3);
  return ids.map(id=>({id,label:index.find(x=>x.slug===id).name}));
}
export async function previewStyles(llm,engine,choices,brief,plan){
  const specs=engine==='creative'?await Promise.all(choices.map(async c=>({...c,...await getFrontPreview(c.id)}))):await Promise.all(choices.map(async c=>({...c,preview:(await getProfessional(c.id)).main})));
  const system='[PREVIEWS] 为每个候选风格制作真实内容的首屏视觉预览。依据各自规范自由构图，风格之间明显不同。返回一个完整 HTML 文档，每个候选用一个 section，data-style-preview 属性等于候选 id。画布 1920×1080，CSS 用对应属性限定作用域，使用内联 SVG。只输出 HTML，精简代码。';
  const html=extractHTML(await llm.complete(msg(system,JSON.stringify({brief,title:plan.title,first:plan.slides[0],specs})),4096));
  const t=document.createElement('template');t.innerHTML=html;
  const styles=[...t.content.querySelectorAll('style')].map(s=>s.outerHTML).join('');
  return choices.map(c=>{
    const p=[...t.content.querySelectorAll('[data-style-preview]')].find(x=>x.getAttribute('data-style-preview')===c.id);
    if(!p)throw new Error('缺少风格预览 '+c.id);
    const section=p.cloneNode(true);section.setAttribute('data-slide-id','slide-1');
    return {...c,html:'<!doctype html><html><head>'+styles+'</head><body>'+section.outerHTML+'</body></html>'};
  });
}
const contract='生成完整独立 HTML 演示文档，包含内联 CSS 和 SVG。自由构图，每页使用 data-slide-id="slide-N" 标识以便编辑，可自行决定所有视觉布局、图表和动画。画布 1920×1080，整体缩放。确保中文字体回退、足够留白、可读字号、内容完整、无重叠。禁止占位图、虚构数据和外部网络依赖。用原生图形、图表、排版或用户已提供的资源。脚本可省略，播放由宿主管理。输出从 <!doctype html> 到 </html> 的正文，勿输出解释。';
export async function enginePrompt(engine,style){
  if(engine==='professional'){
    const s=await getProfessional(style||'canvas');
    return '[PROFESSIONAL] 你执行 Open Design 的专业幻灯片工作流。先规划叙事和视觉节奏，按选中的规范设计，再检查层级、图表、留白和内容。\n'+s.main+'\n'+s.refs.join('\n')+'\n参考示例（仅借鉴构图，替换内容）\n'+s.example+'\n'+contract;
  }
  const base=await getFrontBase();
  const d=await getFrontDesign(style);
  return '[CREATIVE] 你执行 Frontend Slides 独立创意工作流。遵循选定风格，逐页自由构图，规划动效、揭示顺序和视觉节奏。检查固定画布、信息密度及元素边界。\n'+base.join('\n')+'\n选定风格 '+d.item.name+'\n'+d.design+'\n'+contract;
}
export function extractHTML(s){
  const t=s.replace(/^\s*```(?:html)?\s*/i,'').replace(/\s*```\s*$/,'').trim();
  const start=t.search(/<!doctype\s+html|<html[\s>]/i), end=t.lastIndexOf('</html>');
  if(start<0||end<0) throw new Error('HTML 未完整生成，请减少页数后重试');
  return t.slice(start,end+7);
}
export async function generate(llm,{engine,style,brief,plan,shouldContinue=()=>true,checkpoint=null,onCheckpoint=()=>{}}){
  const system=await enginePrompt(engine,style)+'\n正文须留在画布内，底部预留至少 80px 给页脚。检查每个容器的内容高度，避免文字和图表互相遮挡。';
  // Provider output limits vary. Keep a single visual direction across small
  // batches and preserve the original free-form HTML for each slide.
  const output=document.createElement('template');
  let sharedCSS='',baseCSS='',repairs=0;
  let next=0;
  if(checkpoint && Number.isInteger(checkpoint.next) && checkpoint.next>0 && checkpoint.next<=plan.slides.length){
    output.innerHTML=checkpoint.markup;
    sharedCSS=checkpoint.sharedCSS||'';baseCSS=checkpoint.baseCSS||'';
    repairs=checkpoint.repairs||0;next=checkpoint.next;
  }
  async function batch(start,end){
    if(!shouldContinue()) throw new Error('生成已取消');
    const instruction='\n[GENERATE BATCH] 本次只生成指定页。返回完整 HTML 文档，所有页面根节点必须带指定 data-slide-id。保持统一的全篇叙事和自由构图。首批定义全局视觉规范和 CSS，后续复用给定 CSS，新增规则必须限定在本批页面 ID 内。省略不必要的重复代码，保留精细图形和排版。不要使用脚本。';
    let raw;
    try {
      raw=await llm.complete(msg(system+instruction,JSON.stringify({brief,title:plan.title,outline:plan.slides,style,sharedCSS,pages:plan.slides.slice(start,end).map((p,i)=>({...p,anchor:'slide-'+(start+i+1)}))})),6144);
    } catch(e){
      if(end-start>1 && /截断/.test(e.message)){const mid=start+Math.ceil((end-start)/2);await batch(start,mid);await batch(mid,end);return;}
      throw e;
    }
    let html;
    try{html=extractHTML(raw);}catch(e){
      if(end-start>1){const mid=start+Math.ceil((end-start)/2);await batch(start,mid);await batch(mid,end);return;}
      throw e;
    }
    const part=document.createElement('template');part.innerHTML=html;
    let pages=[...part.content.querySelectorAll('[data-slide-id]')];
    if(!pages.length)pages=[...part.content.querySelectorAll('section.slide, .slide, section')].filter((p,_,a)=>!a.some(q=>q!==p&&q.contains(p)));
    const expected=Array.from({length:end-start},(_,i)=>'slide-'+(start+i+1));
    if(pages.length!==expected.length){
      if(end-start>1){const mid=start+Math.ceil((end-start)/2);await batch(start,mid);await batch(mid,end);return;}
      throw new Error('生成页面数量与大纲不一致，请重新生成本页');
    }
    pages.forEach((p,i)=>{
      const old=p.getAttribute('data-slide-id');
      if(old && old!==expected[i])for(const s of part.content.querySelectorAll('style')){
        s.textContent=s.textContent.replaceAll('data-slide-id="'+old+'"','data-slide-id="'+expected[i]+'"');
      }
      p.setAttribute('data-slide-id',expected[i]);
      if(!p.id)p.id=expected[i];
    });
    part.content.querySelectorAll('script').forEach(n=>n.remove());
    const styles=[...part.content.querySelectorAll('style')];
    let cssText=styles.map(s=>s.textContent).join('\n');
    if(start===0){baseCSS=cssText;sharedCSS=cssText.slice(0,24000);}
    else cssText=baseCSS+'\n'+cssText;
    const missing=[...new Set(pages.flatMap(p=>[p,...p.querySelectorAll('[class]')].flatMap(e=>[...e.classList])))
      ].filter(c=>/^s\d+-[a-z][\w-]*$/i.test(c) && !cssText.includes('.'+c));
    if(missing.length && repairs<2 && shouldContinue()){
      repairs++;
      try{
        const fix=await llm.complete(msg('[STYLE REPAIR] 为给定页面中缺少定义的 CSS 类补全样式。保持原视觉设计、固定画布、文字可读和元素位置。仅输出 <style> 内的 CSS，禁止脚本。',JSON.stringify({missing,sections:pages.map(p=>p.outerHTML).join('\n').slice(0,20000),reference:sharedCSS.slice(0,10000)})),2048);
        const match=fix.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
        if(match)cssText+='\n'+match[1];
      }catch(e){console.warn('Optional style repair failed',e.message);}
    }
    if(!shouldContinue())throw new Error('生成已取消');
    styles.forEach(s=>s.remove());
    part.content.querySelectorAll('meta,title,link').forEach(s=>s.remove());
    const scope=document.createElement('style');
    const local=cssText.replace(/(^|[{},])\s*(?:html|body|:root)(?=[\s.#:{>,]|$)/g,'$1 :scope');
    scope.textContent='@scope ([data-deck-batch="'+start+'"]) {\n'+local+'\n}';
    const wrapper=document.createElement('div');wrapper.className='deck-batch';wrapper.dataset.deckBatch=String(start);
    wrapper.append(part.content);
    output.content.append(scope,wrapper);
    next=end;
    onCheckpoint({next,markup:output.innerHTML,sharedCSS,baseCSS,repairs});
  }
  while(next<plan.slides.length)await batch(next,Math.min(next+3,plan.slides.length));
  return '<!doctype html><html><head><meta charset="utf-8"></head><body>'+output.innerHTML+'</body></html>';
}
export async function revise(llm,{engine,style,html,pageId,instruction,issues=[],appearance}){
  const t=document.createElement('template');t.innerHTML=html;
  const target=[...t.content.querySelectorAll('[data-slide-id]')].find(p=>p.getAttribute('data-slide-id')===pageId);
  if(!target)throw new Error('无法定位当前页');
  const sharedCSS=[...t.content.querySelectorAll('style')].map(s=>s.textContent).join('\n').slice(0,24000);
  const system=await enginePrompt(engine,style);
  const raw=await llm.complete(msg(system+'\n[REVISE] 只重做指定页，输出完整 HTML 文档，内含一个带指定 id 和 data-slide-id 的 section 和该页全部 CSS。保留原有背景色、文字色、尺寸和视觉风格，除非用户明确要求更改。确保所有使用的类都有定义，保留事实和精细图形。正文须留在画布内，底部预留至少 80px 给页脚，避免文字和图表互相遮挡。无需输出其他页。',JSON.stringify({pageId,instruction,issues,appearance,section:target.outerHTML,sharedCSS})),6144);
  const p=document.createElement('template');p.innerHTML=extractHTML(raw);
  const replacement=p.content.querySelector('[data-slide-id]');
  if(!replacement || replacement.getAttribute('data-slide-id')!==pageId)throw new Error('修改结果页码无效');
  if(!replacement.id)replacement.id=pageId;
  if(appearance && !/背景|底色|配色|颜色|background|palette|colou?r/i.test(instruction)){
    if(appearance.background)replacement.style.setProperty('background-color',appearance.background,'important');
    if(appearance.color)replacement.style.setProperty('color',appearance.color,'important');
  }
  p.content.querySelectorAll('script').forEach(s=>s.remove());
  const styles=[...p.content.querySelectorAll('style')].map(s=>s.textContent).join('\n');
  const local=styles.replace(/(^|[{},])\s*(?:html|body|:root)(?=[\s.#:{>,]|$)/g,'$1 :scope');
  const scope=document.createElement('style');scope.textContent='@scope ([data-slide-id="'+pageId.replace(/[^a-zA-Z0-9_-]/g,'')+'"]) {\n'+local+'\n}';
  replacement.querySelectorAll('style').forEach(s=>s.remove());
  target.replaceWith(replacement.cloneNode(true));t.content.prepend(scope);
  return '<!doctype html><html><head><meta charset="utf-8"></head><body>'+t.innerHTML+'</body></html>';
}
