import {jsonrepair} from 'jsonrepair';
// The only production model transport is the Anna SDK.
export class AnnaTransport {
  constructor(anna) { this.anna = anna; this.calls = []; }
  async complete(messages, maxTokens = 4096) {
    const r = await this.anna.llm.complete({messages: messages.map(m => ({role:m.role, content:{type:'text',text:m.content}})), maxTokens});
    if (!r?.content?.text) throw new Error('Anna 未返回文本，请检查账户和模型权限');
    this.calls.push({model:r.model, usage:r.usage, quota:r._meta?.quotaConsumed, stop:r.stopReason});
    if (r.stopReason === 'maxTokens') throw new Error('模型输出被截断，请减少页数或重试');
    return r.content.text;
  }
  async catalog() { return this.anna.llm.catalog({serviceType:'text'}); }
}
export async function connectAnna() {
  const sdk = '/static/anna-apps/_sdk/latest/index.js';
  const {AnnaAppRuntime} = await import(/* @vite-ignore */ sdk);
  return AnnaAppRuntime.connect();
}
export function unwrap(r) {
  if (r?.ok === false) throw new Error(r.error?.message || 'Anna 请求失败');
  return r?.result ?? r?.data ?? r;
}
export class Store {
  constructor(anna) { this.anna = anna; }
  async get(key) {
    if (this.anna) return unwrap(await this.anna.storage.get({key,scope:'app'}));
    const s = localStorage.getItem('slides:'+key);
    return {value:s ? JSON.parse(s) : null, exists:!!s};
  }
  async set(key,value,etag) {
    if (this.anna) return unwrap(await this.anna.storage.set({key,value,scope:'app',...(etag ? {if_match:etag} : {})}));
    localStorage.setItem('slides:'+key,JSON.stringify(value)); return {ok:true};
  }
  async list(prefix,cursor) {
    if (this.anna) return unwrap(await this.anna.storage.list({prefix,scope:'app',...(cursor?{cursor}:{})}));
    return {items:Object.keys(localStorage).filter(k=>k.startsWith('slides:'+prefix)).map(k=>({key:k.slice(7)}))};
  }
}
export function parseJSON(s) {
  const t=s.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
  try { return JSON.parse(t); } catch {
    const a=t.indexOf('{'), b=t.lastIndexOf('}');
    if(a>=0 && b>a) {
      const candidate=t.slice(a,b+1);
      try{return JSON.parse(candidate);}catch{
        try{return JSON.parse(jsonrepair(candidate));}catch{throw new Error('模型返回的 JSON 结构无效');}
      }
    }
    throw new Error('模型返回的 JSON 无法解析');
  }
}
