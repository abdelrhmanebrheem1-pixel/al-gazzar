const J=(d,s=200,h={})=>Response.json(d,{status:s,headers:{'cache-control':'no-store',...h}});
const COLS={categories:['name','image','sort'],products:['category_id','name','description','image','price','sale_price','unit','available','is_offer','sort']};
const STATUS=['جديد','قيد التجهيز','خرج للتوصيل','مكتمل','ملغي'];
const enc=new TextEncoder();
async function sign(env,v){const k=await crypto.subtle.importKey('raw',enc.encode(env.SESSION_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(v)))))}
async function ipKey(req){const ip=req.headers.get('CF-Connecting-IP')||'local';const digest=await crypto.subtle.digest('SHA-256',enc.encode(ip));return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function authed(req,env){const m=/sid=(\d+)\.([^;]+)/.exec(req.headers.get('cookie')||'');return !!m&&!!env.SESSION_SECRET&&+m[1]>Date.now()&&m[2]===await sign(env,m[1])}
const all=async(env,q)=>(await env.DB.prepare(q).all()).results;
const settings=async env=>Object.fromEntries((await all(env,'SELECT * FROM settings')).map(r=>[r.key,r.value]));
async function ensureHeroTable(env){await env.DB.prepare('CREATE TABLE IF NOT EXISTS hero_image_chunks (chunk_index INTEGER PRIMARY KEY, data TEXT NOT NULL)').run()}
async function getHeroImage(env){const s=await settings(env);if(s.hero_image==='d1:hero'){await ensureHeroTable(env);const rows=await all(env,'SELECT data FROM hero_image_chunks ORDER BY chunk_index');s.hero_image='data:image/webp;base64,'+rows.map(x=>x.data).join('')}return s;}
async function order(env,b){
 const t=(v,n)=>String(v||'').trim().slice(0,n);
 const name=t(b.name,80),phone=t(b.phone,20),area=t(b.area,80),address=t(b.address,300);
 if(!name||!/^[+\d\s]{8,20}$/.test(phone)||!area||!address)return J({error:'أكمل الاسم ورقم هاتف صحيح (بأرقام إنجليزية) والمنطقة والعنوان'},400);
 if(!Array.isArray(b.items)||!b.items.length||b.items.length>40)return J({error:'السلة غير صالحة'},400);
 const items=[];
 for(const i of b.items){
  const q=Number(i.qty),p=await env.DB.prepare('SELECT * FROM products WHERE id=? AND available=1').bind(Number(i.id)||0).first();
  if(!p||!Number.isInteger(q)||q<1||q>100)return J({error:'منتج غير متوفر أو كمية غير صحيحة'},400);
  items.push({id:p.id,name:p.name,unit:p.unit,qty:q,price:p.sale_price>0&&p.sale_price<p.price?p.sale_price:p.price});
 }
 const delivery=Number((await settings(env)).delivery_fee)||0;
 const total=Math.round((items.reduce((s,i)=>s+i.price*i.qty,0)+delivery)*100)/100;
 const code='GZ-'+crypto.randomUUID().slice(0,8).toUpperCase();
 await env.DB.prepare('INSERT INTO orders(code,name,phone,area,address,notes,items,delivery,total) VALUES(?,?,?,?,?,?,?,?,?)').bind(code,name,phone,area,address,t(b.notes,300),JSON.stringify(items),delivery,total).run();
 return J({code,total});
}
export default{async fetch(req,env){
 const [,api,a,b,id]=new URL(req.url).pathname.split('/'),m=req.method;
 if(api!=='api')return J({error:'غير موجود'},404);
 try{
  if(a==='store')return J({settings:await getHeroImage(env),categories:await all(env,'SELECT * FROM categories ORDER BY sort,id'),products:await all(env,'SELECT * FROM products ORDER BY sort,id DESC')});
  const body=m==='POST'||m==='PUT'?await req.json():{};
  if(a==='orders'&&m==='POST')return await order(env,body);
  if(a==='login'&&m==='POST'){
   const now=Date.now(),windowMs=15*60*1000,key=await ipKey(req);
   const attempt=await env.DB.prepare('SELECT attempts,window_start,blocked_until FROM login_attempts WHERE ip_hash=?').bind(key).first();
   if(attempt&&attempt.window_start>now-windowMs&&attempt.attempts>=5)return J({error:'محاولات كثيرة. حاول بعد 15 دقيقة.'},429,{'retry-after':'900'});
   const valid=!!env.ADMIN_PASSWORD&&!!env.SESSION_SECRET&&await sign(env,String(body.password))===await sign(env,env.ADMIN_PASSWORD);
   if(!valid){
    if(!attempt||attempt.window_start<=now-windowMs)await env.DB.prepare('INSERT OR REPLACE INTO login_attempts(ip_hash,attempts,window_start,blocked_until) VALUES(?,1,?,0)').bind(key,now).run();
    else await env.DB.prepare('UPDATE login_attempts SET attempts=attempts+1,blocked_until=CASE WHEN attempts+1>=5 THEN ? ELSE 0 END WHERE ip_hash=?').bind(now+windowMs,key).run();
    return J({error:'كلمة المرور غير صحيحة'},401);
   }
   await env.DB.prepare('DELETE FROM login_attempts WHERE ip_hash=?').bind(key).run();
   const exp=String(now+288e5);
   return J({ok:1},200,{'set-cookie':`sid=${exp}.${await sign(env,exp)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`});
  }
  if(a!=='admin'||!await authed(req,env))return J({error:'غير مصرح'},401);
  if(b==='hero-image'&&m==='POST'){
   if(body.mime!=='image/webp'||typeof body.data!=='string'||! /^[A-Za-z0-9+/=]+$/.test(body.data)||body.data.length>2400000)return J({error:'الصورة غير صالحة أو حجمها كبير. اختر صورة أصغر.'},400);
   await ensureHeroTable(env);
   await env.DB.prepare('DELETE FROM hero_image_chunks').run();
   const chunks=body.data.match(/.{1,90000}/g)||[];
   for(let i=0;i<chunks.length;i++)await env.DB.prepare('INSERT INTO hero_image_chunks(chunk_index,data) VALUES(?,?)').bind(i,chunks[i]).run();
   await env.DB.prepare("UPDATE settings SET value='d1:hero' WHERE key='hero_image'").run();
   return J({ok:1,chunks:chunks.length});
  }
  if(b==='hero-image'&&m==='DELETE'){
   await ensureHeroTable(env);await env.DB.prepare('DELETE FROM hero_image_chunks').run();
   await env.DB.prepare("UPDATE settings SET value='' WHERE key='hero_image'").run();return J({ok:1});
  }
  if(b==='orders'){
   if(m==='PUT'){if(!STATUS.includes(body.status))return J({error:'حالة غير صحيحة'},400);await env.DB.prepare('UPDATE orders SET status=? WHERE id=?').bind(body.status,id).run();return J({ok:1})}
   return J(await all(env,'SELECT * FROM orders ORDER BY id DESC LIMIT 200'));
  }
  if(b==='stats')return J(await env.DB.prepare("SELECT COUNT(*) orders,SUM(status='جديد') fresh,SUM(CASE WHEN status='مكتمل' THEN total ELSE 0 END) sales,COUNT(DISTINCT phone) customers,(SELECT COUNT(*) FROM products) products FROM orders").first());
  if(b==='settings'&&m==='PUT'){if('delivery_fee' in body&&!(Number(body.delivery_fee)>=0))return J({error:'اكتب رسوم التوصيل بأرقام إنجليزية'},400);const known=await settings(env);for(const[k,v]of Object.entries(body))if(k in known)await env.DB.prepare('UPDATE settings SET value=? WHERE key=?').bind(String(v),k).run();return J({ok:1})}
  const cols=COLS[b];if(!cols)return J({error:'غير موجود'},404);
  if(m==='DELETE'){await env.DB.prepare(`DELETE FROM ${b} WHERE id=?`).bind(id).run();return J({ok:1})}
  const v=cols.map(c=>body[c]===''||body[c]===undefined?(['sort','is_offer'].includes(c)?0:c==='available'?1:null):body[c]);
  if(cols.some((c,i)=>['price','sale_price','sort'].includes(c)&&v[i]!==null&&!(Number(v[i])>=0)))return J({error:'اكتب الأسعار والترتيب بأرقام إنجليزية'},400);
  if(m==='POST')await env.DB.prepare(`INSERT INTO ${b}(${cols}) VALUES(${cols.map(()=>'?')})`).bind(...v).run();
  else if(m==='PUT')await env.DB.prepare(`UPDATE ${b} SET ${cols.map(c=>c+'=?')} WHERE id=?`).bind(...v,id).run();
  return J({ok:1});
 }catch(e){console.error(e);return J({error:'تعذر تنفيذ الطلب، راجع البيانات'},500)}
}};