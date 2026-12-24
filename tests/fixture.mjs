// Test-only fixture setup. The product intentionally has no HTML import UI.
export async function seedFixture(frame,html,engine='professional'){
 return frame.evaluate(async ({html,engine})=>{
  let anna=null;
  if(new URLSearchParams(location.search).has('wid')){
   const {AnnaAppRuntime}=await import('/static/anna-apps/_sdk/latest/index.js');
   anna=await AnnaAppRuntime.connect();
  }
  const set=async(key,value)=>{
   if(anna){const r=await anna.storage.set({key,value,scope:'app'});if(r?.ok===false)throw Error(r.error?.message||'Storage failed');}
   else localStorage.setItem('slides:'+key,JSON.stringify(value));
  };
  const id=crypto.randomUUID(),revision=crypto.randomUUID(),prefix='deck:'+id+':'+revision;
  const parts=html.match(/[\s\S]{1,24000}/g)||[''];
  for(let i=0;i<parts.length;i++)await set(prefix+':'+i,parts[i]);
  await set('index:'+id,{id,revision,prefix,parts:parts.length,updated:new Date().toISOString(),
   engine,style:engine==='creative'?'biennale-yellow':'canvas',
   plan:{title:'测试样例 '+id.slice(0,8),slides:Array.from({length:8},(_,i)=>({id:'slide-'+(i+1),title:'第 '+(i+1)+' 页',points:[]}))}});
  return id;
 },{html,engine});
}
export async function removeFixture(frame,id){
 if(!id)return;
 await frame.evaluate(async id=>{
  if(new URLSearchParams(location.search).has('wid')){
   const {AnnaAppRuntime}=await import('/static/anna-apps/_sdk/latest/index.js');
   const anna=await AnnaAppRuntime.connect(),r=await anna.storage.get({key:'index:'+id,scope:'app'});
   const m=r.value??r.result?.value;
   if(!m?.prefix)throw Error('Cannot identify fixture');
   for(let i=0;i<m.parts;i++)await anna.storage.delete({key:m.prefix+':'+i,scope:'app'});
   await anna.storage.delete({key:'index:'+id,scope:'app'});
  }else{
   const m=JSON.parse(localStorage.getItem('slides:index:'+id)||'null');
   if(m)for(let i=0;i<m.parts;i++)localStorage.removeItem('slides:'+m.prefix+':'+i);
   localStorage.removeItem('slides:index:'+id);
  }
 },id);
}
export async function openFixture(scope,id){
 await scope.locator('[data-action="start"]').click();
 await scope.locator('[data-action="history"]').first().click();
 await scope.locator('[data-action="open"][data-id="'+id+'"]').click();
 await scope.locator('#stage').waitFor();
}
