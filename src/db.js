const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'data.db'));

const init = () => {
  db.exec(`CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    max_guests INTEGER DEFAULT 1,
    is_available INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.exec(`CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id INTEGER,
    check_in DATE,
    check_out DATE,
    guest_name TEXT,
    guest_contact TEXT,
    status TEXT DEFAULT 'confirmed',
    FOREIGN KEY (room_id) REFERENCES rooms (id)
  )`);

  db.exec(`CREATE TABLE IF NOT EXISTS inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id INTEGER,
    check_in DATE,
    check_out DATE,
    guest_name TEXT,
    guest_contact TEXT,
    guest_message TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (room_id) REFERENCES rooms (id)
  )`);

  db.exec(`CREATE TABLE IF NOT EXISTS conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id TEXT UNIQUE,
    role TEXT,
    current_step TEXT,
    collected_data TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
};

const getRooms = (availableOnly = false) => {
  const query = availableOnly 
    ? 'SELECT * FROM rooms WHERE is_available = 1' 
    : 'SELECT * FROM rooms';
  return db.prepare(query).all();
};

const addRoom = (room) => {
  const stmt = db.prepare(
    'INSERT INTO rooms (name, description, max_guests, is_available) VALUES (?, ?, ?, ?)'
  );
  const info = stmt.run(room.name, room.description, room.max_guests || 1, room.is_available !== false ? 1 : 0);
  return { id: info.lastInsertRowid, ...room };
};

const setRoomAvailability = (roomId, isAvailable) => {
  const stmt = db.prepare('UPDATE rooms SET is_available = ? WHERE id = ?');
  stmt.run(isAvailable ? 1 : 0, roomId);
};

const checkAvailability = (roomId, checkIn, checkOut) => {
  const stmt = db.prepare(
    `SELECT COUNT(*) as count FROM bookings 
     WHERE room_id = ? AND status = 'confirmed' 
     AND ((check_in <= ? AND check_out > ?) OR (check_in < ? AND check_out >= ?))`
  );
  const row = stmt.get(roomId, checkOut, checkIn, checkIn, checkOut);
  return row.count === 0;
};

const createInquiry = (inquiry) => {
  const stmt = db.prepare(
    'INSERT INTO inquiries (room_id, check_in, check_out, guest_name, guest_contact, guest_message) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const info = stmt.run(inquiry.room_id, inquiry.check_in, inquiry.check_out, inquiry.guest_name, inquiry.guest_contact, inquiry.guest_message);
  return { id: info.lastInsertRowid, ...inquiry };
};

const getInquiries = () => {
  return db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC').all();
};

const getOrCreateConversation = (chatId, role) => {
  const select = db.prepare('SELECT * FROM conversations WHERE chat_id = ?');
  let row = select.get(chatId);
  
  if (row) return row;
  
  const insert = db.prepare(
    'INSERT INTO conversations (chat_id, role, current_step, collected_data) VALUES (?, ?, ?, ?)'
  );
  const info = insert.run(chatId, role, 'start', '{}');
  return { id: info.lastInsertRowid, chat_id: chatId, role, current_step: 'start', collected_data: '{}' };
};

const updateConversation = (chatId, step, data) => {
  const stmt = db.prepare(
    'UPDATE conversations SET current_step = ?, collected_data = ?, updated_at = CURRENT_TIMESTAMP WHERE chat_id = ?'
  );
  stmt.run(step, JSON.stringify(data), chatId);
};

module.exports = {
  init,
  getRooms,
  addRoom,
  setRoomAvailability,
  checkAvailability,
  createInquiry,
  getInquiries,
  getOrCreateConversation,
  updateConversation
};