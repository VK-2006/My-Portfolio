const $=id=>document.getElementById(id);
const node=(tag,text,className)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(className)el.className=className;return el;};
function safeURL(raw){if(/^\/api\/media\/[a-f0-9]{24}$/i.test(raw))return raw;try{const u=new URL(raw);return u.protocol==='https:'?u.href:'';}catch{return '';}}
function link(text,url){const href=safeURL(url);if(!href)return null;const a=node('a',text,'text-link');a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;}
function configureLink(id,url){const el=$(id);const href=safeURL(url);el.hidden=!href;if(href){el.href=href;el.target='_blank';el.rel='noopener noreferrer';}}
function chips(raw){const div=node('div','','chips');for(const item of raw.split(',').map(x=>x.trim()).filter(Boolean))div.append(node('span',item,'chip'));return div;}
function timeline(item){const card=node('article','','timeline');card.append(node('small',item.period||item.organization),node('h4',item.title));if(item.period)card.append(node('p',item.organization));if(item.description)card.append(node('p',item.description));const a=link('View certificate ↗',item.url);if(a)card.append(a);return card;}
function fill(id,items,render){const el=$(id);el.replaceChildren(...items.map(render));if(!items.length)el.append(node('p','Updates coming soon.','empty'));}
function render(data){
  const p=data.profile;$('name').textContent=p.name;$('role').textContent=p.role;$('intro').textContent=p.intro;$('about-text').textContent=p.about;$('location').textContent=p.location;
  for(const key of ['github','linkedin','resume'])configureLink(key,p[key]);
  const image=safeURL(p.photo);if(image){$('portrait').src=image;$('portrait').alt=p.name;$('portrait').hidden=false;}
  fill('projects',data.projects,item=>{
    const article=node('article','','project'),art=node('div','','project-art');const src=safeURL(item.image);
    if(src){const img=node('img');img.src=src;img.alt=item.name+' project';img.loading='lazy';art.append(img);}else art.append(node('strong',item.name));
    const body=node('div','','project-body');body.append(node('p',item.category,'eyebrow'),node('h3',item.name),node('p',item.description),chips(item.stack));
    const actions=node('div','','actions');for(const a of [link('Live project ↗',item.demo),link('Source code ↗',item.repository)])if(a)actions.append(a);if(actions.childElementCount)body.append(actions);
    article.append(art,body);return article;
  });
  fill('skills',data.skills,item=>{const card=node('article','','skill');card.append(node('h3',item.category),chips(item.items));return card;});
  fill('education',data.education,timeline);fill('experience-list',data.experience,timeline);fill('certifications',data.certifications,timeline);
}
let theme='dark';try{theme=localStorage.getItem('portfolio-theme')==='light'?'light':'dark';}catch{}
function setTheme(value){document.documentElement.dataset.theme=value;$('theme').textContent=value==='dark'?'☀':'☾';$('theme').setAttribute('aria-label',value==='dark'?'Switch to light theme':'Switch to dark theme');try{localStorage.setItem('portfolio-theme',value);}catch{}}
setTheme(theme);$('theme').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
$('menu').addEventListener('click',()=>{const open=$('navigation').classList.toggle('open');$('menu').setAttribute('aria-expanded',String(open));});
$('navigation').addEventListener('click',()=>{$('navigation').classList.remove('open');$('menu').setAttribute('aria-expanded','false');});
async function load(){try{const r=await fetch('/api/portfolio');if(!r.ok)throw Error();render(await r.json());}catch{try{const r=await fetch('content.json');if(!r.ok)throw Error();render(await r.json());}catch{$('projects').textContent='Portfolio content is temporarily unavailable.';}}}
load();
$('portrait').addEventListener('error',()=>{$('portrait').hidden=true;});
$('contact-form').addEventListener('submit',async event=>{event.preventDefault();const form=event.currentTarget,button=form.querySelector('button');button.disabled=true;$('contact-status').textContent='Sending…';try{const r=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to send.');$('contact-status').textContent=d.message;form.reset();}catch(error){$('contact-status').textContent=error instanceof SyntaxError?'Contact service is not connected yet.':error.message;}finally{button.disabled=false;}});
if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('reveal');observer.unobserve(entry.target);}},{threshold:.08});document.querySelectorAll('.section').forEach(el=>observer.observe(el));}

try{const today=new Date().toISOString().slice(0,10);if(sessionStorage.getItem('portfolio-visit')!==today){fetch('/api/visit',{method:'POST',keepalive:true}).then(r=>{if(r.ok)sessionStorage.setItem('portfolio-visit',today);}).catch(()=>{});}}catch{}
