const $=id=>document.getElementById(id);
const fields={profile:['name','role','intro','about','location','github','linkedin','resume','photo'],projects:['name','category','description','stack','demo','repository','image'],skills:['category','items'],education:['title','organization','period','description'],experience:['title','organization','period','description'],certifications:['title','organization','url']};
let token='',data=null,section='profile',dirty=false,pending=false;
const status=text=>$('status').textContent=text;
function el(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
function label(key){return key.charAt(0).toUpperCase()+key.slice(1);}
async function request(path,options={},retry=true){
  const headers={'Content-Type':'application/json',...(options.auth?{Authorization:'Bearer '+token}:{})};
  const r=await fetch(path,{method:options.method||'GET',headers,credentials:'same-origin',...(options.body?{body:JSON.stringify(options.body)}:{})});
  if(r.status===401&&options.auth&&retry){await refresh();return request(path,options,false);}
  let json;try{json=await r.json();}catch{throw Error('Server unavailable.');}
  if(!r.ok)throw Error(json.error||'Request failed.');return json;
}
async function refresh(){const result=await request('/api/auth/refresh',{method:'POST'});token=result.accessToken;}
async function enter(){data=await request('/api/portfolio');$('login').hidden=true;$('dashboard').hidden=false;renderTabs();await render();}
function renderTabs(){const container=$('tabs');container.replaceChildren();for(const key of [...Object.keys(fields),'messages']){const b=el('button',label(key),'button secondary');b.type='button';b.classList.toggle('active',key===section);b.setAttribute('aria-pressed',String(key===section));b.addEventListener('click',async()=>{section=key;renderTabs();await render();});container.append(b);}}
async function render(){
  $('section-title').textContent=label(section);const root=$('editor');root.replaceChildren();$('add').hidden=section==='profile'||section==='messages';
  if(section==='messages'){
    try{const messages=await request('/api/admin/messages',{auth:true});if(section!=='messages')return;if(!messages.length)root.append(el('p','No messages yet.','empty'));for(const message of messages){const card=el('article','','editor-record');card.append(el('h3',message.name+(message.read?' · Read':' · New')),el('p',message.email),el('small',new Date(message.createdAt).toLocaleString()),el('p',message.message,'message-text'));if(!message.read){const button=el('button','Mark read','button secondary');button.addEventListener('click',async()=>{try{await request('/api/admin/messages/'+encodeURIComponent(message._id),{method:'PATCH',auth:true});await render();}catch(e){status(e.message);}});card.append(button);}root.append(card);}}catch(e){status(e.message);}return;
  }
  const records=section==='profile'?[data.profile]:data[section];
  records.forEach((record,index)=>{const card=el('div','','editor-record');if(section!=='profile')card.append(el('h3',record.name||record.title||record.category||'New item'));for(const field of fields[section]){const l=el('label',label(field));const input=el(['description','about','intro'].includes(field)?'textarea':'input');input.value=record[field]||'';input.addEventListener('input',()=>{record[field]=input.value;dirty=true;status('Unpublished changes.');});l.append(input);card.append(l);}if(section!=='profile'){const b=el('button','Remove item','button secondary danger');b.addEventListener('click',()=>{data[section].splice(index,1);dirty=true;status('Unpublished changes.');render();});card.append(b);}root.append(card);});
}
$('add').addEventListener('click',()=>{if(fields[section]&&section!=='profile'){data[section].push(Object.fromEntries(fields[section].map(key=>[key,''])));dirty=true;status('Unpublished changes.');render();}});
$('login').addEventListener('submit',async event=>{event.preventDefault();if(pending)return;pending=true;const form=event.currentTarget;const button=form.querySelector('button');button.disabled=true;try{const result=await request('/api/auth/login',{method:'POST',body:Object.fromEntries(new FormData(form))});token=result.accessToken;form.reset();await enter();status('Signed in.');}catch(e){status(e.message);}finally{pending=false;button.disabled=false;}});
$('save').addEventListener('click',async()=>{if(pending)return;pending=true;$('save').disabled=true;try{data=await request('/api/admin/portfolio',{method:'PUT',auth:true,body:data});dirty=false;status('Changes published.');await render();}catch(e){status(e.message);}finally{pending=false;$('save').disabled=false;}});
$('logout').addEventListener('click',async()=>{if(dirty&&!confirm('Discard unpublished changes and sign out?'))return;try{await request('/api/auth/logout',{method:'POST'});token='';data=null;dirty=false;$('dashboard').hidden=true;$('login').hidden=false;status('Signed out.');}catch(e){status(e.message);}});
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
try{await refresh();await enter();}catch{}
