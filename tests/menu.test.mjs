import test from 'node:test';
import assert from 'node:assert/strict';
import {handleMenu} from '../lib/menu-handler.mjs';

test('create, read, update, stale revision rejection and separate rooms', async () => {
  let sequence=0;
  const records=new Map();
  const store={
    async getWithMetadata(key){return records.get(key)||null;},
    async setJSON(key,data,opt){
      const current=records.get(key);
      if(opt.onlyIfNew&&current || opt.onlyIfMatch&&current?.etag!==opt.onlyIfMatch)return {modified:false};
      const etag=String(++sequence);
      records.set(key,{etag,data:structuredClone(data)});
      return {modified:true,etag};
    }
  };
  const url='https://example.test/api/menu/0123456789abcdef0123456789abcdef';
  const state={people:4,days:2,recipes:[],tasks:[],checked:{},prices:{}};
  const req=(method,body,address=url)=>handleMenu(new Request(address,{method,...(body?{body:JSON.stringify(body)}:{})}),()=>store);
  assert.equal((await req('GET')).status,404);
  let res=await req('PUT',{rev:null,state});
  assert.equal(res.status,200);
  const rev=(await res.json()).rev;
  assert.deepEqual((await (await req('GET')).json()).state,state);
  state.people=5;
  res=await req('PUT',{rev,state});
  assert.equal(res.status,200);
  assert.equal((await req('PUT',{rev,state})).status,409);
  assert.equal((await (await req('GET')).json()).state.people,5);
  assert.equal((await req('GET',null,'https://example.test/api/menu/ffffffffffffffffffffffffffffffff')).status,404);
  assert.equal((await req('PUT',{rev:null,state:{}})).status,400);
});
