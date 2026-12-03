const DB_NAME='manman-love-journal', DB_VERSION=2;
let db, entries=[], currentView='home', mapMode='china', activeFilter='all', pendingPoint=null, pendingMedia=[], removedMedia=new Set(), currentEditingEntry=null, coverChoice='', mediaCache=new Map(), mediaTypes=new Map(), offlineMapData=null, mapZoom=1, mapOffsetX=0, mapOffsetY=0;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const seedEntries=[
 {id:'seed-hz',type:'travel',title:'西湖边的晚风',location:'杭州 · 西湖',date:'2025-09-18',status:'visited',description:'沿着湖边慢慢走，天色一点点变成橘粉色。你买了桂花糕，我们坐在长椅上分享，风里都是甜甜的味道。',lon:120.15,lat:30.25,region:'china',scene:'scene-lake',emoji:'🌅',icon:'♡'},
 {id:'seed-cq',type:'travel',title:'山城夜景',location:'重庆 · 洪崖洞',date:'2025-06-02',status:'visited',description:'第一次一起坐长江索道。夜晚的山城亮起万家灯火，你说像一颗倒过来的星星。',lon:106.55,lat:29.56,region:'china',scene:'scene-city',emoji:'🌃',icon:'♡'},
 {id:'seed-xm',type:'travel',title:'海边看日出',location:'厦门 · 环岛路',date:'2025-03-14',status:'visited',description:'为了看日出定了六点的闹钟，结果你先醒了。海风有一点点凉，但牵着手就刚刚好。',lon:118.08,lat:24.48,region:'china',scene:'scene-lake',emoji:'🌊',icon:'♡'},
 {id:'seed-wish',type:'travel',title:'想和你去看雪',location:'北海道 · 日本',date:'',status:'wishlist',description:'想一起泡温泉、吃热腾腾的拉面，看看冬天是什么样子。',lon:142.86,lat:43.22,region:'world',scene:'scene-mountain',emoji:'❄️',icon:'✦'},
 {id:'seed-daily',type:'daily',title:'一起做的第一顿晚餐',location:'我们的家',date:'2025-08-09',status:'daily',description:'虽然最后番茄炒蛋有一点点咸，但你说这是最好吃的一餐。下次我们还要一起做饭。',scene:'scene-cafe',emoji:'🍳',icon:'♡'},
 {id:'seed-cafe',type:'daily',title:'周末的咖啡时间',location:'街角咖啡店',date:'2025-07-20',status:'daily',description:'没有计划的周末最舒服。两杯拿铁，一本书，还有你。',scene:'scene-cafe',emoji:'☕',icon:'♡'}
];
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains('entries'))d.createObjectStore('entries',{keyPath:'id'});if(!d.objectStoreNames.contains('media'))d.createObjectStore('media',{keyPath:'id'});if(!d.objectStoreNames.contains('uploadImages'))d.createObjectStore('uploadImages',{keyPath:'id'});if(!d.objectStoreNames.contains('uploadVideos'))d.createObjectStore('uploadVideos',{keyPath:'id'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function tx(store,mode,fn){return new Promise((resolve,reject)=>{const t=db.transaction(store,mode),s=t.objectStore(store);let req=fn(s);if(req){req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);}else{t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);}})}
const getAll=store=>tx(store,'readonly',s=>s.getAll());
const put=(store,value)=>tx(store,'readwrite',s=>s.put(value));
const del=(store,id)=>tx(store,'readwrite',s=>s.delete(id));
function uid(){return crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(16).slice(2)}`;}
function saveEntry(e){const i=entries.findIndex(x=>x.id===e.id);if(i<0)entries.unshift(e);else entries[i]=e;return put('entries',e).catch(()=>{});}
function escapeHTML(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function dateText(s){if(!s)return '待出发';const d=new Date(`${s}T00:00:00`);return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;}
function scene(e){return e.scene||'scene-lake';}

function uploadStoreFor(file){return file.type.startsWith('video/')?'uploadVideos':'uploadImages';}
async function storeUpload(file,category='moment'){const id=uid(),store=uploadStoreFor(file);await put(store,{id,blob:file,category,mimeType:file.type,name:file.name||'',createdAt:new Date().toISOString()});mediaCache.set(id,URL.createObjectURL(file));mediaTypes.set(id,file.type);return id;}
async function storeSiteLogo(file){const id='site-logo',old=mediaCache.get(id);if(old)URL.revokeObjectURL(old);await put('uploadImages',{id,blob:file,category:'branding',mimeType:file.type,name:file.name||'',createdAt:new Date().toISOString()});mediaCache.set(id,URL.createObjectURL(file));mediaTypes.set(id,file.type);return id;}
async function deleteUpload(id){await Promise.all(['media','uploadImages','uploadVideos'].map(store=>del(store,id).catch(()=>{})));const url=mediaCache.get(id);if(url)URL.revokeObjectURL(url);mediaCache.delete(id);mediaTypes.delete(id);}
async function loadMediaCache(){const stores=['media','uploadImages','uploadVideos'];const groups=await Promise.all(stores.map(getAll));for(const group of groups)for(const item of group){if(item.blob){mediaCache.set(item.id,URL.createObjectURL(item.blob));mediaTypes.set(item.id,item.mimeType||item.blob.type||'');}}}