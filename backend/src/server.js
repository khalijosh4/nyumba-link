require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const { testConnection } = require('./config/database');
const { startCronJobs } = require('./utils/cronJobs');

const app = express();
const PORT = Number(process.env.PORT) || 5001;
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:4180', 'http://127.0.0.1:4180',
  'http://localhost:5173', 'http://localhost:3000', 'http://localhost:19006',
].filter(Boolean);

function validateEnv(){
  const required=['DB_HOST','DB_NAME','DB_USER','JWT_SECRET'];
  const missing=required.filter((key)=>!process.env[key]);
  if(missing.length) throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  if(!Number.isInteger(PORT)||PORT<1||PORT>65535) throw new Error(`Invalid PORT: ${process.env.PORT}`);
  if(process.env.NODE_ENV==='production'&&(/replace_with|your_|placeholder/.test(process.env.JWT_SECRET))){
    throw new Error('JWT_SECRET must be a real secret in production');
  }
}

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin:(origin,callback)=>{
    if(!origin||allowedOrigins.includes(origin)||process.env.NODE_ENV!=='production') return callback(null,true);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true, methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));
app.use('/api/', rateLimit({
  windowMs:parseInt(process.env.RATE_LIMIT_WINDOW_MS)||900000,
  max:parseInt(process.env.RATE_LIMIT_MAX)||100,
  standardHeaders:true, legacyHeaders:false,
  skip:(req)=>req.originalUrl.startsWith('/api/payments/status/'),
}));
app.use('/api/auth/', rateLimit({ windowMs:900000, max:10, message:{error:'Too many auth attempts. Wait 15 min.'} }));
app.use('/api/payments/initiate', rateLimit({ windowMs:300000, max:5, message:{error:'Too many payment requests.'} }));
app.use('/api/payments/mpesa/callback', rateLimit({ windowMs:300000, max:200, message:{error:'Too many payment callbacks.'} }));
app.use(express.json({ limit:'10mb' }));
app.use(express.urlencoded({ extended:true, limit:'10mb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/health', (req,res) => res.json({ status:'OK', app:'NyumbaLink API', version:'1.0.0', env:process.env.NODE_ENV }));

app.use('/api/auth',     require('./routes/auth.routes'));
app.use('/api/listings', require('./routes/listing.routes'));
app.use('/api/bookings', require('./routes/booking.routes'));
app.use('/api/payments', require('./routes/payment.routes'));
app.use('/api/users',    require('./routes/user.routes'));
app.use('/api/admin',    require('./routes/admin.routes'));
app.use('/api/upload',   require('./routes/upload.routes'));

app.use((req,res) => res.status(404).json({ error:`Route ${req.method} ${req.path} not found` }));
app.use((err,req,res,next) => {
  console.error('Error:', err.message);
  if (err.code==='23505') return res.status(409).json({ error:'Resource already exists' });
  if (err.code==='23503') return res.status(400).json({ error:'Referenced resource not found' });
  res.status(err.status||500).json({ error: process.env.NODE_ENV==='production' ? 'Internal server error' : err.message });
});

async function start() {
  try {
    validateEnv();
    await testConnection(); console.log('✅ Database connected');
    startCronJobs();        console.log('✅ Cron jobs started');
    app.listen(PORT, () => console.log(`\n🏠 NyumbaLink API → http://localhost:${PORT}\n`));
  } catch(err) { console.error('❌ Startup failed:', err); process.exit(1); }
}
module.exports = { app, start, validateEnv };
