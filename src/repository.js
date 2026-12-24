export class Repository {
 constructor(store){this.store=store;}
 async save(deck){
   const revision=crypto.randomUUID(), prefix='deck:'+deck.id+':'+revision;
   const chunks=deck.html.match(/[\s\S]{1,24000}/g)||[''];
   for(let i=0;i<chunks.length;i++) await this.store.set(prefix+':'+i,chunks[i]);
   const {html,previousHTML,...meta}=deck;
   const key='index:'+deck.id, old=await this.store.get(key);
   await this.store.set(key,{...meta,revision,prefix,parts:chunks.length,updated:new Date().toISOString()},old.etag);
 }
 async load(id){
   const {value:m}=await this.store.get('index:'+id);
   if(!m) throw new Error('作品不存在');
   const chunks=[];
   for(let i=0;i<m.parts;i++){const {value}=await this.store.get(m.prefix+':'+i);if(typeof value!=='string')throw new Error('作品版本不完整');chunks.push(value);}
   return {...m,html:chunks.join('')};
 }
 async list(){
   const out=[];let cursor;
   do{const r=await this.store.list('index:',cursor);out.push(...r.items);cursor=r.next_cursor;}while(cursor);
   const entries=await Promise.all(out.map(async x=>(await this.store.get(x.key)).value));
   return entries.filter(Boolean).sort((a,b)=>b.updated.localeCompare(a.updated));
 }
}
