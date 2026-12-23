import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import {randomBytes} from 'node:crypto';

// Isolated synthetic account, no production MongoDB or credentials used.
process.env.MONGODB_URI='mongodb://127.0.0.1:27017/auth_test';
process.env.ADMIN_EMAIL='admin@example.test';
process.env.ADMIN_PASSWORD='temporary-test-password';
process.env.JWT_SECRET=randomBytes(32).toString('hex');
process.env.NODE_ENV='test';
const {default:app}=await import('../backend/server.js');
const {Portfolio,Session,Rate,Audit}=mongoose.models;
mongoose.connect=async()=>mongoose;
Audit.create=async()=>({});
Portfolio.updateOne=async()=>({});
Portfolio.findById=()=>({lean:async()=>({data:{profile:{name:'Test'}}})});
Rate.findOneAndUpdate=async()=>({count:1});
const sessions=new Map();
function match(row,q){
  return Object.entries(q).every(([k,v])=>k==='expiresAt'?row.expiresAt>v.$gt:row[k]===v);
}
Session.create=async record=>{
  const id=new mongoose.Types.ObjectId().toString();
  const row={...record,id,_id:id};sessions.set(id,row);return row;
};
Session.exists=async q=>[...sessions.values()].find(row=>match(row,q))||null;
Session.findOneAndDelete=async q=>{const row=[...sessions.values()].find(row=>match(row,q));if(row)sessions.delete(row.id);return row||null;};
Session.deleteOne=async q=>{const row=[...sessions.values()].find(row=>match(row,q));if(row)sessions.delete(row.id);return {deletedCount:row?1:0};};
const server=app.listen(0,'127.0.0.1');
await new Promise(resolve=>server.once('listening',resolve));
const url='http://127.0.0.1:'+server.address().port;
function req(path,{method='GET',token,cookie,body}={}){
  return fetch(url+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
}
const login=(email,password)=>req('/api/auth/login',{method:'POST',body:{email,password}});
const cookieOf=r=>r.headers.get('set-cookie').split(';')[0];
test('admin routes reject unauthenticated, invalid, and pre-upgrade access',async()=>{
  for(const path of ['/api/auth/me','/api/admin/portfolio','/api/admin/messages','/api/admin/analytics','/api/admin/media','/api/admin/sessions','/api/admin/activity','/api/admin/draft']){
    assert.equal((await req(path)).status,401);
  }
  assert.equal((await req('/api/admin/portfolio',{method:'PUT',body:{}})).status,401);
  assert.equal((await req('/api/admin/draft',{method:'PUT',body:{}})).status,401);
  assert.equal((await req('/api/admin/sessions/'+new mongoose.Types.ObjectId(),{method:'DELETE'})).status,401);
  const old=jwt.sign({sid:new mongoose.Types.ObjectId().toString()},process.env.JWT_SECRET,{subject:'admin',issuer:'kiran-portfolio',expiresIn:'15m'});
  assert.equal((await req('/api/auth/me',{token:old})).status,401);
  for(const [email,password] of [['invalid','temporary-test-password'],['other@example.test','temporary-test-password'],['admin@example.test','wrong-password-value'],['admin@example.test',''],['admin@example.test',{}],['admin@example.test','a'.repeat(73)]]){
    const r=await login(email,password);assert.equal(r.status,401);assert.equal(r.headers.get('set-cookie'),null);
  }
  assert.equal(sessions.size,0);
});
test('valid login; refresh requires matching access and cookie; expiry and logout revoke access',async()=>{
  const r=await login('  ADMIN@example.test  ','temporary-test-password');
  assert.equal(r.status,200);assert.match(r.headers.get('set-cookie'),/HttpOnly/i);assert.match(r.headers.get('set-cookie'),/SameSite=Strict/i);
  const cookie=cookieOf(r),{accessToken}=await r.json();
  assert.equal((await req('/api/auth/me',{token:accessToken})).status,200);
  assert.equal((await req('/api/admin/portfolio',{token:accessToken})).status,200);
  assert.equal((await req('/api/auth/refresh',{method:'POST',cookie})).status,401);
  assert.equal((await req('/api/auth/refresh',{method:'POST',token:accessToken,cookie:'refresh='+randomBytes(48).toString('hex')})).status,401);
  const original=[...sessions.values()][0].expiresAt.getTime();
  const renewed=await req('/api/auth/refresh',{method:'POST',token:accessToken,cookie});
  assert.equal(renewed.status,200);const nextCookie=cookieOf(renewed),{accessToken:nextToken}=await renewed.json();
  assert.equal([...sessions.values()][0].expiresAt.getTime(),original);
  assert.equal((await req('/api/auth/me',{token:accessToken})).status,401);
  assert.equal((await req('/api/auth/refresh',{method:'POST',token:accessToken,cookie})).status,401);
  assert.equal((await req('/api/auth/logout',{method:'POST',token:nextToken,cookie:nextCookie})).status,200);
  assert.equal((await req('/api/auth/me',{token:nextToken})).status,401);
  const again=await login('admin@example.test','temporary-test-password'),againCookie=cookieOf(again),{accessToken:againToken}=await again.json();
  [...sessions.values()][0].expiresAt=new Date(Date.now()-1000);
  assert.equal((await req('/api/auth/me',{token:againToken})).status,401);
  assert.equal((await req('/api/auth/refresh',{method:'POST',token:againToken,cookie:againCookie})).status,401);
});
test.after(()=>new Promise(resolve=>server.close(resolve)));
