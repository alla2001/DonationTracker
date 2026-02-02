import express from 'express';
import cors from 'cors';
import session from 'express-session';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import cron from 'node-cron';

import database from './database.js';
import apiRoutes from './routes/api.js';
import authRoutes from './routes/auth.js';
import { initDiscordBot } from './discord/bot.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const httpServer = createServer(app);

// Socket.io setup
const io = new Server(httpServer, {
  cors: {
    origin: process.env.NODE_ENV === 'production'
      ? false
      : ['http://localhost:5173', 'http://localhost:3000'],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? false
    : ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Make io accessible to routes
app.set('io', io);

// Routes
app.use('/api', apiRoutes);
app.use('/auth', authRoutes);

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '..', 'client', 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'client', 'dist', 'index.html'));
  });
}

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Send initial stats on connection
  socket.emit('stats', database.getStats());

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Broadcast function for updates
export function broadcastUpdate(event, data) {
  io.emit(event, data);
}

// Cron job for monthly reset (runs at midnight on the 1st of each month)
cron.schedule('0 0 1 * *', () => {
  console.log('Running monthly reset...');
  const result = database.performMonthlyReset();
  console.log(`Monthly reset complete. Archived ${result.archived} milestones for ${result.month}`);
  broadcastUpdate('stats', database.getStats());
});

// Initialize Discord bot
let discordClient = null;
if (process.env.DISCORD_TOKEN) {
  discordClient = await initDiscordBot(broadcastUpdate);
} else {
  console.log('No DISCORD_TOKEN found, running without Discord bot');
}

// Export for use in routes
export { discordClient };

// Start server
const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API available at http://localhost:${PORT}/api`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  database.close();
  if (discordClient) {
    discordClient.destroy();
  }
  process.exit(0);
});
