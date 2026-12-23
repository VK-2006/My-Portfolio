const $=id=>document.getElementById(id);
const fields={profile:['name','role','intro','about','location','github','linkedin','resume','photo','leetcode','hackerrank','learning','seoTitle','seoDescription'],projects:['name','category','description','overview','problem','features','workflow','systemFlow','architecture','dataModel','engineering','learning','limitations','stack','demo','repository','image','demoVideo','gallery','status','featured'],skills:['category','items'],education:['title','organization','period','description'],experience:['title','organization','period','description'],certifications:['title','organization','url','verify','category','period','description'],achievements:['title','organization','period','description','url'],notes:['title','category','summary','body','url'],testimonials:['name','role','quote','url']};
let token='',data=null,section='profile',dirty=false,pending=false,refreshing=null,epoch=0;
const status=text=>$('status').textContent=text;
function el(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
function label(key){return key.charAt(0).toUpperCase()+key.slice(1);}
function lock(message){
  epoch++;token='';data=null;dirty=false;section='profile';
  $('dashboard').hidden=true;$('editor').replaceChildren();$('tabs').replaceChildren();
  $('login').hidden=false;
  if(message)status(message);
}
async function request(path,options={},retry=true){
  if(options.auth&&!token)throw Error('Sign in required.');
  const requestEpoch=epoch;
  const headers={'Content-Type':'application/json',...(options.auth?{Authorization:'Bearer '+token}:{})};
  const r=await fetch(path,{method:options.method||'GET',headers,credentials:'same-origin',cache:'no-store',...(options.body?{body:JSON.stringify(options.body)}:{})});
  if(requestEpoch!==epoch)throw Error('Session ended. Sign in again.');
  if(r.status===401&&options.auth&&retry){await refresh();return request(path,options,false);}
  if(r.status===401&&options.auth){lock('Session expired. Sign in again.');throw Error('Session expired. Sign in again.');}
  let json;try{json=await r.json();}catch{throw Error('Server unavailable.');}
  if(!r.ok)throw Error(json.error||'Request failed.');return json;
}
async function refresh(){
  if(!token)throw Error('Sign in required.');
  if(!refreshing){
    const current=epoch;
    refreshing=(async()=>{
      const r=await fetch('/api/auth/refresh',{method:'POST',headers:{Authorization:'Bearer '+token},credentials:'same-origin',cache:'no-store'});
      if(current!==epoch)throw Error('Session ended.');
      if(!r.ok){if(r.status===401)lock('Session expired. Sign in again.');throw Error('Unable to verify session. Sign in again.');}
      const result=await r.json();if(typeof result.accessToken!=='string'||!result.accessToken){lock('Invalid session. Sign in again.');throw Error('Invalid session.');}
      token=result.accessToken;
    })().finally(()=>{refreshing=null;});
  }
  return refreshing;
}
async function upload(file,retry=true){
  if(file.size>2*1024*1024)throw Error('Choose a file up to 2 MB.');
  if(!['image/jpeg','image/png','image/webp','application/pdf'].includes(file.type))throw Error('Choose JPG, PNG, WebP or PDF.');
  const r=await fetch('/api/admin/media',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':file.type,'X-File-Name':encodeURIComponent(file.name)},body:file});
  if(r.status===401&&retry){await refresh();return upload(file,false);}
  if(r.status===401){lock('Session expired. Sign in again.');throw Error('Session expired. Sign in again.');}
  const result=await r.json();if(!r.ok)throw Error(result.error||'Upload failed.');return result;
}
async function enter(){const current=epoch;data=await request('/api/admin/portfolio',{auth:true});
  try{const r=await fetch('/content.json');if(r.ok){const seed=await r.json();for(const item of data.projects){const defaults=seed.projects.find(p=>p.name===item.name);for(const key of ["overview","features","architecture","learning","problem","workflow","systemFlow","dataModel","engineering","limitations"])if(item[key]===undefined)item[key]=defaults?.[key]||'';}}}catch{}
if(current!==epoch||!token)throw Error('Session ended. Sign in again.');$('login').hidden=true;$('dashboard').hidden=false;renderTabs();await render();}
function renderTabs(){const container=$('tabs');container.replaceChildren();for(const key of [...Object.keys(fields),'messages','analytics','media','sessions','activity']){const b=el('button',label(key),'button secondary');b.type='button';b.classList.toggle('active',key===section);b.setAttribute('aria-pressed',String(key===section));b.addEventListener('click',async()=>{section=key;renderTabs();await render();});container.append(b);}}
async function render(){
  $('section-title').textContent=label(section);const root=$('editor');root.replaceChildren();$('add').hidden=!fields[section]||section==='profile';
  if(section==='sessions'||section==='activity'){
    const key=section;
    try{const rows=await request('/api/admin/'+key,{auth:true});if(section!==key)return;
      if(!rows.length)root.append(el('p','No records yet.','empty'));
      for(const row of rows){const card=el('article','','editor-record');
        if(key==='activity'){card.append(el('h3',row.action),el('p',new Date(row.createdAt).toLocaleString()));}
        else{card.append(el('h3',row.current?'Current session':'Other session'),el('p','Expires '+new Date(row.expiresAt).toLocaleString()));if(!row.current){const b=el('button','Revoke session','button secondary danger');b.onclick=async()=>{if(!confirm('End this session?'))return;try{await request('/api/admin/sessions/'+row._id,{auth:true,method:'DELETE'});await render();}catch(e){status(e.message);}};card.append(b);}}
        root.append(card);
      }
    }catch(e){status(e.message);}return;
  }
  if(section==='analytics'){
    try{const data=await request('/api/admin/analytics',{auth:true});if(section!=='analytics')return;
      const cards=el('div','','skill-grid');
      for(const [name,value] of [['Total page views',data.total],['Contact messages',data.messages],['Unread messages',data.unread],['Résumé link clicks',data.resumeClicks||0]]){const c=el('article','','panel');c.append(el('p',name),el('h2',String(value)));cards.append(c);}
      root.append(cards,el('h3','Last 30 days'));
      const chart=el('div','','editor-record');const peak=Math.max(1,...data.days.map(d=>d.count));
      for(let i=29;i>=0;i--){const date=new Date(Date.now()-i*86400000).toISOString().slice(0,10);const count=data.days.find(d=>d._id===date)?.count||0;const row=el('div','','analytics-row');const meter=el('meter');meter.min=0;meter.max=peak;meter.value=count;meter.setAttribute('aria-label',date+' page views');row.append(el('span',date),meter,el('span',String(count)));chart.append(row);}root.append(chart);
      root.append(el('p','Counts are approximate page views, not unique people. No visitor identity is stored.','empty'));
    }catch(e){status(e.message);}return;
  }
  if(section==='media'){
    try{const list=await request('/api/admin/media',{auth:true});if(section!=='media')return;
      root.append(el('p','Files are public immediately after uploading. Only upload content you want to share publicly.','empty'));
      const picker=el('input');picker.type='file';picker.accept='image/jpeg,image/png,image/webp,application/pdf';
      picker.addEventListener('change',async()=>{if(!picker.files[0])return;try{await upload(picker.files[0]);status('Media uploaded.');await render();}catch(e){status(e.message);}});root.append(picker);
      for(const item of list){const card=el('article','','editor-record');card.append(el('h3',item.name),el('p',Math.ceil(item.size/1024)+' KB'));const input=el('input');input.value='/api/media/'+item._id;input.readOnly=true;const a=el('a','Open file ↗','text-link');a.href=input.value;a.target='_blank';a.rel='noopener';const b=el('button','Delete unused file','button secondary danger');b.addEventListener('click',async()=>{if(!confirm('Permanently delete this unused file?'))return;try{await request('/api/admin/media/'+item._id,{auth:true,method:'DELETE'});await render();status('File deleted.');}catch(e){status(e.message);}});card.append(input,a,b);root.append(card);}
    }catch(e){status(e.message);}return;
  }
  if(section==='messages'){
    try{const messages=await request('/api/admin/messages',{auth:true});if(section!=='messages')return;if(!messages.length)root.append(el('p','No messages yet.','empty'));for(const message of messages){const card=el('article','','editor-record');card.append(el('h3',message.name+(message.read?' · Read':' · New')),el('p',message.email),el('p',message.subject||'General inquiry'),el('small',new Date(message.createdAt).toLocaleString()),el('p',message.message,'message-text'),el('small','Email notification: '+(message.notification||'not-configured')));if(!message.read){const button=el('button','Mark read','button secondary');button.addEventListener('click',async()=>{try{await request('/api/admin/messages/'+encodeURIComponent(message._id),{method:'PATCH',auth:true});await render();}catch(e){status(e.message);}});card.append(button);}root.append(card);}}catch(e){status(e.message);}return;
  }
  const records=section==='profile'?[data.profile]:data[section];
  records.forEach((record,index)=>{const card=el('div','','editor-record');if(section!=='profile')card.append(el('h3',record.name||record.title||record.category||'New item'));for(const field of fields[section]){const l=el('label',label(field));const input=el(['description','about','intro','overview','problem','features','workflow','systemFlow','architecture','dataModel','engineering','learning','limitations','gallery','body','quote','summary'].includes(field)?'textarea':'input');input.value=record[field]||'';if(['features','workflow','dataModel','engineering'].includes(field))input.placeholder='One item per line: Title — explanation';if(field==='featured')input.placeholder='Enter yes to feature this project';if(field==='gallery')input.placeholder='One public HTTPS or uploaded media URL per line';if(field==='systemFlow')input.placeholder='One component per line: Component | Technologies';input.addEventListener('input',()=>{record[field]=input.value;dirty=true;status('Unpublished changes.');});l.append(input);card.append(l);
      if(['photo','image','resume','url'].includes(field)){const file=el('input');file.type='file';file.accept=['photo','image'].includes(field)?'image/jpeg,image/png,image/webp':'application/pdf,image/jpeg,image/png,image/webp';const hint=el('label','Upload public file (max 2 MB)');hint.append(file);file.addEventListener('change',async()=>{if(!file.files[0])return;file.disabled=true;try{const item=await upload(file.files[0]);record[field]=item.url;input.value=item.url;dirty=true;status('File uploaded publicly. Publish changes to display it.');}catch(e){status(e.message);}finally{file.disabled=false;}});card.append(hint);}}if(section!=='profile'){const b=el('button','Remove item','button secondary danger');b.addEventListener('click',()=>{data[section].splice(index,1);dirty=true;status('Unpublished changes.');render();});card.append(b);}root.append(card);});
}
$('add').addEventListener('click',()=>{if(fields[section]&&section!=='profile'){data[section].push(Object.fromEntries(fields[section].map(key=>[key,''])));dirty=true;status('Unpublished changes.');render();}});
$('login').addEventListener('submit',async event=>{event.preventDefault();if(pending)return;pending=true;const form=event.currentTarget;const button=form.querySelector('button');button.disabled=true;try{const result=await request('/api/auth/login',{method:'POST',body:Object.fromEntries(new FormData(form))});if(typeof result.accessToken!=='string'||!result.accessToken)throw Error('Server did not validate login.');token=result.accessToken;await enter();form.reset();status('Signed in.');}catch(e){lock(e.message);form.elements.password.value='';}finally{pending=false;button.disabled=false;}});
$('save').addEventListener('click',async()=>{if(pending)return;pending=true;$('save').disabled=true;try{data=await request('/api/admin/portfolio',{method:'PUT',auth:true,body:data});dirty=false;status('Changes published.');await render();}catch(e){status(e.message);}finally{pending=false;$('save').disabled=false;}});
$('draft-save').addEventListener('click',async()=>{if(pending)return;pending=true;try{await request('/api/admin/draft',{auth:true,method:'PUT',body:data});dirty=false;status('Private draft saved. Public content unchanged.');}catch(e){status(e.message);}finally{pending=false;}});
$('draft-load').addEventListener('click',async()=>{if(dirty&&!confirm('Replace unsaved edits with the saved draft?'))return;try{data=await request('/api/admin/draft',{auth:true});dirty=true;await render();status('Draft restored. Publish when ready.');}catch(e){status(e.message);}});
$('backup').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='portfolio-content.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Content JSON exported. Media files and credentials are not included.');});
$('import-content').addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;try{if(file.size>200000)throw Error('JSON file too large.');if(!confirm('Replace editor content and save as a private draft?'))return;const parsed=JSON.parse(await file.text());data=await request('/api/admin/draft',{auth:true,method:'PUT',body:parsed});dirty=true;await render();status('Validated import saved as a private draft. Not published.');}catch(e){status(e.message);}finally{event.target.value='';}});
$('logout').addEventListener('click',async()=>{if(dirty&&!confirm('Discard unpublished changes and sign out?'))return;try{await request('/api/auth/logout',{method:'POST',auth:true},false);lock('Signed out.');}catch(e){status(e.message);}});
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
// Never auto-sign in using an existing refresh cookie. A fresh login is required.
lock('Enter your admin email and password.');
async function verifySession(){if(!token||$('dashboard').hidden)return;try{await request('/api/auth/me',{auth:true});}catch(e){if(token)lock('Session could not be verified. Sign in again.');}}
setInterval(verifySession,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)verifySession();});

