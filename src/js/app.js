function nav(view){currentView=view;$$('.view').forEach(v=>v.classList.toggle('active',v.id===`view-${view}`));$$('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));if(view==='travel'){drawMap();renderPins();}if(view==='settings'){renderCategorySettings();}}
function bindEvents(){$$('.nav-item,.mobile-nav button').forEach(b=>b.addEventListener('click',()=>nav(b.dataset.view)));$$('[data-goto]').forEach(b=>b.addEventListener('click',()=>nav(b.dataset.goto)));$('#top-add').addEventListener('click',()=>openEditor('memory'));$('#add-place').addEventListener('click',()=>openEditor('place'));$('#add-memory').addEventListener('click',()=>openEditor('memory'));$$('[data-action="add-memory"]').forEach(b=>b.addEventListener('click',()=>openEditor('memory')));$$('[data-map]').forEach(b=>b.addEventListener('click',()=>{$$('[data-map]').forEach(x=>x.classList.toggle('active',x===b));mapMode=b.dataset.map;mapZoom=1;mapOffsetX=0;mapOffsetY=0;drawMap();renderPins();}));$('#memory-filters').addEventListener('click',ev=>{const button=ev.target.closest('[data-filter]');if(!button)return;$$('[data-filter]').forEach(x=>x.classList.toggle('active',x===button));activeFilter=button.dataset.filter;renderMemoryGrid();});
  $('#map-pins').addEventListener('mouseover',ev=>{const p=ev.target.closest('[data-pin]');if(p)showTooltip(p.dataset.pin,p);});$('#map-pins').addEventListener('mouseout',ev=>{if(ev.target.closest('[data-pin]'))$('#map-tooltip').classList.remove('show');});$('#map-pins').addEventListener('click',ev=>{const p=ev.target.closest('[data-pin]');if(p){ev.stopPropagation();showDetail(p.dataset.pin);}});
  document.body.addEventListener('click',ev=>{const c=ev.target.closest('[data-open]');if(c)showDetail(c.dataset.open);const edit=ev.target.closest('[data-edit]');if(edit){const e=entries.find(x=>x.id===edit.dataset.edit);$('#detail-dialog').close();openEditor(e.type==='travel'?'place':'memory',e);}});
  $('#editor-form').addEventListener('submit',submitEditor);$('#close-dialog').addEventListener('click',closeEditor);$('#cancel-dialog').addEventListener('click',closeEditor);$('#delete-entry').addEventListener('click',removeEntry);$('#close-detail').addEventListener('click',()=>$('#detail-dialog').close());
  $('#media-input').addEventListener('change',ev=>{for(const file of ev.target.files)pendingMedia.push({id:uid(),file,url:URL.createObjectURL(file)});ev.target.value='';renderEditorMedia();});
  $('#media-preview').addEventListener('click',ev=>{const remove=ev.target.closest('[data-remove-media]'),choose=ev.target.closest('[data-cover-media]');if(remove){const id=remove.dataset.removeMedia;if(id.startsWith('pending:')){const key=id.slice(8),item=pendingMedia.find(m=>m.id===key);if(item)URL.revokeObjectURL(item.url);pendingMedia=pendingMedia.filter(m=>m.id!==key);}else removedMedia.add(id);if(coverChoice===id||coverChoice===`pending:${id.slice(8)}`)coverChoice='';renderEditorMedia();return;}if(choose){coverChoice=choose.dataset.coverMedia;renderEditorMedia();}});
  $('#editor-form').elements.status.addEventListener('change',updateCategoryField);$('#site-settings-form').addEventListener('submit',saveSiteSettings);$('#site-settings-form').elements.brandImage.addEventListener('change',renderBrandImagePreview);$('#category-form').addEventListener('submit',addMomentCategory);$('#category-list').addEventListener('click',handleCategoryAction);
  $('#editor-dialog').addEventListener('click',ev=>{if(ev.target===$('#editor-dialog'))closeEditor();});$('#detail-dialog').addEventListener('click',ev=>{if(ev.target===$('#detail-dialog'))$('#detail-dialog').close();});
}
async function init(){
  try{
    db=await openDB();entries=await getAll('entries');
    if(!entries.length){entries=seedEntries;await Promise.all(entries.map(e=>put('entries',e)));}
    const seedCoords={'seed-hz':[120.15,30.25],'seed-cq':[106.55,29.56],'seed-xm':[118.08,24.48],'seed-wish':[142.86,43.22]};
    for(const e of entries){
      if(e.type!=='travel'||Number.isFinite(e.lon)&&Number.isFinite(e.lat))continue;
      const known=seedCoords[e.id];
      if(known){e.lon=known[0];e.lat=known[1];e.region=e.id==='seed-wish'?'world':'china';}
      else if(Number.isFinite(e.x)&&Number.isFinite(e.y)){
        if(e.region==='world'){e.lon=e.x*360-180;e.lat=90-e.y*180;}
        else{e.lon=73+e.x*62;e.lat=54-e.y*36;e.region='china';}
      }else continue;
      await put('entries',e);
    }
    await loadMediaCache();
  }catch(e){console.error('本地存储不可用',e);entries=seedEntries;}
  $('#today-label').textContent=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(new Date());
  applyCoupleProfile();
  applySiteSettings();renderCategorySettings();
  try{const [world,china,worldProvinces,cities]=await Promise.all([fetch('./assets/maps/world-countries.json').then(r=>{if(!r.ok)throw Error('world map');return r.json();}),fetch('./assets/maps/china-provinces.json').then(r=>{if(!r.ok)throw Error('China map');return r.json();}),fetch('./assets/maps/world-provinces.json').then(r=>{if(!r.ok)throw Error('province map');return r.json();}),fetch('./assets/maps/cities.json').then(r=>{if(!r.ok)throw Error('city map');return r.json();})]);offlineMapData={world:world.features,china:china.features,worldProvinces:worldProvinces.features,cities:cities.features};}
  catch(e){console.error('离线地图数据加载失败',e);offlineMapData=null;}
  drawMap();renderAll();bindEvents();bindMapControls();bindCoupleControls();bindSiteSettings();bindQuoteControls();
}
init();
