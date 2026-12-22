import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import {randomBytes,createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import nodemailer from 'nodemailer';
import {validateMedia} from './validation.js';
import {validatePortfolio,validateMessage} from './validation.js';

const {MONGODB_URI,ADMIN_EMAIL,ADMIN_PASSWORD,JWT_SECRET,NODE_ENV} = process.env;
const adminConfigured=Boolean(ADMIN_EMAIL && ADMIN_PASSWORD && ADMIN_PASSWORD.length>=12 && Buffer.byteLength(ADMIN_PASSWORD)<=72 && JWT_SECRET && JWT_SECRET.length>=32);
const defaults = validatePortfolio(JSON.parse(await readFile(new URL('../frontend/content.json',import.meta.url),'utf8')));
const publicDir = fileURLToPath(new URL('../frontend/',import.meta.url));
mongoose.set('bufferCommands',false);
const Portfolio = mongoose.model('Portfolio',new mongoose.Schema({_id:String,data:{type:mongoose.Schema.Types.Mixed,required:true}},{timestamps:true}));
const Message = mongoose.model('Message',new mongoose.Schema({name:String,email:String,message:String,read:{type:Boolean,default:false},notification:{type:String,default:'not-configured'}},{timestamps:true}));
const Session = mongoose.model('Session',new mongoose.Schema({hash:{type:String,unique:true,required:true},expiresAt:{type:Date,expires:0,required:true}}));
const Media=mongoose.model('Media',new mongoose.Schema({mime:String,name:String,size:Number,data:Buffer},{timestamps:true}));
const Visit=mongoose.model('Visit',new mongoose.Schema({_id:String,count:{type:Number,default:0}}));
const Rate=mongoose.model('Rate',new mongoose.Schema({_id:String,count:{type:Number,default:0},expiresAt:{type:Date,expires:0}}));
let connection;
async function ready(){
  if(!MONGODB_URI) throw Object.assign(new Error('Database not configured.'),{status:503});
  if(!connection) connection=(async()=>{
    await mongoose.connect(MONGODB_URI,{serverSelectionTimeoutMS:5000,maxPoolSize:5});
    await Portfolio.updateOne({_id:'main'},{$setOnInsert:{data:defaults}},{upsert:true});
  })().catch(error=>{connection=undefined;throw error;});
  await connection;
}
const passwordHash=adminConfigured?bcrypt.hash(ADMIN_PASSWORD,12):null;
const smtpConfigured=Boolean(process.env.SMTP_HOST&&process.env.SMTP_USER&&process.env.SMTP_PASS&&process.env.SMTP_FROM&&process.env.NOTIFY_EMAIL);
const mailer=smtpConfigured?nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||587),secure:process.env.SMTP_PORT==='465',requireTLS:process.env.SMTP_PORT!=='465',auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS},connectionTimeout:4000,greetingTimeout:4000,socketTimeout:5000}):null;
async function notify(message){
  if(!mailer)return 'not-configured';
  try{await mailer.sendMail({from:process.env.SMTP_FROM,to:process.env.NOTIFY_EMAIL,replyTo:message.email,subject:'Portfolio contact message',text:`Name: ${message.name}\nEmail: ${message.email}\n\n${message.message}`});return 'sent';}
  catch{console.error('Portfolio notification delivery failed.');return 'failed';}
}

