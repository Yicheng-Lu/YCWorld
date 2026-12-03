const COUPLE_PROFILE_KEY='manman-couple-profile';
const ANNIVERSARIES_KEY='manman-anniversaries';
function getCoupleProfile(){
  const defaults={nameA:'小熊',nameB:'小兔',since:'2025-01-08',avatarEmojiA:'🐻',avatarEmojiB:'🐰'};
  try{return {...defaults,...JSON.parse(localStorage.getItem(COUPLE_PROFILE_KEY)||'{}')};}catch{return defaults;}
}
function dayCount(from,to=today()){
  return Math.max(1,Math.floor((Date.parse(`${to}T00:00:00Z`)-Date.parse(`${from}T00:00:00Z`))/86400000)+1);
}
function applyCoupleProfile(){
  const profile=getCoupleProfile(),avatarA=mediaCache.get(profile.avatarA),avatarB=mediaCache.get(profile.avatarB),days=dayCount(profile.since);
  $('#couple-avatar-a').innerHTML=avatarA?`<img src="${avatarA}" alt="${escapeHTML(profile.nameA)}的头像">`:escapeHTML(profile.avatarEmojiA||'🐻');
  $('#couple-avatar-b').innerHTML=avatarB?`<img src="${avatarB}" alt="${escapeHTML(profile.nameB)}的头像">`:escapeHTML(profile.avatarEmojiB||'🐰');
  $('#couple-names').textContent=`${profile.nameA} & ${profile.nameB}`;$('#mobile-couple-summary').textContent=`${profile.nameA} & ${profile.nameB} · ${days}天`;
  $('#days-count').textContent=days;$('#quote-days').textContent=days;$('#hero-days').textContent=days;
  const form=$('#couple-settings-form');if(form){form.elements.nameA.value=profile.nameA;form.elements.nameB.value=profile.nameB;form.elements.since.value=profile.since;form.elements.avatarEmojiA.value=profile.avatarEmojiA||'🐻';form.elements.avatarEmojiB.value=profile.avatarEmojiB||'🐰';
    $('#settings-avatar-a').innerHTML=avatarA?`<img src="${avatarA}" alt="当前头像">`:escapeHTML(profile.avatarEmojiA||'🐻');$('#settings-avatar-b').innerHTML=avatarB?`<img src="${avatarB}" alt="当前头像">`:escapeHTML(profile.avatarEmojiB||'🐰');}
  renderAnniversaryPage();return profile;
}
function nextYearlyDate(dateString){
  const now=new Date(`${today()}T00:00:00`),[year,month,day]=dateString.split('-').map(Number);let next=new Date(now.getFullYear(),month-1,day);
  if(next<now)next=new Date(now.getFullYear()+1,month-1,day);
  return `${next.getFullYear()}-${String(next.getMonth()+1).padStart(2,'0')}-${String(next.getDate()).padStart(2,'0')}`;
}
function getAnniversaries(){try{const dates=JSON.parse(localStorage.getItem(ANNIVERSARIES_KEY)||'[]');return Array.isArray(dates)?dates:[];}catch{return [];}}
function renderAnniversaryPage(){
  const profile=getCoupleProfile(),days=dayCount(profile.since),next=nextYearlyDate(profile.since),remaining=dayCount(today(),next)-1;
  $('#anniversary-days').textContent=`${days} 天`;
  $('#anniversary-next').textContent=remaining===0?'今天就是你们的纪念日 ♡':`下一次纪念日 ${next.replaceAll('-','.')} · 还有 ${remaining} 天`;
  const dates=[{id:'relationship',title:'在一起的日子',date:profile.since,locked:true},...getAnniversaries()].map(item=>({...item,next:nextYearlyDate(item.date)})).sort((a,b)=>a.next.localeCompare(b.next));
  $('#anniversary-list').innerHTML=dates.length?dates.map(item=>`<article class="anniversary-row"><span class="anniversary-heart">♡</span><div><strong>${escapeHTML(item.title)}</strong><small>${item.date.replaceAll('-','.')} · 下一次 ${item.next.replaceAll('-','.')}</small></div>${item.locked?'':'<button type="button" class="delete-button" data-anniversary-delete="'+escapeHTML(item.id)+'">删除</button>'}</article>`).join(''):'<p class="anniversary-empty">添加一个想一起记住的日子吧 ♡</p>';
}
function bindCoupleControls(){
  const form=$('#couple-settings-form');
  form.addEventListener('click',ev=>{const reset=ev.target.closest('[data-avatar-reset]');if(reset){const side=reset.dataset.avatarReset;form.elements[`avatarFile${side}`].value='';const emoji=form.elements[`avatarEmoji${side}`].value.trim()|| (side==='A'?'🐻':'🐰');const profile=getCoupleProfile();if(side==='A'){$('#settings-avatar-a').textContent=emoji;$('#couple-avatar-a').textContent=emoji;}else{$('#settings-avatar-b').textContent=emoji;$('#couple-avatar-b').textContent=emoji;}form.dataset[`resetAvatar${side}`]='true';}});
  form.addEventListener('submit',async ev=>{
    ev.preventDefault();const old=getCoupleProfile(),fileA=form.elements.avatarFileA.files[0],fileB=form.elements.avatarFileB.files[0],emojiA=form.elements.avatarEmojiA.value.trim()||'🐻',emojiB=form.elements.avatarEmojiB.value.trim()||'🐰';
    if([fileA,fileB].some(file=>file&&(!file.type.startsWith('image/')||file.size>4*1024*1024))){alert('头像请使用图片，单张不超过 4 MB。');return;}
    try{for(const[file,key]of[[fileA,'couple-avatar-a'],[fileB,'couple-avatar-b']])if(file){if(mediaCache.has(key))URL.revokeObjectURL(mediaCache.get(key));await put('media',{id:key,blob:file});mediaCache.set(key,URL.createObjectURL(file));mediaTypes.set(key,file.type);}}catch{alert('设备存储空间不足，无法保存头像。');return;}
    const resetA=form.dataset.resetAvatarA==='true',resetB=form.dataset.resetAvatarB==='true';
    const profile={nameA:form.elements.nameA.value.trim(),nameB:form.elements.nameB.value.trim(),since:form.elements.since.value,avatarA:fileA?'couple-avatar-a':resetA?'':old.avatarA||'',avatarB:fileB?'couple-avatar-b':resetB?'':old.avatarB||'',avatarEmojiA:emojiA,avatarEmojiB:emojiB};
    localStorage.setItem(COUPLE_PROFILE_KEY,JSON.stringify(profile));delete form.dataset.resetAvatarA;delete form.dataset.resetAvatarB;form.elements.avatarFileA.value='';form.elements.avatarFileB.value='';applyCoupleProfile();
  });
  $('#anniversary-form').addEventListener('submit',ev=>{ev.preventDefault();const form=ev.currentTarget,title=form.elements.title.value.trim(),date=form.elements.date.value;if(!title||!date)return;const dates=getAnniversaries();dates.push({id:uid(),title,date});localStorage.setItem(ANNIVERSARIES_KEY,JSON.stringify(dates));form.reset();renderAnniversaryPage();});
  $('#anniversary-list').addEventListener('click',ev=>{const button=ev.target.closest('[data-anniversary-delete]');if(!button)return;localStorage.setItem(ANNIVERSARIES_KEY,JSON.stringify(getAnniversaries().filter(item=>item.id!==button.dataset.anniversaryDelete)));renderAnniversaryPage();});
}
