const fields = {
  profile: {name:100,role:150,intro:500,about:2000,location:100,github:'url',linkedin:'url',resume:'url',photo:'url',leetcode:'url',hackerrank:'url',learning:500,seoTitle:120,seoDescription:300},
  projects: {name:100,category:100,description:2000,overview:2000,features:2000,architecture:2000,learning:2000,problem:2000,workflow:3000,systemFlow:1000,dataModel:3000,engineering:3000,limitations:2000,stack:400,demo:'url',repository:'url',image:'url',demoVideo:'url',gallery:2000,status:100,featured:10},
  skills: {category:100,items:500},
  education: {title:150,organization:150,period:100,description:1000},
  experience: {title:150,organization:150,period:100,description:1000},
  certifications: {title:150,organization:150,url:'url',verify:'url',category:100,period:100,description:1000},
  achievements:{title:150,organization:150,period:100,description:1000,url:'url'},
  notes:{title:150,category:100,summary:400,body:5000,url:'url'},
  testimonials:{name:100,role:150,quote:1000,url:'url'}
};
function invalid(message) { const e = new Error(message); e.status = 400; throw e; }
function record(input, shape) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('Invalid record.');
  return Object.fromEntries(Object.entries(shape).map(([key, limit]) => {
    const value = input[key] ?? '';
    if (typeof value !== 'string') invalid('Invalid ' + key);
    const clean = value.trim();
    if (limit === 'url') {
      if (clean && !(/^\/api\/media\/[a-f0-9]{24}$/i.test(clean) && ['resume','photo','image','url'].includes(key))) {
        let url; try { url = new URL(clean); } catch { invalid('Enter a valid HTTPS URL for ' + key); }
        if (url.protocol !== 'https:' || clean.length > 2048 || url.username || url.password) invalid('Enter a valid HTTPS URL for ' + key);
      }
    } else if (clean.length > limit) invalid(key + ' is too long.');
    if(key==='gallery'&&clean){for(const raw of clean.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)){if(/^\/api\/media\/[a-f0-9]{24}$/i.test(raw))continue;let u;try{u=new URL(raw);}catch{invalid('Enter one public HTTPS gallery image URL per line.');}if(u.protocol!=='https:'||u.username||u.password)invalid('Enter one public HTTPS gallery image URL per line.');}}
    return [key,clean];
  }));
}
export function validatePortfolio(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('Invalid portfolio.');
  const profile = record(input.profile,fields.profile);
  if (!profile.name || !profile.role) invalid('Name and role are required.');
  const output = {profile};
  for (const [section,shape] of Object.entries(fields)) {
    if (section === 'profile') continue;
    const list = input[section]??(['notes','testimonials','achievements'].includes(section)?[]:undefined);
    if (!Array.isArray(list) || list.length > 50) invalid('Invalid ' + section);
    output[section] = list.map(item => {
      const result = record(item,shape);
      if (!result[Object.keys(shape)[0]]) invalid('A title is required for ' + section);
      return result;
    });
  }
  return output;
}
export function validateMessage(input) {
  const message = record(input,{name:120,email:254,subject:160,message:3000});
  if (!message.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(message.email) || message.message.length < 10) invalid('Enter your name, valid email and a message of at least 10 characters.');
  return message;
}

export function validateMedia(data,mime){
  if(!Buffer.isBuffer(data)||data.length===0||data.length>2*1024*1024)invalid('Choose a file up to 2 MB.');
  const valid=(mime==='image/jpeg'&&data.subarray(0,3).equals(Buffer.from([255,216,255])))||
    (mime==='image/png'&&data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))||
    (mime==='image/webp'&&data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP')||
    (mime==='application/pdf'&&data.toString('ascii',0,5)==='%PDF-');
  if(!valid)invalid('Only valid JPG, PNG, WebP and PDF files are accepted.');
  return data;
}

