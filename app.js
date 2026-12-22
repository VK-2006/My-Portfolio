import express from 'express';
import backend from './backend/server.js';
const app = express();
app.disable('x-powered-by');
if (process.env.VERCEL === '1') app.set('trust proxy',1);
app.use(backend);
export default app;
