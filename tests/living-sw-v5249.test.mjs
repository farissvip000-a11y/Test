// Unit proof for living SW logic (sandbox browser cannot fetch SW script
// from the fake test host; real-phone/Pages gate remains declared).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const src = readFileSync(new URL('../living-trial/service-worker.js', import.meta.url), 'utf8');
const listeners = {}; const stores = new Map();
class FakeCache {
  constructor(){ this.map = new Map(); }
  key(k){ const u = typeof k === 'string' ? new URL(k, 'https://apex.test/living-trial/').href : k.url; return u.split('?')[0]; }
  async add(req){ const res = await sandbox.fetch(req); if(!res.ok) throw new Error('add '+res.status); this.map.set(this.key(req), res); }
  async addAll(reqs){ for(const r of reqs) await this.add(r); }
  async match(req){ return this.map.get(this.key(req)); }
  async put(req,res){ this.map.set(this.key(req), res); }
  async keys(){ return [...this.map.keys()].map(url=>({url})); }
}
let online = true;
const sandbox = {
  console, URL, Promise,
  location: { origin: 'https://apex.test', href: 'https://apex.test/living-trial/service-worker.js' },
  Request: class { constructor(url,opts={}){ this.url = new URL(url,'https://apex.test/living-trial/').href; this.method='GET'; this.mode=opts.mode||'cors'; } },
  Response: class { constructor(body='',opts={}){ this.body=body; this.ok=(opts.status||200)<300; this.status=opts.status||200; }
    clone(){ return new sandbox.Response(this.body,{status:this.status}); } static error(){ return new sandbox.Response('',{status:0}); } },
  caches: {
    async open(name){ if(!stores.has(name)) stores.set(name,new FakeCache()); return stores.get(name); },
    async keys(){ return [...stores.keys()]; },
    async delete(name){ return stores.delete(name); },
  },
  fetch: async (req) => {
    if(!online) throw new Error('offline');
    const url = typeof req === 'string' ? req : req.url;
    return new sandbox.Response('body:'+url,{status:200});
  },
};
sandbox.self = sandbox;
sandbox.addEventListener = (name,fn)=>{ listeners[name]=fn; };
sandbox.skipWaiting = async()=>{}; sandbox.clients = { claim: async()=>{} };
vm.createContext(sandbox); vm.runInContext(src,sandbox);
async function fire(name,event={}){ let p; event.waitUntil=(x)=>{p=x;}; listeners[name](event); await p; }
stores.set('apex-living-v5.246', new FakeCache());
await fire('install');
const cache = stores.get('apex-living-v5.249');
assert(cache, 'living cache created');
assert(cache.map.size===12, 'precache entries '+cache.map.size);
await fire('activate');
assert(!stores.has('apex-living-v5.246'), 'old living cache deleted');
online = false;
let responded;
const navReq = new sandbox.Request('./', {mode:'navigate'});
listeners.fetch({request:navReq, respondWith:(p)=>{responded=p;}, waitUntil:()=>{}});
const navRes = await responded;
assert(navRes && navRes.ok, 'offline navigation served from cache');
let responded2;
const modelReq = new sandbox.Request('./models/cardio-heart-lod1.glb.b64');
listeners.fetch({request:modelReq, respondWith:(p)=>{responded2=p;}, waitUntil:()=>{}});
const modelRes = await responded2;
assert(modelRes && modelRes.ok, 'offline model served from cache');
console.log('living SW v5.249 unit PASS — precache', cache.map.size, 'entries, old cache cleaned, offline nav+model');
