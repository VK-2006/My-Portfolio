const $=id=>document.getElementById(id);
const node=(tag,text,className)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(className)el.className=className;return el;};
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer=window.matchMedia('(hover: hover) and (pointer: fine)');
const detailFields=["overview","features","architecture","learning","problem","workflow","systemFlow","dataModel","engineering","limitations"];
let portfolio=null,filter='All',lastDialogTrigger=null;
function safeURL(raw){if(/^\/api\/media\/[a-f0-9]{24}$/i.test(raw))return raw;try{const u=new URL(raw);return u.protocol==='https:'?u.href:'';}catch{return '';}}
function link(text,url,className='text-link'){const href=safeURL(url);if(!href)return null;const a=node('a',text,className);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;}
function configureLink(id,url){const el=$(id);const href=safeURL(url);el.hidden=!href;if(href){el.href=href;el.target='_blank';el.rel='noopener noreferrer';}}
function list(raw=''){return raw.split(/[,\n]/).map(x=>x.trim()).filter(Boolean);}
function chips(raw){const div=node('div','','chips');for(const item of list(raw))div.append(node('span',item,'chip'));return div;}
function multiline(raw=''){return raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);}
function enrich(data,seed){return {...data,projects:data.projects.map(item=>{const fallback=seed?.projects?.find(p=>p.name===item.name)||{};return {...item,...Object.fromEntries(detailFields.map(key=>[key,item[key]??fallback[key]??'']))};})};}
function timeline(item){const card=node('article','','timeline interactive-card');card.append(node('small',item.period||item.organization),node('h4',item.title));if(item.period)card.append(node('p',item.organization));if(item.description)card.append(node('p',item.description));const a=link('View certificate ↗',item.url);if(a)card.append(a);return card;}
function fill(id,items,render){const el=$(id);el.replaceChildren(...items.map(render));if(!items.length)el.append(node('p','Updates coming soon.','empty'));}
function art(item,index){
  const box=node('div','','project-art');
  box.dataset.project=item.repository==='https://github.com/VK-2006/My-Portfolio'?'portfolio':index%2?'violet':'green';const src=safeURL(item.image);
  function concept(){const visual=node('div','','project-visual');visual.setAttribute('aria-hidden','true');
    const top=node('div','','visual-top');top.append(node('span','● ● ●'),node('span',item.category||'Project'));
    const inner=node('div','','visual-inner');inner.append(node('strong',item.name),node('div','','visual-bars'));
    const panels=node('div','','visual-panels');for(const name of multiline(item.features).slice(0,3).map(value=>value.split(' — ')[0])){panels.append(node('div',name,'visual-panel'));}
    if(!panels.childElementCount)for(const name of list(item.stack).slice(0,3))panels.append(node('div',name,'visual-panel'));
    visual.append(top,inner,panels);box.replaceChildren(visual);}
  if(src){const img=node('img');img.src=src;img.alt=item.name+' project';img.loading='lazy';img.addEventListener('error',concept,{once:true});box.append(img);}else concept();
  return box;
}
function caseItem(value, separator=' — '){
  const index=value.indexOf(separator);
  return index<0?[value,'']:[value.slice(0,index),value.slice(index+separator.length)];
}
function openProject(item,trigger){
  lastDialogTrigger=trigger;const dialog=$('project-dialog'),content=$('dialog-content');
  const head=node('header','','dialog-hero case-hero');
  const title=node('h2',item.name);title.id='dialog-title';
  head.append(node('p',item.category,'eyebrow'),title,node('p',item.overview||item.description,'dialog-intro'),chips(item.stack));
  const actions=node('div','','actions case-actions');
  for(const a of [link('Visit live project ↗',item.demo,'button primary'),link('View source code ↗',item.repository,'button secondary')])if(a)actions.append(a);
  if(actions.childElementCount)head.append(actions);
  const nav=node('nav','','case-nav');nav.setAttribute('aria-label','Case study sections');
  const body=node('div','','case-body');
  function section(id,label,value,kind='text'){
    if(!value?.trim())return;
    const block=node('section','','detail-block case-section');block.id='case-'+id;
    block.append(node('h3',label));
    if(kind==='text')block.append(node('p',value));
    else if(kind==='flow'){
      const flow=node('ol','','case-system-flow');
      for(const val of multiline(value)){const [name,detail]=caseItem(val,' | ');const step=node('li','','system-step');step.append(node('strong',name));if(detail)step.append(node('small',detail));flow.append(step);}
      block.append(flow);
    }else{
      const list=node(kind==='steps'?'ol':'ul','','case-list '+(kind==='steps'?'case-steps':'case-grid'));
      for(const val of multiline(value)){const [name,detail]=caseItem(val);const li=node('li','','case-item');li.append(node('strong',name));if(detail)li.append(node('p',detail));list.append(li);}
      block.append(list);
    }
    body.append(block);
    const button=node('button',label,'case-nav-button');button.type='button';
    button.addEventListener('click',()=>{const top=block.getBoundingClientRect().top-dialog.getBoundingClientRect().top+dialog.scrollTop-nav.offsetHeight-$('dialog-close').parentElement.offsetHeight-18;dialog.scrollTo({top:Math.max(0,top),behavior:reduced.matches?'instant':'smooth'});});
    nav.append(button);
  }
  section('problem','Problem & objective',item.problem);
  section('features','Core features',item.features,'grid');
  section('workflow','How it works',item.workflow,'steps');
  section('system','System architecture',item.systemFlow,'flow');
  section('architecture',item.systemFlow?'Technical implementation':'Technical architecture',item.architecture);
  section('data','Data model',item.dataModel,'grid');
  section('engineering','Engineering decisions',item.engineering,'grid');
  section('learning','Learning outcomes',item.learning);
  section('limitations','Scope & limitations',item.limitations);
  if(safeURL(item.image)){const figure=node('figure','','case-screenshot');const img=node('img');img.src=safeURL(item.image);img.alt=item.name+' project screenshot';figure.append(img);img.addEventListener('error',()=>figure.remove(),{once:true});head.append(figure);}
  content.replaceChildren(head,nav,body);if(!nav.childElementCount)nav.hidden=true;
  dialog.showModal();dialog.scrollTop=0;document.body.classList.add('dialog-open');$('dialog-close').focus({preventScroll:true});
}
function renderProjects(){
  const items=portfolio.projects.filter(item=>filter==='All'||item.category===filter);
  $('project-count').textContent=items.length+' '+(items.length===1?'project':'projects');
  fill('projects',items,item=>{
    const article=node('article','','project interactive-card');const body=node('div','','project-body');
    const category=node('p',item.category,'eyebrow');body.append(category,node('h3',item.name),node('p',item.description),chips(item.stack));
    const highlights=multiline(item.features).slice(0,2).map(value=>value.split(' — ')[0]);
    if(highlights.length){const ul=node('ul','','project-highlights');for(const value of highlights)ul.append(node('li',value));body.append(ul);}
    const actions=node('div','','actions');const detail=node('button','Explore case study ↗','button secondary detail-button');detail.type='button';detail.addEventListener('click',()=>openProject(item,detail));actions.append(detail);
    for(const a of [link('Live ↗',item.demo),link('Code ↗',item.repository)])if(a)actions.append(a);
    body.append(actions);article.append(art(item,portfolio.projects.indexOf(item)),body);return article;
  });
  setupCards($('projects'));
  observeMotion($('projects'));
}
function renderFilters(){
  const categories=['All',...new Set(portfolio.projects.map(p=>p.category).filter(Boolean))];
  if(!categories.includes(filter))filter='All';
  $('project-filters').replaceChildren(...categories.map(category=>{const button=node('button',category,'filter-button');button.type='button';button.setAttribute('aria-pressed',String(filter===category));button.addEventListener('click',()=>{filter=category;for(const b of $('project-filters').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.textContent===filter));renderProjects();});return button;}));
}
const skillDescriptions={'Internship & training':'Technologies covered during formal full-stack training and internship.',Backend:'Application logic, API design and secure authentication.',Frontend:'Responsive interfaces and browser-side interactions.',Databases:'Data modelling, storage and queries.','Programming & tools':'Problem solving, version control and development workflows.'};
function render(data){
  portfolio=data;const p=data.profile;$('name').textContent=p.name;$('role').textContent=p.role;$('intro').textContent=p.intro;$('about-text').textContent=p.about;$('location').textContent=p.location;
  for(const key of ['github','linkedin','resume'])configureLink(key,p[key]);
  const image=safeURL(p.photo);if(image){$('portrait').src=image;$('portrait').alt=p.name;$('portrait').hidden=false;}
  const technologies=[...new Set(data.skills.flatMap(skill=>list(skill.items)))].slice(0,10);
  $('toolkit').replaceChildren(...technologies.map(text=>node('span',text)));
  renderFilters();renderProjects();
  fill('skills',data.skills,(item)=>{const card=node('article','','skill interactive-card');const count=list(item.items).length;const header=node('div','','skill-heading');header.append(node('h3',item.category),node('span',String(count),'skill-count'));card.append(header);if(skillDescriptions[item.category])card.append(node('p',skillDescriptions[item.category],'skill-description'));card.append(chips(item.items));return card;});
  fill('education',data.education,timeline);fill('experience-list',data.experience,timeline);fill('certifications',data.certifications,timeline);
  renderOverview(data);
  setupCards(document);
  observeMotion(document);
}
function setupCards(root){
  for(const card of root.querySelectorAll('.interactive-card:not([data-motion])')){
    card.dataset.motion='true';
    card.addEventListener('pointermove',event=>{if(reduced.matches||!finePointer.matches)return;const rect=card.getBoundingClientRect();const x=Math.max(0,Math.min(100,(event.clientX-rect.left)/rect.width*100)),y=Math.max(0,Math.min(100,(event.clientY-rect.top)/rect.height*100));card.style.setProperty('--mx',x+'%');card.style.setProperty('--my',y+'%');card.style.setProperty('--ry',((x-50)*.07)+'deg');card.style.setProperty('--rx',((50-y)*.07)+'deg');});
    card.addEventListener('pointerleave',()=>{card.style.removeProperty('--mx');card.style.removeProperty('--my');card.style.setProperty('--ry','0deg');card.style.setProperty('--rx','0deg');});
  }
}
let theme='dark';try{theme=localStorage.getItem('portfolio-theme')==='light'?'light':'dark';}catch{}
function setTheme(value){document.documentElement.dataset.theme=value;$('theme').textContent=value==='dark'?'☀':'☾';$('theme').setAttribute('aria-label',value==='dark'?'Switch to light theme':'Switch to dark theme');try{localStorage.setItem('portfolio-theme',value);}catch{}}
setTheme(theme);$('theme').addEventListener('click',()=>{
  setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
  if(!reduced.matches&&$('theme').animate)$('theme').animate([{scale:'.85',rotate:'-25deg'},{scale:'1.15',rotate:'12deg'},{scale:'1',rotate:'0deg'}],{duration:340,easing:'cubic-bezier(.2,.8,.3,1)'});
});
const closeMenu=()=>{$('navigation').classList.remove('open');$('menu').setAttribute('aria-expanded','false');};
const menuGlyph=node('span','','menu-glyph');menuGlyph.setAttribute('aria-hidden','true');menuGlyph.append(node('i'),node('i'),node('i'));$('menu').append(menuGlyph);
document.addEventListener('pointerdown',event=>{if($('navigation').classList.contains('open')&&!$('site-header').contains(event.target))closeMenu();},{passive:true});
window.matchMedia('(min-width:801px)').addEventListener('change',event=>{if(event.matches)closeMenu();});
$('menu').addEventListener('click',()=>{const open=$('navigation').classList.toggle('open');$('menu').setAttribute('aria-expanded',String(open));});
$('navigation').addEventListener('click',closeMenu);
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&$('navigation').classList.contains('open')){closeMenu();$('menu').focus();}});
$('dialog-close').addEventListener('click',()=>$('project-dialog').close());
$('project-dialog').addEventListener('click',event=>{if(event.target===$('project-dialog'))$('project-dialog').close();});
$('project-dialog').addEventListener('close',()=>{document.body.classList.remove('dialog-open');lastDialogTrigger?.focus();});
async function readContent(url){try{const r=await fetch(url);if(!r.ok)return null;return await r.json();}catch{return null;}}
async function load(){
  const [live,seed]=await Promise.all([readContent('/api/portfolio'),readContent('content.json')]);const data=live||seed;
  if(data)render(enrich(data,seed));else $('projects').textContent='Portfolio content is temporarily unavailable.';
}
setupCards(document);
$('portrait').addEventListener('error',()=>{$('portrait').hidden=true;});
$('contact-form').addEventListener('submit',async event=>{event.preventDefault();const form=event.currentTarget,button=form.querySelector('button');button.disabled=true;$('contact-status').textContent='Sending…';try{const r=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to send.');$('contact-status').textContent=d.message;form.reset();}catch(error){$('contact-status').textContent=error instanceof SyntaxError?'Contact service is not connected yet.':error.message;}finally{button.disabled=false;}});
let queued=false;function updateScroll(){queued=false;const y=scrollY,max=document.documentElement.scrollHeight-innerHeight;$('progress').style.transform='scaleX('+(max>0?Math.max(0,Math.min(1,y/max)):0)+')';$('back-top').hidden=y<450;$('site-header').classList.toggle('scrolled',y>20);if(!reduced.matches&&y<innerHeight*1.2)hero.style.setProperty('--scroll-depth',Math.min(y*.065,42)+'px');else hero.style.setProperty('--scroll-depth','0px');let current='home';for(const id of ['home','work','about','experience','contact'])if($(id).getBoundingClientRect().top<=150)current=id;for(const a of $('navigation').querySelectorAll('a')){if(a.hash==='#'+current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');}}
function queueScroll(){if(!queued){queued=true;requestAnimationFrame(updateScroll);}}
addEventListener('scroll',queueScroll,{passive:true});addEventListener('resize',queueScroll);
$('back-top').addEventListener('click',()=>window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'}));
// The intro is a bounded, decorative entrance, never a network-blocking splash.
const loader=$('page-loader');
function dismissLoader(){loader?.remove();document.documentElement.classList.add('intro-finished');}
loader?.addEventListener('animationend',event=>{if(event.target===loader)dismissLoader();});
setTimeout(dismissLoader,1450);
document.addEventListener('pointerdown',dismissLoader,{once:true,passive:true});
document.addEventListener('keydown',dismissLoader,{once:true});
if(reduced.matches)dismissLoader();

// Data-derived milestones, not invented metrics.
let statObserver=null;
function countUp(el){
  const target=Number(el.dataset.target);if(reduced.matches||!Number.isFinite(target))return;
  const start=performance.now();
  function tick(now){if(reduced.matches||!el.isConnected){el.textContent=String(target);return;}const p=Math.min(1,(now-start)/650);el.textContent=String(Math.round(target*(1-Math.pow(1-p,3))));if(p<1)requestAnimationFrame(tick);}
  requestAnimationFrame(tick);
}
function renderOverview(data){
  let panel=$('portfolio-overview');
  if(!panel){panel=node('div','','portfolio-overview');panel.id='portfolio-overview';$('work').before(panel);}
  const tech=new Set(data.skills.flatMap(x=>list(x.items)).map(x=>x.toLowerCase())).size;
  panel.replaceChildren();
  for(const [value,label,anchor] of [[data.projects.length,'Projects','#work'],[tech,'Technologies & tools','#about'],[data.certifications.length,'Credentials','#experience']]){
    const item=node('a','','overview-item');item.href=anchor;item.setAttribute('aria-label',value+' '+label);
    const amount=node('strong',String(value),'overview-number');amount.dataset.target=String(value);amount.setAttribute('aria-hidden','true');
    item.append(amount,node('span',label,'overview-label'),node('span','↗','overview-arrow'));panel.append(item);
    if(!reduced.matches&&'IntersectionObserver'in window){
      statObserver??=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){countUp(entry.target);statObserver.unobserve(entry.target);}},{threshold:.35});
      statObserver.observe(amount);
    }
  }
}
const hero=$('home');
const cue=node('a','Scroll to explore','scroll-cue');cue.href='#work';const cueArrow=node('span','↓','scroll-cue-arrow');cueArrow.setAttribute('aria-hidden','true');cue.append(cueArrow);hero.after(cue);
let pointerFrame=0,px=50,py=50;
hero.addEventListener('pointermove',event=>{
  if(reduced.matches||!finePointer.matches)return;
  const rect=hero.getBoundingClientRect();px=(event.clientX-rect.left)/rect.width*100;py=(event.clientY-rect.top)/rect.height*100;
  if(!pointerFrame)pointerFrame=requestAnimationFrame(()=>{pointerFrame=0;hero.style.setProperty('--hero-x',px+'%');hero.style.setProperty('--hero-y',py+'%');hero.classList.add('spotlight-active');});
},{passive:true});
hero.addEventListener('pointerleave',()=>{if(pointerFrame)cancelAnimationFrame(pointerFrame);pointerFrame=0;hero.classList.remove('spotlight-active');});
document.addEventListener('click',event=>{
  if(reduced.matches||event.detail===0)return;const button=event.target.closest('.button,.filter-button,.theme');if(!button||button.disabled)return;
  const rect=button.getBoundingClientRect();const ripple=node('span','','click-ripple');ripple.setAttribute('aria-hidden','true');ripple.style.left=(event.clientX-rect.left)+'px';ripple.style.top=(event.clientY-rect.top)+'px';button.append(ripple);ripple.addEventListener('animationend',()=>ripple.remove(),{once:true});setTimeout(()=>ripple.remove(),850);
});
const motionSelector='.tech-strip,.portfolio-overview,.overview-item,.section-head,.section-intro,.project-controls,.project,.about-grid>.about,.skill,.engineering,.process-flow>div,.journey>div>h3,.timeline,.journey .empty,.contact>div,.contact>form,.footer';
let motionObserver=null;
function showMotion(el,instant=false){
  motionObserver?.unobserve(el);
  el.classList.remove('motion-pending');
  if(!instant)el.classList.add('motion-visible');
  else el.classList.remove('motion-visible');
}
function observeMotion(root){
  if(reduced.matches||!motionObserver)return;
  for(const el of root.querySelectorAll(motionSelector)){
    if(el.dataset.scrollMotion)continue;
    el.dataset.scrollMotion='true';
    const index=Array.from(el.parentElement.children).indexOf(el);
    el.style.setProperty('--motion-delay',Math.min(index%4,3)*85+'ms');
    const alternate=el.matches('.project,.skill,.timeline,.contact>div,.contact>form');
    el.dataset.motionDirection=alternate?(index%2?'right':'left'):'up';
    // Elements already visible never disappear when content arrives or a filter changes.
    if(el.getBoundingClientRect().top<innerHeight-12){showMotion(el);continue;}
    el.classList.add('motion-pending');
    motionObserver.observe(el);
  }
}
if('IntersectionObserver'in window){
  motionObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting)showMotion(entry.target);},{threshold:0,rootMargin:'0px 0px 32px 0px'});
  observeMotion(document);
}
document.addEventListener('focusin',event=>{for(let el=event.target;el&&el!==document.body;el=el.parentElement)if(el.classList.contains('motion-pending'))showMotion(el,true);});
reduced.addEventListener('change',()=>{if(reduced.matches){dismissLoader();for(const el of document.querySelectorAll('.motion-pending,.motion-visible'))showMotion(el,true);}else observeMotion(document);});
updateScroll();
load();
try{const today=new Date().toISOString().slice(0,10);if(sessionStorage.getItem('portfolio-visit')!==today){fetch('/api/visit',{method:'POST',keepalive:true}).then(r=>{if(r.ok)sessionStorage.setItem('portfolio-visit',today);}).catch(()=>{});}}catch{}

// The decorative video is muted, loops indefinitely while visible, and respects motion preferences.
function installProfileVideo(){
  const video=$('hero-video'),toggle=$('hero-video-toggle');if(!video||!toggle)return;
  video.muted=true;video.loop=true;let userPaused=reduced.matches,visible=true;
  const update=()=>{const playing=!video.paused&&!video.ended;toggle.textContent=playing?'Pause video':'Play video';toggle.setAttribute('aria-label',playing?'Pause background video':'Play background video');toggle.setAttribute('aria-pressed',String(playing));};
  function sync(){if(userPaused||document.hidden||!visible){video.pause();update();}else{video.play().then(update).catch(update);}}
  toggle.addEventListener('click',()=>{userPaused=!video.paused;sync();});
  video.addEventListener('play',update);video.addEventListener('pause',update);
  video.addEventListener('error',()=>{toggle.hidden=true;});
  reduced.addEventListener('change',()=>{userPaused=reduced.matches;sync();});
  document.addEventListener('visibilitychange',sync);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:0}).observe(video);
  sync();
}
installProfileVideo();

