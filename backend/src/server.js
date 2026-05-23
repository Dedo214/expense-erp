const envPath = process.env.NODE_ENV === 'production'
  ? require('path').join(__dirname, '../.env.production')
  : require('path').join(__dirname, '../.env');
require('dotenv').config({ path: envPath });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');

const logger = require('./utils/logger');
const { generalLimiter } = require('./middleware/rateLimit');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();
const server = http.createServer(app);

const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    credentials: true,
  },
});

app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(cors({
  origin: corsOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(generalLimiter);
app.use(morgan('combined', { stream: logger.stream }));

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/assets', express.static(path.join(__dirname, '../../assets')));

app.use('/api/setup', require('./routes/setup'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/treasury', require('./routes/treasury'));
app.use('/api/settlements', require('./routes/settlements'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/users', require('./routes/users'));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0',
  });
});

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication required'));
  try {
    const { verifyToken } = require('./config/auth');
    const decoded = verifyToken(token);
    socket.userId = decoded.userId;
    next();
  } catch (err) {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket) => {
  logger.info(`WebSocket client connected: ${socket.userId}`);
  socket.join(`user:${socket.userId}`);
  socket.on('join:notifications', () => {
    socket.join(`notifications:${socket.userId}`);
  });
  socket.on('disconnect', () => {
    logger.info(`WebSocket client disconnected: ${socket.userId}`);
  });
});

app.set('io', io);
app.use(notFoundHandler);
app.use(errorHandler);

const PORT = parseInt(process.env.PORT) || 5000;
const HOST = process.env.HOST || '0.0.0.0';

async function autoInit() {
  const dbPath = path.join(__dirname, '../data/expense_erp.db');
  if (process.env.DB_TYPE === 'postgresql') {
    logger.info('📡 PostgreSQL mode detected — running schema migration if needed');
    try {
      const schema = require('./config/schema');
      if (typeof schema.run === 'function') {
        await schema.run();
        logger.info('✅ PostgreSQL schema migration complete');
      }
    } catch (err) {
      logger.warn(`Schema migration note: ${err.message}`);
    }
    return;
  }

  if (!fs.existsSync(path.join(__dirname, '../data'))) {
    fs.mkdirSync(path.join(__dirname, '../data'), { recursive: true });
  }

  if (!fs.existsSync(dbPath)) {
    logger.info('📁 No database found. Running first-time setup...');
    const { spawn } = require('child_process');
    const setup = spawn('node', [path.join(__dirname, 'config/init.js')], {
      stdio: 'inherit',
      cwd: path.join(__dirname, '..'),
      env: { ...process.env },
    });
    await new Promise((resolve, reject) => {
      setup.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Setup exited with code ${code}`));
      });
      setup.on('error', reject);
    });
    logger.info('✅ First-time setup complete');
  } else {
    logger.info('📁 Database found');
  }
}

server.listen(PORT, HOST, async () => {
  const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
  logger.info(`
╔═══════════════════════════════════════════════╗
║     ERP Expense Management System - API       ║
║     Running on ${protocol}://${HOST}:${PORT}           ║
║     Environment: ${process.env.NODE_ENV || 'development'}                 ║
╚═══════════════════════════════════════════════╝
  `);

  try {
    await autoInit();
    logger.info('✓ Application is ready');
  } catch (err) {
    logger.warn(`Auto-init note: ${err.message}`);
  }
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection', { reason: reason?.message, stack: reason?.stack });
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', { message: error.message, stack: error.stack });
  process.exit(1);
});

module.exports = { app, server, io };
