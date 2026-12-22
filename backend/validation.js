const fields = {
  profile: {name:100,role:150,intro:500,about:2000,location:100,github:'url',linkedin:'url',resume:'url',photo:'url'},
  projects: {name:100,category:100,description:2000,stack:400,demo:'url',repository:'url',image:'url'},
  skills: {category:100,items:500},
  education: {title:150,organization:150,period:100,description:1000},
  experience: {title:150,organization:150,period:100,description:1000},
  certifications: {title:150,organization:150,url:'url'}
};
function invalid(message) { const e = new Error(message); e.status = 400; throw e; }
function record(input, shape) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('Invalid record.');
  return Object.fromEntries(Object.entries(shape).map(([key, limit]) => {
    const value = input[key] ?? '';
    if (typeof value !== 'string') invalid('Invalid ' + key);
    const clean = value.trim();
    if (limit === 'url') {
      if (clean) {
        let url; try { url = new URL(clean); } catch { invalid('Enter a valid HTTPS URL for ' + key); }
        if (url.protocol !== 'https:' || clean.length > 2048 || url.username || url.password) invalid('Enter a valid HTTPS URL for ' + key);
      }
    } else if (clean.length > limit) invalid(key + ' is too long.');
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
    const list = input[section];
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
  const message = record(input,{name:120,email:254,message:3000});
  if (!message.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(message.email) || message.message.length < 10) invalid('Enter your name, valid email and a message of at least 10 characters.');
  return message;
}
