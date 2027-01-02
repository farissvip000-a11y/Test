import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../apex-100-updates.js',import.meta.url),'utf8');
// Fariss 2027-01-02: home card text removed entirely.
for(const t of ['١٠٠ تحديث حقيقي','الدفعة ','createElement(\'section\')','insertBefore(card'])
  if(s.includes(t)) throw new Error('card text/code still present: '+t);
if(!s.includes("getElementById('apex-real100-card')")) throw new Error('stale-card cleanup missing');
if(!s.includes('loadBatch(BATCHES[0]')) throw new Error('background batch load lost');
console.log('real100-card-removed PASS');
