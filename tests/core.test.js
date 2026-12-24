import test from 'node:test';
import assert from 'node:assert/strict';
import {parseJSON,Store} from '../src/platform.js';
import {Repository} from '../src/repository.js';
test('structured response parsing',()=>{
 assert.deepEqual(parseJSON('```json\n{"a":1}\n```'),{a:1});
 assert.throws(()=>parseJSON('broken'));
});
test('versioned chunk storage preserves large HTML',async()=>{
 const data=new Map(),store={async get(k){return {value:data.get(k)}},async set(k,v){data.set(k,v)},async list(p){return {items:[...data.keys()].filter(k=>k.startsWith(p)).map(key=>({key}))}}};
 const repo=new Repository(store),deck={id:'test',plan:{title:'测试'},html:'中文'.repeat(40000)};
 await repo.save(deck);assert.equal((await repo.load('test')).html,deck.html);
 await repo.save({...deck,html:'新版本'});assert.equal((await repo.load('test')).html,'新版本');
 assert.equal((await repo.list()).length,1);
});
