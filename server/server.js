const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const { Server } = require('socket.io');

dotenv.config();

const app = express();
const server = http.createServer(app);

// Configure CORS for both development and production
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://www.visiteno.com',
  'https://visiteno.com',
  'https://naija-3i0z.onrender.com',      // Render static site (frontend)
  'https://naijaandoverseas.com',
  'https://www.naijaandoverseas.com',
  // CLIENT_URL may hold one origin or several, comma-separated (no trailing slash)
  ...(process.env.CLIENT_URL || '').split(',').map((o) => o.trim().replace(/\/+$/, '')),
].filter(Boolean);

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Socket.io — real-time whiteboard sync ──────────────────────────────────
const io = new Server(server, {
  cors: { origin: allowedOrigins, credentials: true },
});

io.on('connection', (socket) => {
  socket.on('board:join', (roomId) => socket.join(`board:${roomId}`));
  socket.on('board:leave', (roomId) => socket.leave(`board:${roomId}`));

  // Tutor drawing events → forward to everyone else in the board room
  ['board:begin', 'board:move', 'board:end', 'board:clear', 'board:text', 'board:eq'].forEach((ev) => {
    socket.on(ev, ({ roomId, ...rest }) => socket.to(`board:${roomId}`).emit(ev, rest));
  });

  // Full-canvas sync handshake: student requests → tutor responds directly to student
  socket.on('board:sync-request', ({ roomId }) => {
    socket.to(`board:${roomId}`).emit('board:sync-request', { from: socket.id });
  });
  socket.on('board:sync-response', ({ to, dataUrl }) => {
    io.to(to).emit('board:sync', { dataUrl });
  });
});

// Routes
// Lightweight wake-up / uptime check — no database work
app.get('/api/health', (req, res) => res.json({ ok: true, time: Date.now() }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/schools', require('./routes/schools'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/study-abroad', require('./routes/studyAbroad'));
app.use('/api/blog', require('./routes/blog'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/payment', require('./routes/payment'));
app.use('/api/users', require('./routes/users'));
app.use('/api/tutors', require('./routes/tutors'));
app.use('/api/classroom', require('./routes/classroom'));
app.use('/api/homework', require('./routes/homework'));
app.use('/api/learning', require('./routes/learning'));
app.use('/api/schedule', require('./routes/schedule'));
app.use('/api/gcalendar', require('./routes/gcalendar'));
app.use('/api/subscriptions', require('./routes/subscriptions'));
app.use('/api/videos', require('./routes/videos'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/banner', require('./routes/banner'));
app.use('/api/coupons', require('./routes/coupons'));
app.use('/api/tutor-quiz', require('./routes/tutorQuiz'));
app.use('/api/admission', require('./routes/admission'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/admin/analytics', require('./routes/analytics'));
app.use('/api/notifications', require('./routes/notifications'));

app.get('/', (req, res) => res.json({ message: 'Education Education Naija & Overseas API running' }));

async function seedDemoVideos() {
  try {
    const Video = require('./models/Video');
    const count = await Video.countDocuments();
    if (count > 0) return;
    const DEMO_VIDEOS = require('./seedVideos').DEMO_VIDEOS;
    await Video.insertMany(DEMO_VIDEOS);
    console.log(`✅ ${DEMO_VIDEOS.length} demo videos seeded`);
  } catch (err) {
    console.warn('Video seed skipped:', err.message);
  }
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected');
    await seedDemoVideos();
    // Start reminder cron job (sends 24h and 1h email reminders for sessions)
    require('./jobs/reminders').initReminders();
    server.listen(process.env.PORT || 5000, () =>
      console.log(`Server running on port ${process.env.PORT || 5000}`)
    );
  })
  .catch((err) => console.error('MongoDB connection error:', err));
