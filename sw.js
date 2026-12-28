// Tải các file đã khóa, mở khóa trên máy rồi đưa cho app. File tải rồi được giữ lại để dùng khi không có mạng.
const KHUNG=['./','manifest.webmanifest','logo2-180.png','logo2-192.png','logo2-512.png'];
const LOAI={html:'text/html;charset=utf-8',js:'text/javascript;charset=utf-8',png:'image/png',mp3:'audio/mpeg',woff2:'font/woff2',json:'application/json'};
const G=new URL('./',self.location).href,u=p=>new URL(p,G).href;
let K,M;
const kho=()=>caches.open('du-lieu'),so=()=>caches.open('so');
async function khoa(){if(K)return K;const r=await(await caches.open('khoa')).match(u('khoa'));if(!r)return null;return K=await crypto.subtle.importKey('raw',await r.arrayBuffer(),'AES-GCM',false,['decrypt'])}
async function mo(buf){const b=new Uint8Array(buf);return crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},await khoa(),b.subarray(12))}
const doc=async r=>JSON.parse(new TextDecoder().decode(await mo(await r.arrayBuffer())));
const lay=async ten=>{const r=await fetch(u('f/'+ten));if(!r.ok)throw Error('Thiếu '+ten);return r};
async function tep(ten){const c=await kho(),k=u('f/'+ten);let r=await c.match(k);if(!r){r=await lay(ten);try{await c.put(k,r.clone())}catch{}}return r.arrayBuffer()}
async function bang(){if(M)return M;const r=await(await so()).match(u('m'));return M=r?await doc(r):null}
// Bản mới chỉ được dùng khi phần lõi (trang, dữ liệu chữ, phông) đã tải xong
async function hoi(){const r=await fetch(u('m.bin'),{cache:'no-store'});if(!r.ok)throw 0;const s=await so(),b=await r.clone().arrayBuffer(),cu=await s.match(u('m'));
if(cu){const x=new Uint8Array(await cu.arrayBuffer()),y=new Uint8Array(b);if(x.length==y.length&&x.every((v,i)=>v==y[i])){await s.delete(u('cho'));return false}}
const m=await doc(new Response(b)),loi=Object.entries(m.f).filter(([p])=>/\.(html|js|woff2)$/.test(p));await Promise.all(loi.map(([,v])=>tep(v[0])));
await s.put(u('cho'),new Response(b));return true}
async function doi(){const s=await so(),r=await s.match(u('cho'));if(!r)return;await s.put(u('m'),r);await s.delete(u('cho'));M=null;const m=await bang(),giu=new Set(Object.values(m.f).map(v=>u('f/'+v[0]))),c=await kho();for(const k of await c.keys())if(!giu.has(k.url))await c.delete(k)}
async function trang(e){if(!await khoa())return Response.redirect(u('./'),302);await doi();if(!await bang()){await hoi();await doi()}else e.waitUntil(hoi().then(async x=>{if(x)for(const c of await self.clients.matchAll())c.postMessage('moi')}).catch(()=>{}));return dua('app.html')}
async function dua(p){const m=await bang(),v=m?.f[p];if(!v)return null;return new Response(await mo(await tep(v[0])),{headers:{'Content-Type':LOAI[p.split('.').pop()]||'application/octet-stream','Cache-Control':'no-store'}})}
// Safari trên iPhone xin file tiếng theo từng khúc (Range), phải trả đúng khúc đó thì mới phát được
async function phan(q,r){const m=/^bytes=(\d*)-(\d*)$/.exec(q.headers.get('range')||'');if(!r||!m||m[1]+m[2]=='')return r;const b=await r.arrayBuffer(),n=b.byteLength,a=m[1]?+m[1]:Math.max(0,n-m[2]),z=m[1]&&m[2]?Math.min(+m[2],n-1):n-1,h=new Headers(r.headers);if(a>z){h.set('Content-Range','bytes */'+n);return new Response('',{status:416,headers:h})}
h.set('Accept-Ranges','bytes');h.set('Content-Range',`bytes ${a}-${z}/${n}`);h.set('Content-Length',z-a+1);return new Response(b.slice(a,z+1),{status:206,headers:h})}
async function danhsach(){const m=await bang(),co=new Set((await(await kho()).keys()).map(k=>k.url));return Response.json(Object.entries(m?.f||{}).map(([p,v])=>[p,v[1],co.has(u('f/'+v[0]))?1:0]))}
async function vo(q,p){const c=await caches.open('khung');try{const r=await fetch(q,{signal:AbortSignal.timeout(4000)});if(r.ok)await c.put(u(p),r.clone());return r}catch(x){const r=await c.match(u(p));if(r)return r;throw x}}
self.addEventListener('install',e=>e.waitUntil(caches.open('khung').then(c=>c.addAll(KHUNG.map(u))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
// Trang mở xong mới hỏi: có thể bản mới đã tải xong trước khi trang kịp nghe tin
self.addEventListener('message',e=>{if(e.data=='cho')e.waitUntil(so().then(s=>s.match(u('cho'))).then(r=>{if(r)e.source.postMessage('moi')}))});
self.addEventListener('fetch',e=>{const q=e.request,l=new URL(q.url);if(q.method!='GET'||!l.href.startsWith(G))return;const p=decodeURIComponent(l.pathname.slice(new URL(G).pathname.length));
if(p=='app.html'){e.respondWith(trang(e).catch(()=>Response.redirect(u('./'),302)));return}
if(p=='ds.json'){e.respondWith(danhsach());return}
if(p==''||p=='index.html'){e.respondWith(vo(q,'./'));return}
if(KHUNG.includes(p)){e.respondWith(vo(q,p));return}
if(p=='m.bin'||p=='sw.js'||p.startsWith('f/'))return;
e.respondWith((async()=>{try{return await phan(q,await dua(p))||new Response('',{status:404})}catch{return new Response('',{status:503})}})())});
