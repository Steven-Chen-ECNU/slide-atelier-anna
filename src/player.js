import DOMPurify from 'dompurify';
import * as css from 'css-tree';
const allowedAt=new Set(['media','supports','keyframes','-webkit-keyframes','font-face','layer','container','scope']);
const functions=new Set(['var','calc','min','max','clamp','rgb','rgba','hsl','hsla','hwb','lab','lch','oklab','oklch','color','linear-gradient','radial-gradient','conic-gradient','repeating-linear-gradient','repeating-radial-gradient','translate','translatex','translatey','translatez','translate3d','scale','scalex','scaley','scale3d','rotate','rotatex','rotatey','rotatez','skew','matrix','matrix3d','cubic-bezier','steps','blur','brightness','contrast','drop-shadow','saturate','grayscale','hue-rotate','not','is','where','nth-child','nth-of-type','has','repeat','minmax','fit-content','perspective','invert','sepia','opacity','counter','counters','linear','polygon','circle','inset','ellipse']);
export function cleanCSS(input,context='stylesheet'){
  if(!input || /<\/style/i.test(input)) return '';
  try {
    const ast=css.parse(input,{context,parseCustomProperty:true});
    const unsafeValue=value=>{
      let bad=false;
      css.walk(value,n=>{
        if(n.type==='Raw' || (n.type==='Function' && !functions.has(n.name.toLowerCase()))) bad=true;
        if(n.type==='Url' && !/^#[\w-]+$/.test(n.value) && !/^data:font\/(woff2?|ttf|otf);base64,[a-z0-9+/=]+$/i.test(n.value)) bad=true;
      });
      return bad || css.generate(value).includes('\\');
    };
    let scopeDepth=0;
    css.walk(ast,{enter(n,item,list){
      if(n.type==='Raw' && list){list.remove(item);return this.skip;}
      if(n.type==='Atrule' && n.name.toLowerCase()==='scope' &&
        !/^\(\[data-(?:deck-batch|slide-id)="(?:\d+|slide-\d+)"\]\)$/.test(css.generate(n.prelude||{type:'Raw',value:''})) && list){
        list.remove(item);return this.skip;
      }
      if(n.type==='Atrule' && (!allowedAt.has(n.name.toLowerCase()) || n.name.includes('\\')) && list){list.remove(item);return this.skip;}
      if(n.type==='Atrule' && n.name.toLowerCase()==='scope')scopeDepth++;
      if(n.type==='Rule'){
        // A generated document's root is the batch's scope root. Preserve
        // root custom properties inside @scope so descendants can resolve var().
        const rootSelector=scopeDepth?':scope':'.deck-document';
        css.walk(n.prelude,{enter(s,i,l){
          if(!l)return;
          const root=(s.type==='TypeSelector' && /^(html|body)$/i.test(s.name)) ||
            (s.type==='PseudoClassSelector' && s.name.toLowerCase()==='root') ||
            (scopeDepth && s.type==='ClassSelector' && s.name==='deck-document');
          if(root)l.replace(i,l.createItem(css.parse(rootSelector,{context:'selector'}).children.first));
        }});
        const selector=css.generate(n.prelude).replace(/:scope\s+:scope\b/g,':scope')
          .replace(/\.deck-document\s+\.deck-document\b/g,'.deck-document');
        n.prelude=css.parse(selector,{context:'selectorList'});
      }
      if(n.type==='Rule' && /:host|::slotted|\\/i.test(css.generate(n.prelude)) && list){list.remove(item);return this.skip;}
      if(n.type==='Declaration'){
        if(/^(behavior|-moz-binding)$/i.test(n.property) || n.property.includes('\\') || unsafeValue(n.value)){
          if(list){list.remove(item);return this.skip;} return;
        }
        if(n.property.toLowerCase()==='position' && css.generate(n.value).toLowerCase()==='fixed') n.value=css.parse('absolute',{context:'value'});
      }
    },leave(n){if(n.type==='Atrule' && n.name.toLowerCase()==='scope')scopeDepth--;}});
    return css.generate(ast);
  } catch {return '';}
}
export function sanitizeDeck(html){
  // Template contents remain inert. Extract styles before DOMPurify's XML
  // safeguards discard styles containing HTML-like text in comments.
  const inert=document.createElement('template');inert.innerHTML=html;
  const styles=[...inert.content.querySelectorAll('style')].map(s=>cleanCSS(s.textContent)).filter(Boolean).join('\n');
  const doc=DOMPurify.sanitize(html,{WHOLE_DOCUMENT:true,RETURN_DOM:true,ADD_TAGS:['style'],FORBID_TAGS:['script','iframe','object','embed','form','input','button','textarea','select','base','link','meta','foreignObject','animate','set','use'],FORBID_ATTR:['srcset','href','xlink:href','action','formaction','poster','background'],ALLOW_DATA_ATTR:true});
  doc.querySelectorAll('style').forEach(s=>s.remove());
  for(const el of doc.querySelectorAll('*')){
    if(el.hasAttribute('style')){
      const s=cleanCSS(el.getAttribute('style'),'declarationList');
      if(s) el.setAttribute('style',s); else el.removeAttribute('style');
    }
    for(const a of [...el.attributes]){
      if(/^on/i.test(a.name) || (a.name==='src' && !/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(a.value)) ||
        (/url\s*\(/i.test(a.value) && !/^url\(#[\w-]+\)$/.test(a.value))) el.removeAttribute(a.name);
    }
  }
  const body=doc.querySelector('body')||doc;
  // Re-importing our own HTML must discard its outer playback viewport.
  body.querySelectorAll('.atelier-export-stage').forEach(el=>el.replaceWith(...el.childNodes));
  const wrapper=document.createElement('div');wrapper.className='deck-document';
  wrapper.innerHTML=body.innerHTML;
  let slides=[...wrapper.querySelectorAll('[data-slide-id]')];
  if(!slides.length) slides=[...wrapper.querySelectorAll('section.slide, .slide')];
  slides=slides.filter(el=>!slides.some(other=>other!==el && other.contains(el)));
  if(!slides.length) slides=[wrapper];
  slides.forEach((el,i)=>{
    el.setAttribute('data-player-page',String(i));
    const anchor=el.getAttribute('data-slide-id');
    if(!el.id && /^slide-\d+$/.test(anchor||''))el.id=anchor;
  });
  return {styles,wrapper,count:slides.length};
}
function normalizeCanvas(page,stop){
  for(let el=page?.parentElement;el && el!==stop;el=el.parentElement){
    const viewport=el.matches('.deck,.stage,.deck-viewport,.deck-stage,.slides,.slides-container,.slides-wrapper,.slide-container,#stage,#deck,#presentation');
    if(viewport){
      // Upstream decks often size their viewport with vw/vh and use a
      // JavaScript resize handler. The player supplies its own scaling.
      for(const [k,v] of Object.entries({width:'1920px',height:'1080px',transform:'none',left:'0',top:'0',margin:'0',padding:'0',position:'relative','box-sizing':'border-box',display:'block'}))
        el.style.setProperty(k,v,'important');
    }
  }
  // Some generated timelines position the upper labels relative to a
  // zero-height node at the timeline origin, while the axis sits lower.
  // Anchor these labels and dots to the actual axis.
  for(const node of page?.querySelectorAll('.tl-node.top')||[]){
    const timeline=node.closest('.timeline'),axis=timeline?.querySelector('.tl-axis');
    const dot=node.querySelector('.tl-dot');
    if(!axis||!dot||node.offsetHeight>2||parseFloat(getComputedStyle(dot).top)<20)continue;
    const axisTop=parseFloat(getComputedStyle(axis).top);
    if(!Number.isFinite(axisTop)||axisTop<20)continue;
    const put=(el,values)=>{if(el)for(const [k,v] of Object.entries(values))el.style.setProperty(k,v,'important');};
    put(node,{top:axisTop+'px',bottom:'auto'});
    put(dot,{top:'-6px',bottom:'auto',margin:'0'});
    put(node.querySelector('.tl-stem'),{top:'auto',bottom:'0',height:'12px'});
    put(node.querySelector('.tl-sub'),{top:'auto',bottom:'12px'});
    put(node.querySelector('.tl-name'),{top:'auto',bottom:'42px'});
    put(node.querySelector('.tl-label'),{top:'auto',bottom:'78px'});
  }
}

// Model palettes sometimes use translucent text or a low-contrast accent.
// Adjust text against its actual painted ancestor backgrounds after layout.
// This function is also included in the standalone HTML player.
function ensureReadable(page){
  const parse=s=>{
    const m=s?.match(/^rgba?\(([^)]+)\)/i);
    if(!m)return null;
    const v=m[1].split(/[, /]+/).filter(Boolean).map(Number);
    return v.length>=3&&v.every(Number.isFinite)?[v[0],v[1],v[2],v[3]??1]:null;
  };
  const over=(a,b)=>{const t=a[3]??1;return [0,1,2].map(i=>a[i]*t+b[i]*(1-t)).concat(1);};
  const luminance=c=>c.slice(0,3).map(v=>{v=Math.max(0,Math.min(255,v))/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;})
    .reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
  const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  const background=el=>{
    let layers=[];
    for(let p=el;p;p=p.parentElement){
      const c=getComputedStyle(p),bg=parse(c.backgroundColor);
      const gradient=c.backgroundImage.includes('gradient(')
        ? [...c.backgroundImage.matchAll(/rgba?\([^)]+\)/g)].map(m=>parse(m[0])).find(v=>v&&v[3]>=.9)
        : null;
      const paint=gradient||bg;
      if(paint&&paint[3]>0){layers.push(paint);if(paint[3]>=.99)break;}
    }
    return layers.reverse().reduce((b,a)=>over(a,b),[16,19,26,1]);
  };
  for(const el of [page,...page.querySelectorAll('*')]){
    if(el.closest('svg,style,script,[aria-hidden="true"],[hidden]') ||
      /watermark|big-no|bg-text/i.test(el.className?.toString()||''))continue;
    if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
    const c=getComputedStyle(el);
    if(c.display==='none'||c.visibility==='hidden'||!el.getClientRects().length)continue;
    const size=parseFloat(c.fontSize);
    const label=/kicker|label|eyebrow|chrome|meta|folio|caption|pin|tag|mono|index/i.test(el.className?.toString()||'');
    const minimum=label?18:24;
    // Keep small annotations in diagrams and code from expanding into
    // neighboring elements. Large type changes can break fixed layouts.
    if(size>0 && size<minimum && !el.closest('pre,code,table')) 
      el.style.setProperty('font-size',Math.min(minimum,size*1.25)+'px','important');
    const line=parseFloat(c.lineHeight);
    if(size>=48 && Number.isFinite(line) && line<size*1.12)
      el.style.setProperty('line-height','1.14','important');
    // Translucent text containers can defeat an otherwise adequate palette.
    for(let p=el;p&&p!==page.parentElement;p=p.parentElement){
      const pc=getComputedStyle(p);
      if(Number(pc.opacity)>0 && Number(pc.opacity)<.9)p.style.setProperty('opacity','1','important');
      if(/blur\(/i.test(pc.filter))p.style.setProperty('filter','none','important');
    }
    const bg=background(el),fg=parse(c.color);
    if(!fg)continue;
    const painted=over(fg,bg);
    if(contrast(painted,bg)>=7 && fg[3]>=.99)continue;
    const white=[255,255,255,1],black=[12,15,20,1];
    const target=contrast(white,bg)>contrast(black,bg)?white:black;
    let lo=0,hi=1;
    for(let i=0;i<12;i++){
      const m=(lo+hi)/2,mix=[0,1,2].map(j=>painted[j]*(1-m)+target[j]*m).concat(1);
      if(contrast(mix,bg)>=7)hi=m;else lo=m;
    }
    const rgb=[0,1,2].map(j=>Math.round(painted[j]*(1-hi)+target[j]*hi));
    el.style.setProperty('color','rgb('+rgb.join(',')+')','important');
    if(c.webkitTextFillColor==='rgba(0, 0, 0, 0)')el.style.setProperty('-webkit-text-fill-color','currentColor','important');
  }
}
export class Player {
  constructor(host,html,onChange=()=>{}){
    this.host=host;this.onChange=onChange;this.index=0;
    this.root=host.shadowRoot||host.attachShadow({mode:'open'});
    const deck=sanitizeDeck(html);this.count=deck.count;
    this.root.replaceChildren();
    const style=document.createElement('style');
    style.textContent=':host{display:block;position:relative;overflow:hidden;background:#10131a;contain:layout paint} .player-stage{position:absolute;width:1920px;height:1080px;transform-origin:top left;overflow:hidden} .deck-document,.deck-batch{position:relative;width:1920px;height:1080px;overflow:hidden} [data-player-hidden],[data-batch-hidden]{display:none!important} '+deck.styles;
    const stage=document.createElement('div');stage.className='player-stage';stage.append(deck.wrapper);
    this.root.append(style,stage);this.stage=stage;
    this.pages=[...deck.wrapper.querySelectorAll('[data-player-page]')];if(deck.wrapper.hasAttribute('data-player-page'))this.pages=[deck.wrapper];
    // Upstream decks often include their own viewport scale. The host owns
    // scaling, so remove only transforms on full-size canvas ancestors.
    normalizeCanvas(this.pages[0],stage);
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);
    this.resize();this.go(0);
  }
  resize(){const w=this.host.clientWidth,h=this.host.clientHeight;const scale=Math.min(w/1920,h/1080)||1;this.scale=scale;this.stage.style.transform='scale('+scale+')';this.stage.style.left=(w-1920*scale)/2+'px';this.stage.style.top=(h-1080*scale)/2+'px';}
  go(i){this.index=Math.max(0,Math.min(this.count-1,i));this.pages.forEach((p,j)=>{p.toggleAttribute('data-player-hidden',j!==this.index);p.classList.toggle('active',j===this.index);p.classList.toggle('visible',j===this.index);});
    this.root.querySelectorAll('[data-deck-batch]').forEach(b=>b.toggleAttribute('data-batch-hidden',!b.contains(this.pages[this.index])));
    normalizeCanvas(this.pages[this.index],this.stage);ensureReadable(this.pages[this.index]);this.onChange(this.index,this.count);}
  inspect(){
    const page=this.pages[this.index];if(!page)return [];
    const bounds=this.stage.getBoundingClientRect(), issues=[];
    if(!page.textContent.trim() && !page.querySelector('svg,img,canvas')) issues.push('空白页');
    for(const el of page.querySelectorAll('img')) if(!el.getAttribute('src') || (el.complete && !el.naturalWidth)) issues.push('图片未加载');
    for(const el of page.querySelectorAll('p,h1,h2,h3,h4,li,table,svg,img,pre')){
      const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;
      if(r.left<bounds.left-2||r.right>bounds.right+2||r.top<bounds.top-2||r.bottom>bounds.bottom+2) issues.push('元素超出画布 '+el.tagName.toLowerCase());
    }
    const rules=this.root.querySelector('style')?.textContent||'';
    for(const el of page.querySelectorAll('[class]'))for(const c of el.classList){
      if(/^s\d+-[a-z][\w-]*$/i.test(c) && !rules.includes('.'+c) && !el.getAttribute('style'))issues.push('缺少样式 '+c);
    }
    const text=[...page.querySelectorAll('h1,h2,h3,h4,p,li,td,th')].filter(e=>e.textContent.trim().length>3);
    for(const el of text){
      const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;
      for(let p=el.parentElement;p&&p!==this.stage;p=p.parentElement){
        const c=getComputedStyle(p);
        if(/hidden|clip/.test(c.overflowY)){
          const b=p.getBoundingClientRect();
          if(r.bottom>b.bottom+2||r.top<b.top-2){issues.push('文字可能被裁切');break;}
        }
      }
    }
    return [...new Set(issues)];
  }
  destroy(){this.observer.disconnect();this.root.replaceChildren();}
}
export function exportHTML(html){
  const {styles,wrapper}=sanitizeDeck(html);
  // Only our fixed playback script is included in the downloadable document.
  wrapper.querySelectorAll('[data-player-page]').forEach((p,i)=>{p.toggleAttribute('data-player-hidden',i!==0);p.classList.toggle('active',i===0);p.classList.toggle('visible',i===0);});
  const script=normalizeCanvas.toString()+";"+ensureReadable.toString()+";const pages=[...document.querySelectorAll('[data-player-page]')];let i=0;function show(n){i=Math.max(0,Math.min(pages.length-1,n));pages.forEach((p,j)=>{p.toggleAttribute('data-player-hidden',j!==i);p.classList.toggle('active',j===i);p.classList.toggle('visible',j===i)});document.querySelectorAll('[data-deck-batch]').forEach(b=>b.toggleAttribute('data-batch-hidden',!b.contains(pages[i])));normalizeCanvas(pages[i],document.querySelector('.atelier-export-stage'));ensureReadable(pages[i]);resize()}function resize(){const s=Math.min(innerWidth/1920,innerHeight/1080);document.querySelector('.atelier-export-stage').style.transform='translate(-50%,-50%) scale('+s+')'}addEventListener('resize',resize);addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key===' ')show(i+1);if(e.key==='ArrowLeft')show(i-1)});document.addEventListener('click',()=>show(i+1));show(0);";
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#10131a;overflow:hidden}.atelier-export-stage{position:absolute;left:50%;top:50%;width:1920px;height:1080px;overflow:hidden}.deck-document,.deck-batch{position:relative;width:1920px;height:1080px;overflow:hidden}[data-player-hidden],[data-batch-hidden]{display:none!important}'+styles+'</style></head><body><div class="atelier-export-stage">'+wrapper.outerHTML+'</div><script>'+script+'</script></body></html>';
}
