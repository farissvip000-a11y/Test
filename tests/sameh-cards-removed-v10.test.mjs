import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert';
const src = fs.readFileSync(new URL('../apex-v5259.js', import.meta.url), 'utf8');
assert(!src.includes('سامح دوز — الطرف السفلي (284)'), 'deck name gone');
assert(!src.includes('buildSamehCards'), 'seeding builder gone');
const stores = {
  cards: [
    {id:'card_sameh-l1-0', deckId:'deck_sameh_lower', guid:'sameh-l1-0', noteId:'note_sameh-l1-0', sourceRef:'sameh-doss-lower-limb'},
    {id:'card_sameh-l1-1', deckId:'deck_sameh_lower', guid:'sameh-l1-1', noteId:'note_sameh-l1-1', sourceRef:'sameh-doss-lower-limb'},
    {id:'card_user1', deckId:'deck_user', guid:'user-1', noteId:'note_user1'},
  ],
  decks: [{id:'deck_sameh_lower', name:'x'}, {id:'deck_user', name:'mine'}],
  reviews: [{id:'r1', cardId:'card_sameh-l1-0'}, {id:'r2', cardId:'card_user1'}],
  notes: [{id:'note_sameh-l1-0'}, {id:'note_user1', title:'keep'}],
};
const db = {
  getAll: async (n) => stores[n].slice(),
  removeMany: async (n, ids) => { stores[n] = stores[n].filter(x => !ids.includes(x.id)); },
  remove: async (n, id) => { stores[n] = stores[n].filter(x => x.id !== id); },
};
const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, Set, Map,
  document: { readyState: 'complete', addEventListener(){}, documentElement:{lang:'ar'} },
  location: { hash: '#/flashcards' }, addEventListener(){},
  localStorage: { getItem: () => null, setItem(){} },
  navigator: {}, HTMLAnchorElement: function(){}, URL, File: function(){}, fetch: async () => { throw new Error('no net'); } };
sandbox.window = sandbox; sandbox.__r = () => db;
vm.createContext(sandbox);
vm.runInContext(src.split('/* APEX v5.272')[0], sandbox);
const res = await sandbox.ApexCardsBridge.purgeNow();
assert.equal(res.removed, 2);
assert.deepEqual(stores.cards.map(c=>c.id), ['card_user1']);
assert.deepEqual(stores.decks.map(d=>d.id), ['deck_user']);
assert.deepEqual(stores.reviews.map(r=>r.id), ['r2']);
assert.deepEqual(stores.notes.map(n=>n.id), ['note_user1']);
assert.equal(sandbox.ApexCardsBridge.sourceChip({sourceRef:'sameh-doss-lower-limb'}, () => {}, 'ar'), null);
console.log('sameh-cards-removed-v10 ALL PASS');
