import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import {rateLimit} from 'express-rate-limit';
import {randomBytes,createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {validatePortfolio,validateMessage} from './validation.js';

const {MONGODB_URI,ADMIN_EMAIL,ADMIN_PASSWORD,JWT_SECRET,NODE_ENV} = process.env;
if (!MONGODB_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12 || Buffer.byteLength(ADMIN_PASSWORD) > 72 || !JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('Configure MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD (12–72 bytes), JWT_SECRET (32+ characters) in .env.');
}
const defaults = validatePortfolio(JSON.parse(await readFile(new URL('../frontend/content.json',import.meta.url),'utf8')));
const publicDir = fileURLToPath(new URL('../frontend/',import.meta.url));
await mongoose.connect(MONGODB_URI,{serverSelectionTimeoutMS:5000});
const Portfolio = mongoose.model('Portfolio',new mongoose.Schema({_id:String,data:{type:mongoose.Schema.Types.Mixed,required:true}},{timestamps:true}));
const Message = mongoose.model('Message',new mongoose.Schema({name:String,email:String,message:String,read:{type:Boolean,default:false}},{timestamps:true}));
const Session = mongoose.model('Session',new mongoose.Schema({hash:{type:String,unique:true,required:true},expiresAt:{type:Date,expires:0,required:true}}));
await Portfolio.updateOne({_id:'main'},{$setOnInsert:{data:defaults}},{upsert:true});
const passwordHash = await bcrypt.hash(ADMIN_PASSWORD,12);
const app = express();
if (process.env.TRUST_PROXY === '1') app.set('trust proxy',1);
app.disable('x-powered-by');
app.use(helmet({contentSecurityPolicy:{directives:{imgSrc:["'self'","https:","data:"]}}}));
app.use(express.json({limit:'200kb'}),cookieParser());
app.use('/api',(_req,res,next)=>{res.set('Cache-Control','no-store');next();});
const limit = (max,windowMs) => rateLimit({limit:max,windowMs,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Too many requests. Try again later.'}});
const digest = token => createHash('sha256').update(token).digest('hex');
const cookie = {httpOnly:true,sameSite:'strict',secure:NODE_ENV==='production',path:'/api/auth'};
const maxAge = 7*24*60*60*1000;
const sign = sid => jwt.sign({sid},JWT_SECRET,{subject:'admin',issuer:'kiran-portfolio',expiresIn:'15m',algorithm:'HS256'});
async function newSession(res) {
  const token = randomBytes(48).toString('hex');
  const session = await Session.create({hash:digest(token),expiresAt:new Date(Date.now()+maxAge)});
  res.cookie('refresh',token,{...cookie,maxAge});
  return sign(session.id);
}
async function protect(req,res,next) {
  let claims;
  try { claims=jwt.verify(req.headers.authorization?.replace(/^Bearer /,''),JWT_SECRET,{issuer:'kiran-portfolio',algorithms:['HS256'],subject:'admin'}); }
  catch { return res.status(401).json({error:'Sign in required.'}); }
  if (!mongoose.isValidObjectId(claims.sid) || !await Session.exists({_id:claims.sid,expiresAt:{$gt:new Date()}})) return res.status(401).json({error:'Session expired.'});
  next();
}
app.get('/api/health',(_req,res)=>res.status(mongoose.connection.readyState===1?200:503).json({status:mongoose.connection.readyState===1?'ok':'unavailable'}));
app.get('/api/portfolio',async(_req,res)=>res.json((await Portfolio.findById('main').lean()).data));
app.post('/api/contact',limit(5,15*60*1000),async(req,res)=>{
  if (req.body?.website) return res.status(400).json({error:'Invalid submission.'});
  await Message.create(validateMessage(req.body));
  res.status(201).json({message:'Thanks! Your message was received.'});
});
app.post('/api/auth/login',limit(8,15*60*1000),async(req,res)=>{
  const {email,password}=req.body||{};
  if (typeof email!=='string'||typeof password!=='string'||Buffer.byteLength(password)>72) return res.status(401).json({error:'Invalid credentials.'});
  const valid=await bcrypt.compare(password,passwordHash);
  if (!valid||email.trim().toLowerCase()!==ADMIN_EMAIL.trim().toLowerCase()) return res.status(401).json({error:'Invalid credentials.'});
  if (req.cookies.refresh) await Session.deleteOne({hash:digest(req.cookies.refresh)});
  res.json({accessToken:await newSession(res)});
});
app.post('/api/auth/refresh',limit(40,15*60*1000),async(req,res)=>{
  if (!req.cookies.refresh) return res.status(401).json({error:'Sign in required.'});
  const old=await Session.findOneAndDelete({hash:digest(req.cookies.refresh),expiresAt:{$gt:new Date()}});
  if (!old) return res.status(401).json({error:'Session expired.'});
  res.json({accessToken:await newSession(res)});
});
app.post('/api/auth/logout',async(req,res)=>{
  if(req.cookies.refresh) await Session.deleteOne({hash:digest(req.cookies.refresh)});
  res.clearCookie('refresh',cookie).json({message:'Signed out.'});
});
app.put('/api/admin/portfolio',protect,async(req,res)=>{
  const data=validatePortfolio(req.body);
  await Portfolio.updateOne({_id:'main'},{$set:{data}});
  res.json(data);
});
app.get('/api/admin/messages',protect,async(_req,res)=>res.json(await Message.find().sort({createdAt:-1}).limit(100).lean()));
app.patch('/api/admin/messages/:id',protect,async(req,res)=>{
  if(!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({error:'Invalid ID.'});
  const message=await Message.findByIdAndUpdate(req.params.id,{$set:{read:true}},{new:true});
  if(!message) return res.status(404).json({error:'Message not found.'});
  res.json(message);
});
app.use('/api',(_req,res)=>res.status(404).json({error:'Not found.'}));
app.use(express.static(publicDir));
app.use((err,_req,res,_next)=>{
  const status=err.status>=400&&err.status<500?err.status:500;
  if(status===500) console.error(err.message);
  res.status(status).json({error:status===500?'Unable to complete request.':err.message});
});
const server=app.listen(process.env.PORT||5000,()=>console.log('Portfolio server started.'));
for(const signal of ['SIGTERM','SIGINT']) process.on(signal,()=>server.close(async()=>{await mongoose.disconnect();process.exit(0);}));