// A persistent ambient background plays while the document is visible.
// Its control also pauses decorative shine animations; the card video has its own control.
function installSiteMotion(){
  const video=$('site-video'),button=$('site-motion-toggle');if(!video||!button)return;
  video.muted=true;video.loop=true;let userPaused=reduced.matches;
  const glyph=button.querySelector('span');
  function update(){
    const active=!video.paused&&!video.ended&&!userPaused&&!document.hidden;
    const label=active?'Pause page background motion':'Play page background motion';
    button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(active));button.title=label;
    glyph.textContent=active?'Ⅱ':'▶';
    document.body.classList.toggle('page-motion-paused',!active);
  }
  function sync(){
    if(userPaused||document.hidden){video.pause();update();}
    else{video.play().then(update).catch(update);}
  }
  button.addEventListener('click',()=>{userPaused=!video.paused;sync();});
  video.addEventListener('play',update);video.addEventListener('pause',update);
  video.addEventListener('error',()=>{video.hidden=true;update();});
  reduced.addEventListener('change',()=>{userPaused=reduced.matches;sync();});
  document.addEventListener('visibilitychange',sync);sync();
}
installSiteMotion();


// The changing visual role is decorative: assistive technology reads the
// existing static profile introduction without repeated announcements.
function installRoleTyping(){
  const words=['Full-stack developer','Backend enthusiast','CSE student','Java learner'];
  const line=node('p','','typing-role');line.setAttribute('aria-hidden','true');
  const prefix=node('span','I’m a','typing-prefix'),word=node('strong',words[0],'typed-word'),caret=node('span','','typing-caret');
  line.append(prefix,word,caret);$('intro').before(line);
  let index=0,count=words[0].length,deleting=false,timer=0,inView=true;
  function stop(){clearTimeout(timer);timer=0;}
  function schedule(delay){stop();if(!reduced.matches&&!document.hidden&&inView)timer=setTimeout(tick,delay);}
  function tick(){
    if(reduced.matches||document.hidden||!inView)return;
    const target=words[index];count+=deleting?-1:1;word.textContent=target.slice(0,count);
    if(!deleting&&count===target.length){deleting=true;schedule(1800);}
    else if(deleting&&count===0){deleting=false;index=(index+1)%words.length;schedule(220);}
    else schedule(deleting?40:70);
  }
  function sync(){stop();if(reduced.matches){index=0;count=words[0].length;deleting=false;word.textContent=words[0];return;}if(inView&&!document.hidden){deleting=count===words[index].length;schedule(deleting?1500:80);}}
  if('IntersectionObserver'in window){inView=false;new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;sync();},{threshold:0}).observe(line);}
  reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);sync();
}
installRoleTyping();

