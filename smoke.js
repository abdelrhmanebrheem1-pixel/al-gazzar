// يحاكي D1 بقاعدة SQLite في الذاكرة، ولا يغني عن التجربة على Cloudflare
import {DatabaseSync} from 'node:sqlite';
import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
const db=new DatabaseSync(':memory:'),sql=read('schema.sql','utf8');
db.exec(sql);db.exec(sql);
assert.equal(db.prepare('SELECT COUNT(*) n FROM categories').get().n,9);
const stmt=(q,a=[])=>({bind:(...v)=>stmt(q,v),all:async()=>({results:db.prepare(q).all(...a)}),first:async()=>db.prepare(q).get(...a)??null,run:async()=>db.prepare(q).run(...a)});
const env={DB:{prepare:stmt},ADMIN_PASSWORD:'test-only',SESSION_SECRET:'test-only-secret'};
let cookie='';
async function call(path,method='GET',body,status=200){
 const r=await worker.fetch(new Request('https://x/api/'+path,{method,headers:{cookie},body:body&&JSON.stringify(body)}),env);
 assert.equal(r.status,status,method+' '+path);
 cookie=r.headers.get('set-cookie')?.split(';')[0]||cookie;
 return r.json();
}
await call('admin/stats','GET',null,401);
await call('login','POST',{password:'wrong'},401);
await call('login','POST',{password:'test-only'});
for(let i=0;i<5;i++){
 const r=await worker.fetch(new Request('https://x/api/login',{method:'POST',headers:{'content-type':'application/json','cf-connecting-ip':'198.51.100.7'},body:JSON.stringify({password:'wrong'})}),env);
 assert.equal(r.status,401);
}
const limited=await worker.fetch(new Request('https://x/api/login',{method:'POST',headers:{'content-type':'application/json','cf-connecting-ip':'198.51.100.7'},body:JSON.stringify({password:'test-only'})}),env);
assert.equal(limited.status,429,'login rate limit');
const p={category_id:'1',name:'t',price:'100',sale_price:'80',unit:'كيلو',available:'1'};
await call('admin/products','POST',{...p,price:'١٠٠'},400);
await call('admin/products','POST',p);
await call('admin/products/1','PUT',{...p,sale_price:'90'});
await call('admin/settings','PUT',{delivery_fee:'10'});
const o={name:'t',phone:'01000000000',area:'a',address:'b',items:[{id:1,qty:2,price:1}]};
assert.equal((await call('orders','POST',o)).total,190);
await call('admin/orders/1','PUT',{status:'مكتمل'});
assert.equal((await call('admin/stats')).sales,190);
assert.equal((await call('admin/orders')).length,1);
await call('admin/categories/1','DELETE');
await call('admin/products/1','DELETE');
assert.equal((await call('store')).products.length,0);
for(const f of ['index','admin'])new Function(read(`public/${f}.html`,'utf8').split('<script>')[1].split('</script>')[0]);
console.log('ALL TESTS PASSED');
