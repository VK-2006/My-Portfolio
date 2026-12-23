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

// Original cinematic developer core: perspective-projected chrome geometry,
// electric filaments and scroll/pointer depth. No external assets or libraries.
function installCinematicCore(){
  const art=hero.querySelector('.hero-art');
  if(!art||!('IntersectionObserver' in window))return;
  const canvas=node('canvas','','cinematic-core');canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
  art.prepend(canvas);
  const TAU=Math.PI*2,N=54,M=9;
  const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>mul(a,1/(Math.hypot(...a)||1));
  const center=t=>[(1.37+.53*Math.cos(3*t))*Math.cos(2*t),(1.37+.53*Math.cos(3*t))*Math.sin(2*t),.57*Math.sin(3*t)];
  const vertices=[];
  for(let i=0;i<N;i++){
    const t=i*TAU/N,c=center(t),tangent=unit(sub(center(t+.003),center(t-.003)));
    const normal=unit(cross(tangent,[0,0,1])),binormal=unit(cross(tangent,normal));
    for(let j=0;j<M;j++){
      const phi=j*TAU/M,d=.30+.045*Math.cos(3*t);
      vertices.push(add(c,add(mul(normal,d*Math.cos(phi)),mul(binormal,d*Math.sin(phi)))));
    }
  }
  const faces=[];
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){
    const ids=[i*M+j,((i+1)%N)*M+j,((i+1)%N)*M+(j+1)%M,i*M+(j+1)%M];
    let normal=unit(cross(sub(vertices[ids[1]],vertices[ids[0]]),sub(vertices[ids[3]],vertices[ids[0]])));
    const mid=mul(ids.reduce((p,id)=>add(p,vertices[id]),[0,0,0]),.25);
    if(dot(normal,sub(mid,center((i+.5)*TAU/N)))<0)normal=mul(normal,-1);
    faces.push({ids,normal});
  }
  let width=0,height=0,dpr=1,visible=false,frame=0,last=0,phase=0,elapsed=0,mouseX=0,mouseY=0,tx=0,ty=0,scrollDepth=0;
  const stars=Array.from({length:48},(_,i)=>({x:((i*73+17)%97)/97,y:((i*41+9)%101)/101,r:.4+(i%4)*.23,p:i*.91}));
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rotate=(v,ax,ay,az)=>{
    let [x,y,z]=v;const c=Math.cos(ay),s=Math.sin(ay);[x,z]=[x*c+z*s,-x*s+z*c];
    const p=Math.cos(ax),q=Math.sin(ax);[y,z]=[y*p-z*q,y*q+z*p];
    const r=Math.cos(az),u=Math.sin(az);return [x*r-y*u,x*u+y*r,z];
  };
  function filament(start,end,seed,time,alpha=.8){
    const points=[start];const dx=end[0]-start[0],dy=end[1]-start[1],len=Math.hypot(dx,dy)||1;
    for(let i=1;i<13;i++){
      const t=i/13,n=(Math.sin(i*2.41+seed+time*13)*.65+Math.sin(i*5.7+seed*2-time*9)*.35)*Math.sin(t*Math.PI)*len*.12;
      points.push([start[0]+dx*t-dy/len*n,start[1]+dy*t+dx/len*n]);
    }
    points.push(end);ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.strokeStyle='rgba(36,111,255,'+alpha*.31+')';ctx.lineWidth=7;ctx.shadowColor='#276bff';ctx.shadowBlur=14;ctx.stroke();
    ctx.lineWidth=1.25;ctx.strokeStyle='rgba(156,221,255,'+alpha+')';ctx.shadowBlur=4;ctx.stroke();ctx.shadowBlur=0;
    return points;
  }
  function draw(time=0,still=false){
    if(!width||!height)return;
    const dt=last?Math.min(.08,(time-last)/1000):0;last=time;
    if(!still){elapsed+=dt;phase+=dt*.56;mouseX+=(tx-mouseX)*.095;mouseY+=(ty-mouseY)*.095;}
    const t=still?0:elapsed,depth=still?0:scrollDepth;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
    const cx=width*.5+mouseX*9,cy=height*.46+mouseY*8-depth*25;
    const size=Math.min(width,height)*.119*(1+depth*.12);
    const glow=ctx.createRadialGradient(cx,cy,8,cx,cy,Math.min(width,height)*.48);
    glow.addColorStop(0,'rgba(51,97,214,.25)');glow.addColorStop(.48,'rgba(27,58,146,.13)');glow.addColorStop(1,'rgba(2,7,20,0)');
    ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
    for(const star of stars){ctx.beginPath();ctx.fillStyle='rgba(168,202,255,'+(.18+.32*(.5+.5*Math.sin(t*.85+star.p)))+')';ctx.arc(star.x*width,star.y*height,star.r,0,TAU);ctx.fill();}
    ctx.save();ctx.translate(cx,cy);ctx.rotate(-.33+mouseX*.09);
    for(let k=0;k<3;k++){ctx.beginPath();ctx.ellipse(0,0,size*(2.55+k*.17),size*(1.22+k*.11),k*.32,0,TAU);ctx.strokeStyle=k===1?'rgba(119,179,255,.26)':'rgba(72,129,233,.13)';ctx.lineWidth=.8;ctx.stroke();}
    ctx.restore();
    // Electric arcs are tied to the core, so the composition responds to depth.
    for(let k=0;k<3;k++){
      const a=k*TAU/3+t*.13,edge=[cx+Math.cos(a)*size*3.65,cy+Math.sin(a)*size*2.65],inner=[cx+Math.cos(a+.28)*size*1.65,cy+Math.sin(a+.28)*size*1.28];
      const energy=.5+.3*Math.sin(t*2.2+k*2);
      const pts=filament(edge,inner,k*4.61,t,energy);
      if(k===1)filament(pts[5],[pts[5][0]-size*.55,pts[5][1]-size*.85],10,t,.32);
    }
    const ax=.68+mouseY*.32+depth*.6,ay=phase+mouseX*.55+depth*1.15,az=-.35+Math.sin(t*.43)*.12;
    const rotated=vertices.map(v=>rotate(v,ax,ay,az));
    const screen=rotated.map(([x,y,z])=>{const p=5.8/(5.8-z);return [cx+x*size*p,cy+y*size*p,z];});
    const light=unit([-.55,-.8,1]),edgeLight=unit([.9,.15,-.3]),halfLight=unit(add(light,[0,0,1]));
    const ordered=faces.map(f=>({f,z:f.ids.reduce((sum,id)=>sum+rotated[id][2],0)/4})).sort((a,b)=>a.z-b.z);
    for(const {f} of ordered){
      const n=rotate(f.normal,ax,ay,az),diff=Math.max(0,dot(n,light)),rim=Math.max(0,dot(n,edgeLight));
      const spec=Math.pow(Math.max(0,dot(n,halfLight)),11),stripe=.5+.5*Math.cos(n[1]*10+n[0]*6);
      const shade=clamp(25+diff*111+spec*105+stripe*23+rim*20,20,238);
      ctx.beginPath();f.ids.forEach((id,i)=>{const [x,y]=screen[id];i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();
      ctx.fillStyle='rgb('+Math.round(shade*.75)+','+Math.round(shade*.91)+','+Math.round(Math.min(255,shade*1.12+rim*30))+')';ctx.fill();
      ctx.strokeStyle='rgba(130,180,255,'+(0.08+spec*.18)+')';ctx.lineWidth=.45;ctx.stroke();
    }
    // Small orbit highlights make the shape readable even on narrow screens.
    for(let k=0;k<2;k++){const a=t*.82+k*Math.PI;const x=cx+Math.cos(a)*size*2.85,y=cy+Math.sin(a)*size*1.3;ctx.beginPath();ctx.fillStyle='#9ee7ff';ctx.shadowColor='#368eff';ctx.shadowBlur=13;ctx.arc(x,y,2.2,0,TAU);ctx.fill();ctx.shadowBlur=0;}
  }
  function resize(){
    const r=art.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);dpr=Math.min(1.5,devicePixelRatio||1);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);draw(performance.now(),reduced.matches);art.classList.add('cinematic-ready');
  }
  function loop(now){
    frame=0;if(!visible||document.hidden||reduced.matches)return;
    if(!last||now-last>=31){draw(now);if(!art.classList.contains('cinematic-ready'))art.classList.add('cinematic-ready');}
    frame=requestAnimationFrame(loop);
  }
  function sync(){
    if(frame){cancelAnimationFrame(frame);frame=0;}last=0;
    if(reduced.matches){mouseX=mouseY=tx=ty=0;draw(performance.now(),true);}
    else if(visible&&!document.hidden)frame=requestAnimationFrame(loop);
  }
  function depth(){scrollDepth=clamp(scrollY/Math.max(innerHeight,1),0,1);}
  art.addEventListener('pointermove',event=>{if(reduced.matches||!finePointer.matches)return;const r=art.getBoundingClientRect();tx=clamp((event.clientX-r.left)/r.width*2-1,-1,1);ty=clamp((event.clientY-r.top)/r.height*2-1,-1,1);},{passive:true});
  art.addEventListener('pointerleave',()=>{tx=ty=0;});
  if('ResizeObserver'in window)new ResizeObserver(resize).observe(art);else addEventListener('resize',resize,{passive:true});
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:0});observer.observe(art);
  addEventListener('scroll',depth,{passive:true});document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
  depth();resize();
}
installCinematicCore();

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
