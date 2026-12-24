// Raw, lazy imports preserve upstream instructions and load only selected resources.
const raw = import.meta.glob(['../vendor/open-design/skills/*/SKILL.md','../vendor/open-design/skills/*/example.html','../vendor/open-design/design-templates/guizang-ppt/SKILL.md','../vendor/open-design/design-templates/guizang-ppt/assets/template.html','../vendor/open-design/design-templates/guizang-ppt/references/*.md','../vendor/frontend-slides/*.md','../vendor/frontend-slides/*.css','../vendor/frontend-slides/bold-template-pack/templates/*/{preview,design}.md'], {query:'?raw',import:'default'});
const root='../vendor/';
const read=async p=>{const fn=raw[root+p]; if(!fn) throw new Error('缺少资源 '+p); return fn();};
export const professional=[
  {id:'canvas',label:'1920 自由画布',path:'open-design/skills/deck-open-slide-canvas/SKILL.md',extra:'open-design/skills/deck-open-slide-canvas/example.html'},
  {id:'swiss',label:'瑞士国际主义',path:'open-design/skills/deck-swiss-international/SKILL.md'},
  {id:'editorial',label:'编辑式设计',path:'open-design/skills/deck-guizang-editorial/SKILL.md'},
  {id:'guizang',label:'归藏杂志',path:'open-design/design-templates/guizang-ppt/SKILL.md',extra:'open-design/design-templates/guizang-ppt/assets/template.html',refs:['themes','components','styles','layouts','checklist'].map(x=>'open-design/design-templates/guizang-ppt/references/'+x+'.md')}
];
const front='frontend-slides/';
export async function getFrontIndex(){
  const {default: index}=await import('../vendor/frontend-slides/bold-template-pack/selection-index.json');
  return index.templates;
}
export async function getProfessional(id){
  const item=professional.find(x=>x.id===id);
  if(!item) throw new Error('未知设计规范');
  const main=await read(item.path);
  const refs=await Promise.all((item.refs||[]).map(read));
  // Canvas example is a visual reference. Avoid copying the entire example into every request.
  const extra=item.extra ? await read(item.extra) : '';
  return {main,refs,example:extra.slice(0,18000),id};
}
export async function getFrontBase(){
  return Promise.all(['SKILL.md','STYLE_PRESETS.md','html-template.md','viewport-base.css','animation-patterns.md'].map(x=>read(front+x)));
}
export async function getFrontPreview(slug){
  const item=(await getFrontIndex()).find(x=>x.slug===slug);
  if(!item) throw new Error('未知风格');
  return {item,preview:await read(front+item.preview_md)};
}
export async function getFrontDesign(slug){
  const item=(await getFrontIndex()).find(x=>x.slug===slug);
  if(!item) throw new Error('未知风格');
  return {item,design:await read(front+item.design_md)};
}
