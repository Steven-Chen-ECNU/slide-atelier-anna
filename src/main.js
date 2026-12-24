import './style.css';
import './quality.css';
import {AnnaTransport,connectAnna,Store} from './platform.js';
import {MockTransport,mockDeck} from './mock.js';
import {outline,styleChoices,previewStyles,generate,revise} from './engines.js';
import {Player,exportHTML,sanitizeDeck} from './player.js';
import {Repository} from './repository.js';
import {professional,getFrontIndex} from './resources.js';
const app=document.querySelector('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={view:'home',brief:{text:'',pages:8,language:'中文',mode:'auto',audience:'',attachment:''},plan:null,styles:[],style:null,deck:null,page:0,busy:'',error:'',notice:'',connected:false,local:true};
let transport,repo,players=[],mainPlayer,run=0;
function generationKey(){return JSON.stringify([state.plan?.engine,state.style,state.brief,state.plan]);}
const icon=(name)=>({spark:'✦',arrow:'→',back:'←',plus:'＋',download:'↓',play:'▶',check:'✓',folder:'▤'}[name]||name);
function destroy(){players.forEach(p=>p.destroy());players=[];mainPlayer=null;}
function mount(el,html,cb){const p=new Player(el,html,cb);players.push(p);return p;}
function button(label,action,cls='primary',extra=''){return '<button class="'+cls+'" data-action="'+action+'" '+extra+'>'+label+'</button>';}
function header(){return '<header class="top"><div class="brand"><span class="mark"><i></i><i></i><i></i></span><span>Slide Atelier<small>AI PRESENTATION STUDIO</small></span></div><nav>'+button('工作台','home','nav '+(state.view!=='history'?'selected':''))+button('我的作品','history','nav '+(state.view==='history'?'selected':''))+'</nav><div class="status"><span class="dot"></span>'+ (state.local?'本地演示模式':'Anna 已连接')+'</div></header>';}
function shell(content){app.innerHTML=header()+'<main>'+ (state.error?'<div class="alert" role="alert">'+esc(state.error)+'</div>':'')+(state.notice?'<div class="notice" role="status">'+esc(state.notice)+'</div>':'')+content+'</main>'+(state.busy?'<div class="busy" role="status"><div class="busybox"><span class="spinner"></span><strong>'+esc(state.busy)+'</strong><p>正在处理，请稍候。模型调用可能消耗 Anna 额度。</p>'+button('取消等待','cancel','secondary')+'</div></div>':'');}
function steps(n){return '<div class="steps">'+['需求输入','编辑大纲','选择风格','生成与预览'].map((s,i)=>'<span class="'+(i<=n?'on':'')+'"><b>'+(i<n?'✓':i+1)+'</b>'+s+'</span>').join('')+'</div>';}
function render(){
 destroy();
 if(state.view==='home'){
  const b=state.brief;
  shell('<section class="hero"><div class="eyebrow"><span class="line"></span> PRESENTATION WORKSPACE</div><h1>从想法到精彩演示</h1><p>描述你的主题，选择创作方式。让 AI 帮你规划内容与设计。</p></section>'+steps(0)+
  '<div class="homegrid"><section class="panel inputpanel"><div class="sectionhead"><div><span class="eyebrow">01 / BRIEF</span><h2>你的演示需求</h2></div><span class="tag">新建作品</span></div><label for="brief">主题与内容</label><textarea id="brief" placeholder="例如，制作一份面向管理层的年度经营总结，展示营收趋势、业务进展和下一年计划……">'+esc(b.text)+'</textarea><div class="uploadrow"><label class="upload">＋ 添加参考文本<input type="file" id="attachment" accept=".txt,.md,.csv"></label><span id="filename">'+esc(b.attachmentName||'TXT / Markdown / CSV')+'</span></div>'+
  '<label>生成模式</label><div class="modes">'+[['auto','智能推荐','由 AI 判断场景'],['professional','专业模式','数据与知识表达'],['creative','创意模式','视觉与品牌叙事']].map(([v,t,d])=>'<button class="mode '+(b.mode===v?'chosen':'')+'" data-mode="'+v+'"><strong>'+t+'</strong><small>'+d+'</small></button>').join('')+'</div>'+
  '<div class="fields"><label>页数<input id="pages" type="number" min="1" max="40" value="'+esc(b.pages)+'"></label><label>语言<select id="lang">'+['中文','English','日本語'].map(l=>'<option '+(l===b.language?'selected':'')+'>'+l+'</option>').join('')+'</select></label></div><div class="actions"><span class="muted">'+(state.local?'离线模拟 · 不消耗额度':'使用 Anna AI · 将消耗额度')+'</span>'+button('手动编排','manual','secondary')+button('生成大纲 '+icon('arrow'),'outline')+'</div></section>'+
  '<aside class="showcase"><div class="showtop"><span>ATELIER / 01</span><span>16:9</span></div><div class="artwork"><div class="orb orb1"></div><div class="orb orb2"></div><div class="orb orb3"></div><div class="arttype">Ideas<br>in motion<span>— A presentation studio</span></div></div><div class="showfoot"><strong>两种独立创作引擎</strong><p>专业模式组织复杂信息，创意模式探索视觉风格。每一页均可自由构图。</p></div></aside></div>');
  document.querySelector('#brief').oninput=e=>b.text=e.target.value;
  document.querySelector('#pages').oninput=e=>b.pages=Number(e.target.value);
  document.querySelector('#lang').onchange=e=>b.language=e.target.value;
  document.querySelector('#attachment').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>100000){state.error='参考文本不能超过 100 KB';render();return;}b.attachment=await f.text();b.attachmentName=f.name;document.querySelector('#filename').textContent=f.name;};
  const row=document.querySelector('.uploadrow');
  const importer=document.createElement('label');importer.className='upload';importer.textContent='导入 HTML';
  const input=document.createElement('input');input.type='file';input.accept='.html,.htm';input.id='import-html';importer.append(input);row.append(importer);
  input.onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try{
      if(f.size>10000000)throw new Error('HTML 不能超过 10 MB');
      const html=await f.text(),deck=sanitizeDeck(html);
      if(!deck.count)throw new Error('没有找到幻灯片');
      const engine=b.mode==='creative'?'creative':'professional';
      const pages=[...deck.wrapper.querySelectorAll('[data-player-page]')];
      state.deck={id:crypto.randomUUID(),engine,style:engine==='creative'?'biennale-yellow':'canvas',html,brief:{...b},plan:{title:f.name.replace(/\.html?$/i,''),slides:pages.map((p,i)=>({id:'slide-'+(i+1),title:p.querySelector('h1,h2,h3')?.textContent||'第 '+(i+1)+' 页',points:[]}))}};
      state.page=0;state.view='editor';state.notice='HTML 已导入，请保存以加入作品库。';render();
    }catch(err){fail(err);}
  };
 } else if(state.view==='outline'){
  shell(steps(1)+'<section class="panel wide"><div class="sectionhead"><div><span class="eyebrow">02 / OUTLINE</span><h2>编辑演示大纲</h2></div><span class="tag">'+(state.plan.engine==='professional'?'专业模式':'创意模式')+'</span></div><p class="muted">'+esc(state.plan.reason)+'</p><label>作品标题<input id="title" value="'+esc(state.plan.title)+'"></label><div class="outline-list">'+state.plan.slides.map((s,i)=>'<div class="outline-row"><span class="number">'+String(i+1).padStart(2,'0')+'</span><div><input data-title="'+i+'" value="'+esc(s.title)+'"><textarea data-points="'+i+'">'+esc(s.points.join('\n'))+'</textarea></div><div class="rowtools">'+button('↑','up','secondary','data-i="'+i+'"')+button('↓','down','secondary','data-i="'+i+'"')+button('删除','remove','secondary','data-i="'+i+'"')+'</div></div>').join('')+'</div>'+button('＋ 添加页面','add','secondary')+'<div class="actions">'+button('返回','home','secondary')+button('生成风格预览 →','styles')+'</div></section>');
  document.querySelector('[data-action="styles"]').insertAdjacentHTML('beforebegin',button('指定风格','manualStyles','secondary'));
  document.querySelector('#title').oninput=e=>state.plan.title=e.target.value;
  document.querySelectorAll('[data-title]').forEach(e=>e.oninput=()=>state.plan.slides[+e.dataset.title].title=e.value);
  document.querySelectorAll('[data-points]').forEach(e=>e.oninput=()=>state.plan.slides[+e.dataset.points].points=e.value.split('\n').filter(Boolean));
 } else if(state.view==='styles'){
  shell(steps(2)+'<section class="panel wide"><span class="eyebrow">03 / ART DIRECTION</span><h2>选择视觉风格</h2><p class="muted">预览使用当前大纲的真实标题和内容。</p><div class="stylegrid">'+state.styles.map((s,i)=>'<button class="stylecard '+(state.style===s.id?'chosen':'')+'" data-style="'+i+'"><div class="previewhost" id="preview'+i+'"></div><strong>'+esc(s.label)+'</strong><small>'+(state.style===s.id?'已选择':'选择此风格')+'</small></button>').join('')+'</div><div class="actions">'+button('返回大纲','outlineBack','secondary')+button('生成完整演示 →','generate','primary',state.style?'':'disabled')+'</div></section>');
  state.styles.forEach((s,i)=>{if(s.html)mount(document.querySelector('#preview'+i),s.html);else document.querySelector('#preview'+i).textContent='风格规范 · '+s.label;});
  if(state.checkpoint?.key===generationKey()){
    document.querySelector('[data-action="generate"]').textContent='继续生成 · 已完成 '+state.checkpoint.data.next+' 页 →';
  }
 } else if(state.view==='editor'){
  const d=state.deck;
  shell(steps(3)+'<section class="panel wide editor"><div class="sectionhead"><div><span class="eyebrow">04 / PRESENTATION</span><h2>'+esc(d.plan.title)+'</h2></div><span class="tag">'+(d.engine==='professional'?'专业模式':'创意模式')+'</span></div><div id="stage" class="stagehost"></div><div class="playbar">'+button('←','prev','secondary')+'<span id="counter"></span>'+button('→','next','secondary')+'<span class="spacer"></span>'+button('▶ 演示','present','secondary')+button('↓ HTML','download','secondary')+button('保存','save','secondary')+'</div><div id="qa" class="qa"></div><label for="instruction">修改当前页</label><div class="revise"><input id="instruction" placeholder="例如，减少文字，突出关键数字"><button class="primary" data-action="revise">AI 修改</button></div><div class="actions">'+button('新建作品','home','secondary')+button('我的作品','history','secondary')+'</div></section>');
  mainPlayer=mount(document.querySelector('#stage'),d.html,(i,n)=>{state.page=i;document.querySelector('#counter').textContent=(i+1)+' / '+n;});mainPlayer.go(state.page);
  document.querySelector('[data-action="download"]').insertAdjacentHTML('afterend',button('↓ PDF','pdf','secondary')+button('↓ PPTX · 图片','pptx','secondary'));
  showQA();
  const qa=document.querySelector('#qa');
  qa.insertAdjacentHTML('afterend','<div class="quality-panel">'+button('检查全篇排版','quality','secondary')+
    (state.quality?.html===d.html ? '<div class="quality-results">'+
      (state.quality.results.some(r=>r.issues.length) ? state.quality.results.filter(r=>r.issues.length).map(r=>
        '<p>'+button('第 '+(r.page+1)+' 页','qualityJump','secondary','data-i="'+r.page+'"')+' '+esc(r.issues.join('，'))+'</p>').join('') : '未发现明显问题。请人工核对视觉与事实。')+'</div>' : '')+'</div>');
  const calls=transport.calls||[], known=calls.filter(c=>Number.isFinite(c.quota));
  const details=document.createElement('details');details.className='usage';
  const summary=document.createElement('summary');summary.textContent='本次会话用量 · '+calls.length+' 次调用'+(known.length?' · '+known.reduce((s,c)=>s+c.quota,0).toFixed(2)+' CU':' · 额度未返回');
  const list=document.createElement('pre');list.textContent=JSON.stringify(calls,null,2);
  details.append(summary,list);document.querySelector('.editor').append(details);
  if(d.previousHTML){
    document.querySelector('.playbar').insertAdjacentHTML('beforeend',button('撤销修改','undo','secondary'));
  }
 } else if(state.view==='history'){
  shell('<section class="panel wide"><span class="eyebrow">LIBRARY</span><h2>我的作品</h2><div id="library">正在加载…</div><div class="actions">'+button('＋ 新建作品','home')+'</div></section>');
  repo.list().then(items=>{if(state.view!=='history')return;document.querySelector('#library').innerHTML=items.length?items.map(d=>'<div class="libraryrow"><div><strong>'+esc(d.plan.title)+'</strong><small>'+esc(new Date(d.updated).toLocaleString())+' · '+esc(d.engine)+'</small></div>'+button('打开','open','secondary','data-id="'+esc(d.id)+'"')+'</div>').join(''):'<p class="muted">还没有保存的作品。</p>';}).catch(fail);
 }
}
function showQA(){if(!mainPlayer)return;const issues=mainPlayer.inspect();document.querySelector('#qa').textContent=issues.length?'当前页检查 · '+issues.join('，'):'当前页基础检查通过。请人工核对视觉与事实。';}
function fail(e){state.error=e?.message||String(e);state.busy='';render();}
async function task(label,fn){const id=++run;state.busy=label;state.error='';state.notice='';render();try{const apply=await fn();if(id!==run)return;state.busy='';if(apply)await apply();render();}catch(e){if(id===run)fail(e);}}
async function persist(){await repo.save(state.deck);state.notice='作品已保存';}
async function action(a,el){
 state.error='';state.notice='';
 if(a==='cancel'){run++;state.busy='';state.notice='已停止等待。已发出的请求可能仍计入额度。';render();return;}
 if(state.busy)return;
 if(a==='home'||a==='history'){state.view=a;render();return;}
 if(a==='outline'){
  if(!state.brief.text.trim()||state.brief.pages<1||state.brief.pages>40){state.error='请填写需求并设置 1–40 页。';render();return;}
  return task('规划大纲与推荐模式',async()=>{const p=await outline(transport,state.brief,state.brief.mode);return ()=>{state.plan=p;state.view='outline';};});
 }
 if(a==='manual'){
  if(!state.brief.text.trim()){state.error='请先填写需求。';render();return;}
  const n=Math.max(1,Math.min(40,state.brief.pages||8));
  state.plan={title:state.brief.text.split('\n')[0].slice(0,50),engine:state.brief.mode==='creative'?'creative':'professional',reason:'手动编排，可直接编辑各页内容。',slides:Array.from({length:n},(_,i)=>({id:'slide-'+(i+1),title:i===0?'开场':'第 '+(i+1)+' 页',points:[]}))};
  state.view='outline';render();return;
 }
 if(a==='outlineBack'){state.view='outline';render();return;}
 if(a==='manualStyles')return task('加载风格目录',async()=>{
  const styles=state.plan.engine==='creative'?(await getFrontIndex()).map(x=>({id:x.slug,label:x.name})):professional;
  return ()=>{state.styles=styles;state.style=null;state.view='styles';};
 });
 if(['up','down','remove','add'].includes(a)){
  const list=state.plan.slides,i=+el.dataset.i;
  if(a==='add'&&list.length<40)list.push({id:crypto.randomUUID(),title:'新页面',points:[]});
  if(a==='remove'&&list.length>1)list.splice(i,1);
  if(a==='up'&&i>0)[list[i],list[i-1]]=[list[i-1],list[i]];
  if(a==='down'&&i<list.length-1)[list[i],list[i+1]]=[list[i+1],list[i]];
  render();return;
 }
 if(a==='styles')return task('探索风格并生成预览',async()=>{
  const choices=await styleChoices(transport,state.plan.engine,state.brief,state.plan);
  const styles=state.plan.engine==='professional'
   ? choices.map((c,i)=>({...c,html:mockDeck({title:state.plan.title,slides:[state.plan.slides[0]]},'professional','x'.repeat(i))}))
   : await previewStyles(transport,state.plan.engine,choices,state.brief,state.plan);
  return ()=>{state.styles=styles;state.style=null;state.view='styles';};
 });
 if(a==='generate'&&state.style)return task('生成完整 HTML 演示',async()=>{
  const generation=run,key=generationKey();
  const html=await generate(transport,{engine:state.plan.engine,style:state.style,brief:state.brief,plan:state.plan,
    shouldContinue:()=>run===generation,
    checkpoint:state.checkpoint?.key===key?state.checkpoint.data:null,
    onCheckpoint:data=>{
      if(run!==generation)return;
      state.checkpoint={key,data};
      const label=document.querySelector('.busybox strong');if(label)label.textContent='生成演示 · '+data.next+' / '+state.plan.slides.length+' 页';
    }
  });
  return async()=>{state.checkpoint=null;state.deck={id:crypto.randomUUID(),engine:state.plan.engine,style:state.style,plan:structuredClone(state.plan),brief:structuredClone(state.brief),html};state.page=0;state.view='editor';try{await persist();}catch(e){state.error='自动保存失败 · '+e.message;}};
 });
 if(a==='open')return task('打开作品',async()=>{const d=await repo.load(el.dataset.id);return ()=>{state.deck=d;state.page=0;state.view='editor';};});
 if(a==='prev'||a==='next'){mainPlayer?.go(state.page+(a==='next'?1:-1));showQA();return;}
 if(a==='quality'){
  const html=state.deck.html;
  return task('检查全篇排版 · 本地运行',async()=>{
   const token=run,{inspectDeck}=await import('./quality.js');
   const results=await inspectDeck(html,()=>run===token);
   return ()=>{state.quality={html,results};state.notice='排版检查完成，未调用模型。';};
  });
 }
 if(a==='qualityJump'){mainPlayer?.go(+el.dataset.i);showQA();return;}
 if(a==='undo'&&state.deck?.previousHTML){
  const d=state.deck;d.html=d.previousHTML;delete d.previousHTML;state.notice='已恢复修改前版本';
  return task('保存恢复版本',async()=>{await repo.save(d);return ()=>{state.notice='已恢复修改前版本';};});
 }
 if(a==='present'){try{await document.querySelector('#stage').requestFullscreen();}catch{state.notice='宿主未允许全屏，可在当前窗口播放。';render();}return;}
 if(a==='download'){
  const blob=new Blob([exportHTML(state.deck.html)],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=state.deck.plan.title.replace(/[\\/:*?"<>|]/g,'_').slice(0,70)+'.html';link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);return;
 }
 if(a==='pdf'||a==='pptx'){
  const d=state.deck;
  return task('准备导出 '+a.toUpperCase(),async()=>{
    const token=run;
    const {exportDocument,downloadBlob}=await import('./export-formats.js');
    const blob=await exportDocument(d.html,a,{shouldContinue:()=>run===token,onProgress:(i,n)=>{
      const label=document.querySelector('.busybox strong');if(label)label.textContent='导出 '+a.toUpperCase()+' · '+i+' / '+n;
    }});
    return ()=>{downloadBlob(blob,d.plan.title.replace(/[\\/:*?"<>|]/g,'_').slice(0,70)+'.'+a);state.notice='导出文件已生成';};
  });
 }
 if(a==='save')return task('保存作品',async()=>{await persist();return ()=>{};});
 if(a==='revise'){
  const instruction=document.querySelector('#instruction').value.trim();if(!instruction)return;
  const d=state.deck,pageId='slide-'+(state.page+1);
  const checked=state.quality?.html===d.html?state.quality.results[state.page]?.issues||[]:[];
  const issues=[...new Set([...mainPlayer.inspect(),...checked])];
  const page=mainPlayer.pages[state.page];let background='';
  for(let e=page;e && e!==mainPlayer.stage;e=e.parentElement){
    const c=getComputedStyle(e);if(c.backgroundColor!=='rgba(0, 0, 0, 0)' && c.backgroundColor!=='transparent'){background=c.backgroundColor;break;}
  }
  const appearance={background,color:getComputedStyle(page).color};
  return task('修改当前页',async()=>{const html=await revise(transport,{...d,pageId,instruction,issues,appearance});return async()=>{d.previousHTML=d.html;d.html=html;try{await persist();}catch(e){state.error='保存失败 · '+e.message;}};});
 }
}
app.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el)return;
 if(el.dataset.mode){state.brief.mode=el.dataset.mode;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('chosen',b===el));return;}
 if(el.dataset.style!==undefined){state.style=state.styles[+el.dataset.style].id;document.querySelectorAll('[data-style]').forEach(b=>b.classList.toggle('chosen',b===el));document.querySelector('[data-action="generate"]').disabled=false;return;}
 if(el.dataset.action)action(el.dataset.action,el).catch(fail);
});
document.addEventListener('keydown',e=>{if(state.view!=='editor'||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();mainPlayer?.go(state.page+(e.key==='ArrowRight'?1:-1));showQA();}});
async function init(){
 try{
  const embedded=new URLSearchParams(location.search).has('wid');
  let anna=null;if(embedded){anna=await connectAnna();state.local=false;state.connected=true;}
  transport=anna?new AnnaTransport(anna):new MockTransport();repo=new Repository(new Store(anna));render();
 }catch(e){app.innerHTML='<main><h1>Anna 连接失败</h1><p>'+esc(e.message)+'</p><p>请从 Anna 应用窗口重新打开。</p></main>';}
}
init();
