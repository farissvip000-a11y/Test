// ideas batch1 (31/34/36/38/61/63/65/69) vectors — run: node tests/ideas-batch1-v10.test.mjs
import assert from 'node:assert';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const q=require('../apex-quality.js'), b=require('../apex-ideas-batch1.js');
const t=1700000000000, DAY=86400000;
// FSRS-6 vectors: initial S = w[g-1], D0 formula, R(S,S)=0.9
assert.deepStrictEqual(q.FSRS6_W,[0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542]);
for(let g=1;g<=4;g++){const c=q.fsrsSchedule({state:'new',keep:1},g,t);assert.strictEqual(c.fsrs.stability,q.FSRS6_W[g-1]);assert.strictEqual(c.keep,1);assert.strictEqual(c.fsrs.version,6);}
assert.ok(Math.abs(q.retrievability(5,5)-0.9)<1e-9);
let c=q.fsrsSchedule({state:'new'},3,t);
let c2=q.fsrsSchedule(c,3,t+c.fsrs.stability*DAY);
assert.ok(c2.fsrs.stability>c.fsrs.stability,'recall grows S');
let lapse=q.fsrsSchedule(c2,1,t+40*DAY);
assert.ok(lapse.fsrs.stability<c2.fsrs.stability&&lapse.state==='relearning'&&lapse.fsrs.lapses===1,'lapse');
let dues=[1,2,3,4].map(g=>q.fsrsSchedule({state:'new'},g,t).due);
assert.ok(dues[0]<dues[1]&&dues[1]<dues[2]&&dues[2]<dues[3],'monotonic new');
let mig=q.migrateCardToFsrs({interval:10,ease:2500,reps:5,custom:'x',fields:{front:'f',extra:'why'}});
assert.strictEqual(mig.custom,'x');assert.strictEqual(mig.fields.extra,'why');assert.strictEqual(mig.fsrs.version,6);
let mig2=q.migrateCardToFsrs(mig);assert.strictEqual(mig2.fsrs.stability,mig.fsrs.stability,'idempotent');
// 38 streak
let now=new Date();now.setHours(12,0,0,0);
let rev=[0,1,2,5].map(d=>({ts:now.getTime()-d*DAY}));
let s=b.streak28(rev,now.getTime());assert.strictEqual(s.days.length,28);assert.strictEqual(s.total,4);assert.strictEqual(s.streak,3);
// 63/65/69
let doc={id:'d1',name:'Sheet',highlights:[{id:'h2',page:2,text:'B',color:'#ff9a3d',mark:'★'},{id:'h1',page:1,text:'A',color:'#ffd83d'}],pageNotes:[{id:'n1',page:1,text:'note',mark:'؟'}]};
let items=b.collectSheet(doc,[{id:'x',documentId:'d1',title:'T',body:'<p>body</p>',page:3}]);
assert.deepStrictEqual(items.map(i=>i.page),[1,1,2,3]);
assert.strictEqual(b.filterSheet(items,{mark:'★'}).length,1);
assert.strictEqual(b.filterSheet(items,{color:'#ffd83d'})[0].meaning.key,'definition');
let md=b.sheetMarkdown(doc,items);assert.ok(md.includes('## صفحة 1')&&md.includes('★')&&md.includes('مهم للامتحان'));
assert.strictEqual(b.dedupeKey(' A  b ','d',1),b.dedupeKey('a b','d',1));
console.log('ALL TESTS PASS');
