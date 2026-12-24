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
    css.walk(ast,{enter(n,item,list){
      if(n.type==='Raw' && list){list.remove(item);return this.skip;}
      if(n.type==='Atrule' && n.name.toLowerCase()==='scope' &&
        !/^\(\[data-(?:deck-batch|slide-id)="(?:\d+|slide-\d+)"\]\)$/.test(css.generate(n.prelude||{type:'Raw',value:''})) && list){
        list.remove(item);return this.skip;
      }
      if(n.type==='Atrule' && (!allowedAt.has(n.name.toLowerCase()) || n.name.includes('\\')) && list){list.remove(item);return this.skip;}
      if(n.type==='Rule' && /:host|::slotted|\\/i.test(css.generate(n.prelude)) && list){list.remove(item);return this.skip;}
      if(n.type==='Declaration'){
        if(/^(behavior|-moz-binding)$/i.test(n.property) || n.property.includes('\\') || unsafeValue(n.value)){
          if(list){list.remove(item);return this.skip;} return;
        }
        if(n.property.toLowerCase()==='position' && css.generate(n.value).toLowerCase()==='fixed') n.value=css.parse('absolute',{context:'value'});
      }
    }});
    let out=css.generate(ast);
    if(context==='stylesheet'){
      // Translate document-root selectors into the isolated document wrapper.
      out=out.replace(/(^|[{},])\s*(?:html|body|:root)(?=[\s.#:{>,]|$)/g,'$1 .deck-document');
    }
    return out;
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
    const c=getComputedStyle(el);
    if(el.offsetWidth>=1800 && el.offsetWidth<=2000 && el.offsetHeight>=1000 && el.offsetHeight<=1120 && c.transform!=='none'){
      for(const [k,v] of Object.entries({transform:'none',left:'0',top:'0',margin:'0',position:'relative'}))el.style.setProperty(k,v,'important');
    }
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
    normalizeCanvas(this.pages[this.index],this.stage);this.onChange(this.index,this.count);}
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
  const script=normalizeCanvas.toString()+";const pages=[...document.querySelectorAll('[data-player-page]')];normalizeCanvas(pages[0],document.querySelector('.atelier-export-stage'));let i=0;function show(n){i=Math.max(0,Math.min(pages.length-1,n));pages.forEach((p,j)=>{p.toggleAttribute('data-player-hidden',j!==i);p.classList.toggle('active',j===i);p.classList.toggle('visible',j===i)});document.querySelectorAll('[data-deck-batch]').forEach(b=>b.toggleAttribute('data-batch-hidden',!b.contains(pages[i])));normalizeCanvas(pages[i],document.querySelector('.atelier-export-stage'));resize()}function resize(){const s=Math.min(innerWidth/1920,innerHeight/1080);document.querySelector('.atelier-export-stage').style.transform='translate(-50%,-50%) scale('+s+')'}addEventListener('resize',resize);addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key===' ')show(i+1);if(e.key==='ArrowLeft')show(i-1)});document.addEventListener('click',()=>show(i+1));show(0);";
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#10131a;overflow:hidden}.atelier-export-stage{position:absolute;left:50%;top:50%;width:1920px;height:1080px;overflow:hidden}.deck-document,.deck-batch{position:relative;width:1920px;height:1080px;overflow:hidden}[data-player-hidden],[data-batch-hidden]{display:none!important}'+styles+'</style></head><body><div class="atelier-export-stage">'+wrapper.outerHTML+'</div><script>'+script+'</script></body></html>';
}
