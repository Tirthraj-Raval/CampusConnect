const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const session = require('express-session');
const passport = require('passport');
require('../config/environment');
require('../config/passport');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const pool = require('../utils/db');
const { studentNeedsOnboarding, clubNeedsSetup } = require('../utils/identity');
const universityRoutes = require('../routes/university');
const adminRoutes = require('../routes/admin');
const clubRoutes = require('../routes/club'); // adjust path as needed
const clubAuthRoutes = require('../routes/clubAuth');

const analyticsRoutes = require("../routes/analytics");
const committeeRoutes = require("../routes/committee");
const activityRoutes = require("../routes/activity");
const registrationRoutes = require("../routes/registrations");
const { downloadFile: downloadFormFile } = require("../controllers/registrationController");
const feedbackRoutes = require("../routes/feedback");
const notificationsRoutes = require("../routes/notifications");
const certificatesRoutes = require("../routes/certificates");
const rsvpsRoutes = require("../routes/rsvps");

const studentRoutes = require('../routes/student');
const studentAuth = require('../routes/studentAuth');

const { RedisStore } = require('connect-redis');
const { createSessionClient, closeRedis } = require('../config/redis');
const { initializeSockets } = require('../sockets');
const { initializeStorage } = require('../services/storage');
const { closeQueue } = require('../queues');
const sessionClient = createSessionClient();
const app = express();
const PORT = process.env.PORT || 5000;
const appUrl = process.env.APP_URL || 'http://localhost:3000';
const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';

const allowedOrigins = [
  process.env.APP_URL,
  process.env.BACKEND_URL,
  'http://localhost:3000',
  'http://localhost:5000',
].filter(Boolean);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Store Socket.IO instance in app for use in controllers
app.set('socketio', io);

// ✅ Middleware
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));

app.set('trust proxy', 1);

// Club About pages can be up to 100,000 characters, which is over the 100kb default once JSON escapes it.
app.use(express.json({ limit: '300kb' }));
app.use(morgan('dev'));

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is not set — refusing to start with an insecure fallback.');
}

// Session middleware is extracted into a variable so we can share it with
// Socket.IO via io.engine.use(...) — that's what gives every socket access
// to the authenticated Passport user on socket.request.user.
const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET,
  store: new RedisStore({ client: sessionClient, prefix: (process.env.REDIS_PREFIX || 'campusconnect') + ':session:' }),
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  }
});

app.use(sessionMiddleware);
app.use(passport.initialize());
app.use(passport.session());

// Share session + passport with Socket.IO so socket handlers see req.user.
io.engine.use(sessionMiddleware);
io.engine.use(passport.initialize());
io.engine.use(passport.session());

// Certificate Route files
// Replace your current certificate route with:
app.use('/certificates', express.static(path.join(__dirname, '../certificates'), {
  setHeaders: (res) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  }
}));

// ✅ Mount routers
app.use('/api/university', universityRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/club', clubRoutes);
app.use('/auth/club', clubAuthRoutes);
// Dashboard routes
app.use("/api/clubs", analyticsRoutes);
app.use("/api/clubs", committeeRoutes);
app.use("/api/clubs", activityRoutes);
app.use("/api/clubs", registrationRoutes);
// Private registration files (payment screenshots, uploaded answers).
app.get('/api/forms/responses/:responseId/files/:field', downloadFormFile);
app.use('/api/clubs', rsvpsRoutes);
app.use("/api/clubs", feedbackRoutes);
app.use("/api/clubs", notificationsRoutes);
app.use("/api/clubs", certificatesRoutes);

// Student routes
app.use('/api/files', require('../routes/files'));
app.use('/api/student', studentRoutes);
app.use('/auth/student', studentAuth);


// ---------------------------------------------------------------------------
// Socket.IO — authenticated sessions + room conventions.
// ---------------------------------------------------------------------------
// Room conventions:
//   user_<userId>   → per-user firehose (notifications, personal RSVP echoes)
//   club_<clubId>   → per-club firehose (new subscription, new feedback, etc.)
//   event_<eventId> → live event page (seat counter, live updates)
//
// The server OWNS the room name — clients emit bare IDs and the server prefixes
// them. Ownership rooms (`user_*`, `club_*`) are auto-joined on connect based
// on the authenticated session, so clients don't have to remember. Membership
// in the ownership rooms is also enforced: you cannot subscribe to another
// user's notification firehose even if you know their id.
// Google login routes live in routes/studentAuth.js and routes/clubAuth.js
// (mounted above). A second copy here could never run because the routers
// answer first.

// ✅ Auth Session Info
app.get('/api/auth/me', (req, res) => {
  if (!req.isAuthenticated() || !req.user) {
    return res.status(401).json({ message: 'Not authenticated' });
  }
  const user = req.user;
  if (!['student', 'superadmin', 'club'].includes(user.type)) {
    return res.status(500).json({ message: 'Unknown user type' });
  }
  // The Google account id is never needed in the browser.
  const { google_id, ...safeUser } = user;
  return res.status(200).json({
    type: user.type,
    user: safeUser,
    onboarding_required: studentNeedsOnboarding(user),
    setup_required: clubNeedsSetup(user),
  });
});



// 📤  Log the user out
app.get('/auth/logout', (req, res) => {
  req.logout(() => {
    req.session.destroy(err => {
      if (err) {
        console.error('Session destroy error:', err);
        return res.status(500).send('Logout failed');
      }
      res.clearCookie('connect.sid');
      return res.status(200).json({ success: true });
    });
  });
});

// ✅ Health Check
app.get('/api/health', (req, res) => {
  res.json({ message: 'Backend running fine' });
});

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  const timer = setTimeout(() => process.exit(1), 15000); timer.unref();
  await new Promise(resolve => io.close(resolve));
  await closeQueue();
  await closeRedis();
  if (sessionClient.isOpen) {
    if (sessionClient.isReady) await sessionClient.close();
    else sessionClient.destroy();
  }
  await pool.end();
  clearTimeout(timer);
}
async function start() {
  let startupTimer;
  try {
    await Promise.race([
      Promise.all([sessionClient.connect(), initializeSockets(io), initializeStorage(), pool.query('SELECT 1')]),
      new Promise((_, reject) => { startupTimer = setTimeout(() => reject(new Error('Startup timeout')), 20000); }),
    ]);
  } finally { clearTimeout(startupTimer); }
  server.listen(PORT, () => console.log('Server listening on port ' + PORT));
}
process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
start().catch(async () => {
  console.error('Infrastructure startup failed. Check database, Redis and Blob configuration.');
  await shutdown(); process.exitCode = 1;
});
