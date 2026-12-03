const DEFAULT_MOMENT_CATEGORIES=[{id:'daily',name:'日常点滴'}];
const SITE_SETTINGS_KEY='manman-site-settings';
const MOMENT_CATEGORIES_KEY='manman-moment-categories';
let brandPreviewUrl='';

function getSiteSettings(){
  const defaults={brandTitle:'慢慢',brandMark:'慢',logoId:'site-logo'};
  try{return {...defaults,...JSON.parse(localStorage.getItem(SITE_SETTINGS_KEY)||'{}')};}
  catch{return defaults;}
}
function applySiteSettings(){
  const settings=getSiteSettings(),logoUrl=mediaCache.get(settings.logoId);
  document.title=`${settings.brandTitle} · 我们的故事`;
  $$('[data-brand-title]').forEach(node=>node.textContent=settings.brandTitle);
  $$('[data-brand-logo]').forEach(node=>{node.innerHTML=logoUrl?`<img src="${logoUrl}" alt="${escapeHTML(settings.brandTitle)} Logo">`:escapeHTML(settings.brandMark||settings.brandTitle.slice(0,1)||'♡');});
  const form=$('#site-settings-form');
  if(form){form.elements.brandTitle.value=settings.brandTitle;form.elements.brandMark.value=settings.brandMark;renderBrandImagePreview();}
}
function getMomentCategories(){
  try{const list=JSON.parse(localStorage.getItem(MOMENT_CATEGORIES_KEY)||'null');if(Array.isArray(list)&&list.length)return list.filter(c=>c&&c.id&&c.name);}
  catch{}
  return DEFAULT_MOMENT_CATEGORIES.map(category=>({...category}));
}
function getCategoryName(id){return getMomentCategories().find(c=>c.id===id)?.name||'日常点滴';}
function saveMomentCategories(categories){localStorage.setItem(MOMENT_CATEGORIES_KEY,JSON.stringify(categories));}
function renderCategorySelect(selected='daily'){
  const select=$('#editor-form')?.elements.categoryId;if(!select)return;
  const categories=getMomentCategories();select.innerHTML=categories.map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join('');
  select.value=categories.some(c=>c.id===selected)?selected:categories[0]?.id||'';
}
function renderCategorySettings(){
  const list=$('#category-list');if(!list)return;
  const categories=getMomentCategories();
  list.innerHTML=categories.map(c=>`<div class="category-row"><input aria-label="分类名称" maxlength="16" data-category-name="${escapeHTML(c.id)}" value="${escapeHTML(c.name)}"><button type="button" class="secondary-button" data-category-save="${escapeHTML(c.id)}">改名</button><button type="button" class="delete-button" data-category-delete="${escapeHTML(c.id)}" ${categories.length===1?'disabled':''}>删除</button></div>`).join('');
  renderCategorySelect($('#editor-form')?.elements.categoryId?.value||'daily');
}
function renderBrandImagePreview(){
  const preview=$('#brand-image-preview');if(!preview)return;
  const file=$('#site-settings-form').elements.brandImage.files[0];
  if(brandPreviewUrl){URL.revokeObjectURL(brandPreviewUrl);brandPreviewUrl='';}
  if(file){brandPreviewUrl=URL.createObjectURL(file);preview.innerHTML=`<img src="${brandPreviewUrl}" alt="待保存的 Logo"><span>待保存的 Logo 图片</span>`;return;}
  const url=mediaCache.get(getSiteSettings().logoId);
  preview.innerHTML=url?`<img src="${url}" alt="当前 Logo"><span>当前 Logo 图片</span>`:'<span class="brand-preview-empty">尚未上传 Logo 图片</span>';
}
function bindSiteSettings(){
  renderCategorySettings();
}
async function saveSiteSettings(ev){
  ev.preventDefault();const form=ev.currentTarget,file=form.elements.brandImage.files[0],title=form.elements.brandTitle.value.trim();
  if(file&&(!file.type.startsWith('image/')||file.size>4*1024*1024)){alert('Logo 请使用图片，且不超过 4 MB。');return;}
  if(file){try{await storeSiteLogo(file);}catch{alert('设备存储空间不足，无法保存 Logo。');return;}}
  const settings={brandTitle:title,brandMark:form.elements.brandMark.value.trim()||title.slice(0,1)||'♡',logoId:'site-logo'};
  localStorage.setItem(SITE_SETTINGS_KEY,JSON.stringify(settings));form.elements.brandImage.value='';if(brandPreviewUrl){URL.revokeObjectURL(brandPreviewUrl);brandPreviewUrl='';}applySiteSettings();
}
function addMomentCategory(ev){
  ev.preventDefault();const form=ev.currentTarget,name=form.elements.name.value.trim();if(!name)return;
  const categories=getMomentCategories();if(categories.some(c=>c.name.toLocaleLowerCase()===name.toLocaleLowerCase())){alert('这个分类已经存在。');return;}
  categories.push({id:uid(),name});saveMomentCategories(categories);form.reset();renderCategorySettings();renderMemoryGrid();
}
async function handleCategoryAction(ev){
  const save=ev.target.closest('[data-category-save]'),remove=ev.target.closest('[data-category-delete]');
  if(save){const id=save.dataset.categorySave,input=$(`[data-category-name="${CSS.escape(id)}"]`),name=input?.value.trim();if(!name)return;const categories=getMomentCategories(),category=categories.find(c=>c.id===id);if(!category)return;if(categories.some(c=>c.id!==id&&c.name.toLocaleLowerCase()===name.toLocaleLowerCase())){alert('这个分类名称已经在使用。');return;}category.name=name;saveMomentCategories(categories);renderCategorySettings();renderMemoryGrid();return;}
  if(!remove||remove.disabled)return;
  const id=remove.dataset.categoryDelete,categories=getMomentCategories(),fallback=categories.find(c=>c.id!==id);if(!fallback)return;
  const affected=entries.filter(e=>e.type==='daily'&&(e.categoryId||'daily')===id);
  if(affected.length&&!confirm(`删除分类后，${affected.length} 条回忆会移到“${fallback.name}”。继续吗？`))return;
  for(const entry of affected){entry.categoryId=fallback.id;await saveEntry(entry);}
  saveMomentCategories(categories.filter(c=>c.id!==id));if(activeFilter===id)activeFilter='all';renderCategorySettings();renderAll();
}
function updateCategoryField(){
  const field=$('#entry-category-field'),isMoment=$('#editor-form').elements.kind.value!=='place'&&$('#editor-form').elements.status.value==='daily';
  field.classList.toggle('hidden',!isMoment);
}