const app = express();
if (process.env.TRUST_PROXY === '1' || process.env.VERCEL === '1') app.set('trust proxy',1);
app.disable('x-powered-by');
app.use(helmet({contentSecurityPolicy:{directives:{imgSrc:["'self'","https:","data:"]}}}));
app.use(express.json({limit:'200kb'}),cookieParser());
app.use('/api',(_req,res,next)=>{res.set('Cache-Control','no-store');next();});
// Shared fixed-window counters persist across serverless instances; no raw IP is stored.
const limit=(name,max,windowMs)=>async(req,res,next)=>{
  const bucket=Math.floor(Date.now()/windowMs);
  const key=createHash('sha256').update([JWT_SECRET||'portfolio',name,req.ip,bucket].join(':')).digest('hex');
  const record=await Rate.findOneAndUpdate({_id:key},{$inc:{count:1},$setOnInsert:{expiresAt:new Date((bucket+2)*windowMs)}},{upsert:true,new:true});
  if(record.count>max)return res.status(429).json({error:'Too many requests. Try again later.'});
  next();
};
app.get('/api/health',async(_req,res)=>{try{await ready();await mongoose.connection.db.command({ping:1});res.json({status:'ok',adminConfigured,emailConfigured:smtpConfigured});}catch{res.status(503).json({status:'unavailable'});}});
app.use('/api',async(_req,res,next)=>{try{await ready();next();}catch{res.status(503).json({error:'Database temporarily unavailable.'});}});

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
  if(!adminConfigured)return res.status(503).json({error:'Admin login is not configured.'});
  let claims;
  try { claims=jwt.verify(req.headers.authorization?.replace(/^Bearer /,''),JWT_SECRET,{issuer:'kiran-portfolio',algorithms:['HS256'],subject:'admin'}); }
  catch { return res.status(401).json({error:'Sign in required.'}); }
  if (!mongoose.isValidObjectId(claims.sid) || !await Session.exists({_id:claims.sid,expiresAt:{$gt:new Date()}})) return res.status(401).json({error:'Session expired.'});
  next();
}
app.get('/api/portfolio',async(_req,res)=>res.json((await Portfolio.findById('main').lean()).data));
app.post('/api/contact',limit('contact',5,15*60*1000),async(req,res)=>{
  if (req.body?.website) return res.status(400).json({error:'Invalid submission.'});
  const message=await Message.create(validateMessage(req.body));
  message.notification=await notify(message);await message.save();
  res.status(201).json({message:'Thanks! Your message was received.'});
});
app.post('/api/auth/login',limit('login',8,15*60*1000),async(req,res)=>{
  if(!adminConfigured)return res.status(503).json({error:'Admin login is not configured.'});
  const {email,password}=req.body||{};
  if (typeof email!=='string'||typeof password!=='string'||Buffer.byteLength(password)>72) return res.status(401).json({error:'Invalid credentials.'});
  const valid=await bcrypt.compare(password,await passwordHash);
  if (!valid||email.trim().toLowerCase()!==ADMIN_EMAIL.trim().toLowerCase()) return res.status(401).json({error:'Invalid credentials.'});
  if (req.cookies.refresh) await Session.deleteOne({hash:digest(req.cookies.refresh)});
  res.json({accessToken:await newSession(res)});
});
app.post('/api/auth/refresh',limit('refresh',40,15*60*1000),async(req,res)=>{
  if(!adminConfigured)return res.status(503).json({error:'Admin login is not configured.'});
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
app.post('/api/visit',limit('visit',60,60*1000),async(_req,res)=>{
  const day=new Date().toISOString().slice(0,10);
  await Visit.updateOne({_id:day},{$inc:{count:1}},{upsert:true});
  res.sendStatus(204);
});
app.get('/api/admin/analytics',protect,async(_req,res)=>{
  const since=new Date(Date.now()-29*86400000).toISOString().slice(0,10);
  const [days,total,unread,messages]=await Promise.all([Visit.find({_id:{$gte:since}}).sort({_id:1}).lean(),Visit.aggregate([{$group:{_id:null,total:{$sum:'$count'}}}]),Message.countDocuments({read:false}),Message.countDocuments()]);
  res.json({days,total:total[0]?.total||0,unread,messages});
});
app.post('/api/admin/media',protect,express.raw({type:['image/jpeg','image/png','image/webp','application/pdf'],limit:'2mb'}),async(req,res)=>{
  const mime=req.get('content-type')?.split(';')[0];
  const data=validateMedia(req.body,mime);
  const totals=await Media.aggregate([{$group:{_id:null,size:{$sum:'$size'}}}]);
  if((totals[0]?.size||0)+data.length>20*1024*1024)return res.status(413).json({error:'Media storage quota reached (20 MB). Remove unused files first.'});
  const name=String(req.get('x-file-name')||'upload').replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,120);
  const item=await Media.create({mime,name,size:data.length,data});
  res.status(201).json({url:'/api/media/'+item.id,name:item.name});
});
app.get('/api/media/:id',async(req,res)=>{
  if(!mongoose.isValidObjectId(req.params.id))return res.sendStatus(404);
  const item=await Media.findById(req.params.id);
  if(!item)return res.sendStatus(404);
  res.set({'Content-Type':item.mime,'Content-Disposition':(item.mime==='application/pdf'?'attachment':'inline')+'; filename="'+item.name+'"','Cache-Control':'public, max-age=3600'}).send(item.data);
});
app.get('/api/admin/media',protect,async(_req,res)=>res.json(await Media.find().select('-data').sort({createdAt:-1}).limit(100).lean()));
app.delete('/api/admin/media/:id',protect,async(req,res)=>{
  if(!mongoose.isValidObjectId(req.params.id))return res.sendStatus(404);
  const content=await Portfolio.findById('main').lean();
  if(JSON.stringify(content.data).includes('/api/media/'+req.params.id))return res.status(409).json({error:'Remove this file from the published portfolio before deleting it.'});
  await Media.deleteOne({_id:req.params.id});res.json({message:'File removed.'});
});
app.use('/api',(_req,res)=>res.status(404).json({error:'Not found.'}));
app.use(express.static(publicDir));
app.use((err,_req,res,_next)=>{
  const status=err.status>=400&&err.status<500?err.status:500;
  if(status===500) console.error(err.message);
  res.status(status).json({error:status===500?'Unable to complete request.':err.message});
});
export default app;
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const server=app.listen(process.env.PORT||5000,()=>console.log('Portfolio server started.'));
  for(const signal of ['SIGTERM','SIGINT']) process.on(signal,()=>server.close(async()=>{await mongoose.disconnect();process.exit(0);}));
}