// Monogram only, never a generated or unapproved personal photograph.
const aboutCard=document.querySelector('.about-grid>.about');
if(aboutCard){
  const icon=aboutCard.querySelector('.about-icon');
  if(icon){icon.replaceChildren(node('span','VK','neon-monogram'));icon.classList.add('neon-profile');icon.setAttribute('aria-hidden','true');}
}

// Keep the copyright year current without requiring a redeploy.
if($('copyright-year'))$('copyright-year').textContent=String(new Date().getFullYear());

// Reading mode uses real DOM focus, not a visual-only imitation. It never steals focus on scroll.
function installReadingFocus(){
  const toggle=$('reading-focus-toggle'),main=$('main');if(!toggle||!main)return;
  const sections=[...main.querySelectorAll(':scope > section[id]')];
  let active=false,selected=null,raf=0;
  function currentSection(){
    const line=window.innerHeight*.38;
    return sections.reduce((best,section)=>{
      const rect=section.getBoundingClientRect();
      const distance=line<rect.top?rect.top-line:line>rect.bottom?line-rect.bottom:0;
      return !best||distance<best.distance?{section,distance}:best;
    },null)?.section;
  }
  function mark(section){
    if(!section||section===selected)return;
    selected?.classList.remove('reading-active');selected=section;selected.classList.add('reading-active');
  }
  function update(){raf=0;if(active)mark(currentSection());}
  function schedule(){if(active&&!raf)raf=requestAnimationFrame(update);}
  function setMode(value){
    active=value;document.body.classList.toggle('reading-focus',active);
    toggle.setAttribute('aria-pressed',String(active));
    const label=active?'Disable reading focus mode':'Enable reading focus mode';
    toggle.setAttribute('aria-label',label);toggle.title=label;
    toggle.querySelector('.focus-symbol').textContent=active?'◉':'◎';
    if(active){
      mark(currentSection());
      const heading=selected?.querySelector('h1,h2,h3')||selected;
      if(heading){if(!heading.hasAttribute('tabindex'))heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}
    }else{selected?.classList.remove('reading-active');selected=null;toggle.focus({preventScroll:true});}
  }
  toggle.addEventListener('click',()=>setMode(!active));
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  main.addEventListener('focusin',event=>{if(active)mark(event.target.closest('section[id]'));});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&active&&!$('project-dialog')?.open&&!$('navigation')?.classList.contains('open')){event.preventDefault();setMode(false);}});
}
installReadingFocus();

