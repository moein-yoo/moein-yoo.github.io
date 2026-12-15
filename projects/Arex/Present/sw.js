/* Decrypting service worker for the encrypted static copy. Content is AES-256-GCM; the key never leaves this browser. */
const BP=new URL(self.registration.scope).pathname, XP=BP+'x/';
let KEY=null,MAN=null,waitKey=null;const mem=new Map();let memBytes=0;const LIMIT=90e6,inflight=new Map();
const b64d=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function blob(id){const r=await fetch(BP+'b/'+id);if(!r.ok)throw new Error('blob '+r.status);return new Uint8Array(await r.arrayBuffer())}
async function dec(k,u){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},k,u.slice(12)))}
async function setKey(raw){try{const k=await crypto.subtle.importKey('raw',b64d(raw),'AES-GCM',false,['decrypt']);
 const h=await (await fetch(BP+'h.json',{cache:'no-cache'})).json();const m=JSON.parse(new TextDecoder().decode(await dec(k,await blob(h.m))));
 if(MAN&&MAN.b!==m.b){mem.clear();memBytes=0}KEY=k;MAN=m;return true}catch(e){return false}}
function ask(c){return new Promise(res=>{const ch=new MessageChannel();const t=setTimeout(()=>res(null),2500);ch.port1.onmessage=e=>{clearTimeout(t);res(e.data&&e.data.raw||null)};try{c.postMessage({type:'needKey'},[ch.port2])}catch(x){clearTimeout(t);res(null)}})}
async function ensure(){if(KEY&&MAN)return true;if(!waitKey)waitKey=(async()=>{const cl=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 const top=cl.filter(c=>{const p=new URL(c.url).pathname;return c.frameType==='top-level'&&(p===BP||p===BP+'index.html')});
 for(const c of top){const raw=await ask(c);if(raw&&await setKey(raw))return true}return false})().finally(()=>{waitKey=null});return waitKey}
self.addEventListener('message',e=>{const d=e.data||{},port=e.ports&&e.ports[0];
 if(d.type==='key')setKey(d.raw).then(ok=>port&&port.postMessage({ok}));
 else if(d.type==='lock'){KEY=null;MAN=null;mem.clear();memBytes=0;port&&port.postMessage({ok:true})}});
async function plain(ent){if(mem.has(ent.i))return mem.get(ent.i);if(inflight.has(ent.i))return inflight.get(ent.i);
 const p=(async()=>{const u=await dec(KEY,await blob(ent.i));if(u.byteLength<20e6){while(memBytes+u.byteLength>LIMIT&&mem.size){const k=mem.keys().next().value;memBytes-=mem.get(k).byteLength;mem.delete(k)}mem.set(ent.i,u);memBytes+=u.byteLength}return u})().finally(()=>inflight.delete(ent.i));
 inflight.set(ent.i,p);return p}
function locked(req){if(req.mode==='navigate')return new Response('<!doctype html><meta charset=utf-8><script>top.location.href='+JSON.stringify(BP)+'</script>',{headers:{'Content-Type':'text/html; charset=utf-8'}});return new Response('locked',{status:403})}
async function serve(req,p){if(p.endsWith('/'))p+='index.html';
 if(!(await ensure()))return locked(req);const ent=MAN.f[p];
 if(!ent){if(p.startsWith('/api/'))return new Response('{}',{status:404,headers:{'Content-Type':'application/json'}});return req.mode==='navigate'?new Response('not found',{status:404}):fetch(req)}
 let u;try{u=await plain(ent)}catch(e){return new Response('decrypt error',{status:500})}
 const H={'Content-Type':ent.t,'Accept-Ranges':'bytes','Cache-Control':'no-store','X-Robots-Tag':'noindex'};const rg=req.headers.get('range');
 if(rg){const m=/bytes=(\d*)-(\d*)/.exec(rg);if(m){const L=u.byteLength;let s,en;if(m[1]===''){s=Math.max(0,L-(+m[2]||0));en=L-1}else{s=+m[1];en=m[2]===''?L-1:Math.min(+m[2],L-1)}
  if(s>=L)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+L}});
  return new Response(u.slice(s,en+1),{status:206,headers:Object.assign(H,{'Content-Range':'bytes '+s+'-'+en+'/'+L,'Content-Length':String(en-s+1)})})}}
 return new Response(u,{headers:Object.assign(H,{'Content-Length':String(u.byteLength)})})}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin)return;let p=null;
 if(u.pathname.startsWith(XP))p='/'+u.pathname.slice(XP.length);
 else if(!u.pathname.startsWith(BP)&&e.request.mode!=='navigate')p=u.pathname;
 if(p===null)return;try{p=decodeURIComponent(p)}catch(x){}e.respondWith(serve(e.request,p))});
