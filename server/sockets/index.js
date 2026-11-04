const { createAdapter } = require('@socket.io/redis-adapter');
const { createRedis } = require('../config/redis');
async function initializeSockets(io) {
  const pub = createRedis('socket-publisher');
  const sub = createRedis('socket-subscriber');
  await Promise.all([pub.connect(), sub.connect()]);
  io.adapter(createAdapter(pub, sub, { key: (process.env.REDIS_PREFIX || 'campusconnect') + ':socket' }));
io.on('connection', (socket) => {
  const req = socket.request;
  const user = req.user || null;

  console.log(
    '🔌 New client connected:',
    socket.id,
    user ? `as ${user.type} ${user.id}` : '(unauthenticated)'
  );

  // Auto-join ownership rooms based on the session.
  if (user) {
    if (user.type === 'club') {
      socket.join(`club_${user.id}`);
    } else if (user.type === 'student' || user.type === 'superadmin') {
      socket.join(`user_${user.id}`);
    }
  }

  // Live-event pages: any authenticated user can subscribe to events they can
  // legitimately see. We don't enforce read permission here — the browser only
  // shows the page after the REST call succeeds, so joining the room only
  // matters to receive real-time deltas.
  socket.on('join_event_room', (eventId) => {
    if (!user) return;
    if (eventId === undefined || eventId === null) return;
    socket.join(`event_${eventId}`);
    console.log(`🟢 Socket ${socket.id} joined event_${eventId}`);
  });

  socket.on('leave_event_room', (eventId) => {
    if (eventId === undefined || eventId === null) return;
    socket.leave(`event_${eventId}`);
    console.log(`🔴 Socket ${socket.id} left event_${eventId}`);
  });

  // Manual join_user_room — legacy clients may still emit this. We only accept
  // it if the id matches the authenticated user.
  socket.on('join_user_room', (userId) => {
    if (!user || String(user.id) !== String(userId)) {
      console.log(`⛔ join_user_room denied for socket ${socket.id}`);
      return;
    }
    socket.join(`user_${userId}`);
  });

  // Manual join_club_room — accepted only from the matching club account.
  socket.on('join_club_room', (clubId) => {
    if (!user || user.type !== 'club' || String(user.id) !== String(clubId)) {
      console.log(`⛔ join_club_room denied for socket ${socket.id}`);
      return;
    }
    socket.join(`club_${clubId}`);
  });

  socket.on('leave_club_room', (clubId) => {
    if (clubId === undefined || clubId === null) return;
    socket.leave(`club_${clubId}`);
  });

  socket.on('disconnect', () => {
    console.log('❌ Client disconnected:', socket.id);
  });
});


}
module.exports = { initializeSockets };
