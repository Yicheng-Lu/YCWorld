function imageMediaIds(entry){return (entry?.media||[]).filter(id=>mediaTypes.get(id)?.startsWith('image/'));}
function entryCoverId(entry){return imageMediaIds(entry).includes(entry?.coverId)?entry.coverId:imageMediaIds(entry)[0]||'';}
function cover(entry,extra=''){
  const url=mediaCache.get(entryCoverId(entry));
  return `<div class="memory-image ${extra}"><div class="cover-scene ${scene(entry)}">${url?`<img src="${url}" alt="${escapeHTML(entry.title)}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0">`:''}<span class="cover-emoji">${entry.emoji||'♡'}</span></div><span class="cover-badge">${entry.type==='daily'?escapeHTML(getCategoryName(entry.categoryId||'daily')):entry.status==='wishlist'?'想去看看':'旅行足迹'}</span></div>`;
}
function card(entry){return `<article class="memory-card" data-open="${escapeHTML(entry.id)}">${cover(entry)}<h3>${escapeHTML(entry.title)}</h3><div class="memory-meta">${escapeHTML(entry.location||'一个小小的瞬间')} <span>·</span> ${dateText(entry.date)}</div></article>`;}
function renderMemoryFilters(){
  const categories=getMomentCategories(),travelCount=entries.filter(e=>e.type==='travel').length;
  const filters=[{id:'all',name:'全部',count:entries.length},{id:'travel',name:'旅行足迹',count:travelCount},...categories.map(c=>({id:c.id,name:c.name,count:entries.filter(e=>e.type==='daily'&&(e.categoryId||'daily')===c.id).length}))];
  $('#memory-filters').innerHTML=filters.map(f=>`<button type="button" class="${activeFilter===f.id?'active':''}" data-filter="${escapeHTML(f.id)}">${escapeHTML(f.name)} <span>${f.count}</span></button>`).join('');
}
function renderMemoryGrid(){
  renderMemoryFilters();
  const list=entries.filter(e=>activeFilter==='all'||(activeFilter==='travel'?e.type==='travel':e.type==='daily'&&(e.categoryId||'daily')===activeFilter)).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  $('#memory-grid').innerHTML=list.map(card).join('');$('#memory-grid').style.display=list.length?'grid':'none';$('#memories-empty').classList.toggle('show',!list.length);
}
function renderPlaces(){
  const list=entries.filter(e=>e.type==='travel').sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  $('#place-list').innerHTML=list.map(e=>{const image=mediaCache.get(entryCoverId(e));return `<div class="place-row" data-open="${escapeHTML(e.id)}"><div class="place-thumb ${scene(e)}">${image?`<img src="${image}" alt="">`:e.emoji||'♡'}</div><div><strong>${escapeHTML(e.title)}</strong><small>${escapeHTML(e.location||'未命名地点')} · ${e.status==='wishlist'?'想去看看':dateText(e.date)}</small></div><i class="place-status ${e.status==='wishlist'?'wishlist':''}"></i></div>`;}).join('');$('#place-empty').style.display=list.length?'none':'block';
}
function renderEditorMedia(){
  const items=(currentEditingEntry?.media||[]).filter(id=>!removedMedia.has(id)).map(id=>({id,url:mediaCache.get(id),video:mediaTypes.get(id)?.startsWith('video/'),pending:false})).filter(m=>m.url);
  items.push(...pendingMedia.map(m=>({id:`pending:${m.id}`,url:m.url,video:m.file.type.startsWith('video/'),pending:true})));
  const preferred=items.some(m=>m.id===coverChoice)?coverChoice:items.some(m=>m.id===entryCoverId(currentEditingEntry))?entryCoverId(currentEditingEntry):items.find(m=>!m.video)?.id||'';
  $('#media-preview').innerHTML=items.map((item,index)=>`<article class="media-item ${preferred===item.id?'is-cover':''}"><div class="media-item-stage">${item.video?`<video src="${item.url}" muted playsinline></video>`:`<img src="${item.url}" alt="回忆素材 ${index+1}">`}</div><div class="media-item-actions">${!item.video?`<button type="button" data-cover-media="${escapeHTML(item.id)}">${preferred===item.id?'封面':'设为封面'}</button>`:''}<button type="button" class="media-remove" data-remove-media="${escapeHTML(item.id)}" aria-label="移除素材">移除</button></div></article>`).join('');
}
function openEditor(kind='memory',entry=null,point=null){
  pendingMedia=[];removedMedia=new Set();currentEditingEntry=entry;coverChoice=entry?.coverId||'';pendingPoint=point;
  const f=$('#editor-form');f.reset();f.elements.id.value=entry?.id||'';f.elements.syncId.value=entry?.syncId||'';f.elements.kind.value=kind;f.elements.title.value=entry?.title||'';f.elements.location.value=entry?.location||point?.location||'';f.elements.date.value=entry?.date||today();f.elements.status.value=entry?.status||(kind==='place'?'visited':'daily');f.elements.description.value=entry?.description||'';
  if(!f.elements.lat)f.insertAdjacentHTML('beforeend','<input name="lat" type="hidden"/><input name="lon" type="hidden"/>');f.elements.lat.type='hidden';f.elements.lon.type='hidden';f.elements.lat.value=point?.lat??entry?.lat??'';f.elements.lon.value=point?.lon??entry?.lon??'';f.elements.lat.required=false;f.elements.lon.required=false;
  renderCategorySelect(entry?.categoryId||getMomentCategories()[0]?.id||'daily');updateCategoryField();$('#media-input').value='';
  $('#dialog-title').textContent=entry?'修改这一刻':kind==='place'?'标记一个地方':'记下这一刻';$('#dialog-eyebrow').textContent=kind==='place'?'OUR FOOTPRINT':'A LITTLE STORY';$('#delete-entry').classList.toggle('hidden',!entry);renderEditorMedia();$('#editor-dialog').showModal();
}
function closeEditor(){if($('#editor-dialog').open)$('#editor-dialog').close();pendingMedia.forEach(m=>URL.revokeObjectURL(m.url));pendingMedia=[];removedMedia=new Set();currentEditingEntry=null;coverChoice='';pendingPoint=null;$('#media-preview').replaceChildren();}
async function submitEditor(ev){
  ev.preventDefault();const f=ev.currentTarget,id=f.elements.id.value||uid(),kind=f.elements.kind.value,old=entries.find(e=>e.id===id);
  if(pendingMedia.some(m=>m.file.size>8*1024*1024)){alert('单个文件不能超过 8 MB。');return;}
  const media=(old?.media||[]).filter(mid=>!removedMedia.has(mid)),newIds=new Map(),uploadedIds=[];
  try{for(const item of pendingMedia){const mid=await storeUpload(item.file,'moment');media.push(mid);uploadedIds.push(mid);newIds.set(item.id,mid);}}
  catch{for(const mid of uploadedIds)await deleteUpload(mid);alert('设备存储空间不足，请移除部分附件后重试。');return;}
  const type=kind==='place'||kind==='travel'?'travel':f.elements.status.value==='daily'?'daily':'travel';
  const chosen=coverChoice.startsWith('pending:')?newIds.get(coverChoice.slice(8)):coverChoice;
  const availableImages=media.filter(mid=>mediaTypes.get(mid)?.startsWith('image/'));
  const e={...(old||{}),id,type,title:f.elements.title.value.trim(),location:f.elements.location.value.trim(),date:f.elements.date.value,status:type==='daily'?'daily':f.elements.status.value==='daily'?'visited':f.elements.status.value,description:f.elements.description.value.trim(),media,coverId:availableImages.includes(chosen)?chosen:availableImages[0]||'',categoryId:type==='daily'?f.elements.categoryId.value||'daily':'',scene:old?.scene||(['scene-lake','scene-city','scene-mountain','scene-cafe'][Math.floor(Math.random()*4)]),emoji:old?.emoji||(['🌿','🌅','☕','✿'][Math.floor(Math.random()*4)]),icon:'♡'};
  if(pendingPoint){e.lon=pendingPoint.lon;e.lat=pendingPoint.lat;e.region=pendingPoint.region;}else if(kind==='place'&&f.elements.lon.value!==''&&f.elements.lat.value!==''){e.lon=Number(f.elements.lon.value);e.lat=Number(f.elements.lat.value);e.region=e.lon>=73&&e.lon<=135&&e.lat>=18&&e.lat<=54?'china':'world';}
  await saveEntry(e);for(const mid of removedMedia)await deleteUpload(mid);closeEditor();renderAll();
}
function showDetail(id){
  const e=entries.find(x=>x.id===id);if(!e)return;
  const gallery=(e.media||[]).map((mid,i)=>{const url=mediaCache.get(mid);if(!url)return '';return mediaTypes.get(mid)?.startsWith('video/')?`<video src="${url}" controls playsinline aria-label="回忆视频 ${i+1}"></video>`:`<img src="${url}" alt="回忆照片 ${i+1}">`;}).join('');
  const coverUrl=mediaCache.get(entryCoverId(e));
  $('#detail-body').innerHTML=`<div class="detail-cover ${scene(e)}">${coverUrl?`<img src="${coverUrl}" alt="${escapeHTML(e.title)} 封面">`:e.emoji||'♡'}</div><div class="eyebrow">${e.type==='daily'?escapeHTML(getCategoryName(e.categoryId||'daily')):e.status==='wishlist'?'ON OUR WISH LIST':'OUR TRAVEL JOURNAL'}</div><h2>${escapeHTML(e.title)}</h2><div class="detail-info">${escapeHTML(e.location||'一个小小的瞬间')}　·　${dateText(e.date)}</div><p class="detail-copy">${escapeHTML(e.description||'把这一刻收进我们的故事里。')}</p>${gallery?`<div class="detail-gallery">${gallery}</div>`:''}<button class="primary-button detail-edit" data-edit="${escapeHTML(e.id)}">编辑这段回忆</button>`;$('#detail-dialog').showModal();
}
async function removeEntry(){
  const id=$('#editor-form').elements.id.value,entry=entries.find(e=>e.id===id);entries=entries.filter(e=>e.id!==id);
  if(entry){for(const mid of entry.media||[])await deleteUpload(mid);await del('entries',id).catch(()=>{});}
  closeEditor();renderAll();
}
function renderAll(){
  const trips=entries.filter(e=>e.type==='travel'),memories=entries.filter(e=>e.type==='daily'||e.type==='travel'&&e.status==='visited'),wishes=trips.filter(e=>e.status==='wishlist');
  $('#trip-count').textContent=trips.filter(e=>e.status==='visited').length;$('#memory-count').textContent=memories.length;$('#map-foot-count').textContent=trips.length;$('#list-count').textContent=trips.length;
  const next=wishes[0];$('#home-next-stop').textContent=next?`${next.location||next.title} · ${next.title}`:'把一个想去的地方，写进我们的愿望清单。';$('#home-wish-count').textContent=`愿望清单 · ${wishes.length} 个目的地`;
  const recent=[...memories].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,4);$('#home-memories').innerHTML=recent.length?recent.map(card).join(''):`<div class="empty-strip">还没有回忆，先写下你们的第一个故事吧 ♡</div>`;
  renderMemoryGrid();renderPlaces();renderPins();renderHomeQuote();
}
