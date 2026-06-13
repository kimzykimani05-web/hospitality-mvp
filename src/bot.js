const db = require('./db');

const STEPS = {
  START: 'start',
  ASK_DATES: 'ask_dates',
  ASK_ROOM: 'ask_room',
  ASK_NAME: 'ask_name',
  ASK_CONTACT: 'ask_contact',
  CONFIRM: 'confirm',
  COMPLETE: 'complete'
};

const extractDate = (text) => {
  const dateMatch = text.match(/(\d{1,2})[/\-](\d{1,2})[/\-](\d{2,4})|(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i);
  if (dateMatch) {
    const month = dateMatch[2] || dateMatch[4];
    const day = dateMatch[1] || dateMatch[3];
    const year = dateMatch[3] || new Date().getFullYear();
    return `${month.padStart(2, '0')}/${day.padStart(2, '0')}/${year}`;
  }
  return null;
};

const extractDates = (text) => {
  const checkIn = extractDate(text);
  const afterMatch = text.match(/(?:after|from|starting)\s+(.*)/i);
  const beforeMatch = text.match(/(?:before|to|till|until)\s+(.*)/i);
  
  if (checkIn) {
    let checkOut = checkIn;
    if (afterMatch || beforeMatch) {
      const rangeMatch = text.match(/(\d+)\s*(?:night|day|week)/i);
      if (rangeMatch) {
        const days = parseInt(rangeMatch[1]);
        const date = new Date(checkIn);
        date.setDate(date.getDate() + days);
        checkOut = date.toISOString().split('T')[0].replace(/-/g, '/');
      }
    }
    return { checkIn, checkOut };
  }
  return null;
};

const getFAQAnswer = (question) => {
  const q = question.toLowerCase();
  if (q.includes('wifi') || q.includes('internet')) {
    return 'Free high-speed WiFi is available throughout the property.';
  }
  if (q.includes('parking') || q.includes('car')) {
    return 'Free parking is available on-site for guests.';
  }
  if (q.includes('breakfast') || q.includes('food')) {
    return 'Breakfast is available upon request. Please contact the host for details.';
  }
  if (q.includes('location') || q.includes('where') || q.includes('area')) {
    return 'The property is located in a central area. Exact address will be shared after booking confirmation.';
  }
  return null;
};

const processMessage = async (message, chatId, channel, ctx) => {
  const text = message.toLowerCase().trim();

  const faqAnswer = getFAQAnswer(text);
  if (faqAnswer) {
    await channel.sendMessage(chatId, faqAnswer);
    return;
  }

  const conv = db.getOrCreateConversation(chatId, 'guest');
  const data = JSON.parse(conv.collected_data || '{}');

  if (text.includes('available') || text.includes('book') || text.includes('room') || text.includes('stay')) {
    const rooms = db.getRooms(true);
    if (rooms.length === 0) {
      await channel.sendMessage(chatId, 'Sorry, no rooms are currently available. Please contact the host for more information.');
      return;
    }

    const dates = extractDates(text);
    if (dates) {
      data.check_in = dates.checkIn;
      data.check_out = dates.checkOut;
      db.updateConversation(chatId, STEPS.ASK_ROOM, data);
      const roomList = rooms.map((r, i) => `${i + 1}. ${r.name} - ${r.description || 'Cozy room for ' + r.max_guests + ' guests'}`).join('\n');
      await channel.sendMessage(chatId, `Available rooms:\n${roomList}\n\nWhich room interests you? (Reply with number)`);
    } else {
      db.updateConversation(chatId, STEPS.ASK_DATES, data);
      await channel.sendMessage(chatId, 'When would you like to stay? Please provide your check-in and check-out dates (e.g., "Dec 15 to Dec 20").');
    }
    return;
  }

  if (conv.current_step === STEPS.ASK_DATES) {
    const dates = extractDates(text);
    if (dates) {
      data.check_in = dates.checkIn;
      data.check_out = dates.checkOut;
      db.updateConversation(chatId, STEPS.ASK_ROOM, data);
      const rooms = db.getRooms(true);
      const roomList = rooms.map((r, i) => `${i + 1}. ${r.name}`).join('\n');
      await channel.sendMessage(chatId, `Available rooms:\n${roomList}\n\nWhich room? (Reply with number)`);
    } else {
      await channel.sendMessage(chatId, `I didn't catch the dates. Please try again (e.g., "Dec 15 to Dec 20").`);
    }
    return;
  }

  if (conv.current_step === STEPS.ASK_ROOM) {
    const rooms = db.getRooms(true);
    const roomIndex = parseInt(text) - 1;
    if (roomIndex >= 0 && roomIndex < rooms.length) {
      data.room_id = rooms[roomIndex].id;
      data.room_name = rooms[roomIndex].name;
      db.updateConversation(chatId, STEPS.ASK_NAME, data);
      await channel.sendMessage(chatId, `Great! What's your name?`);
    } else {
      await channel.sendMessage(chatId, 'Please select a room by number (1, 2, etc.).');
    }
    return;
  }

  if (conv.current_step === STEPS.ASK_NAME) {
    data.guest_name = text;
    db.updateConversation(chatId, STEPS.ASK_CONTACT, data);
    await channel.sendMessage(chatId, `Thanks! How can we reach you? (phone number or email)`);
    return;
  }

  if (conv.current_step === STEPS.ASK_CONTACT) {
    data.guest_contact = text;
    db.updateConversation(chatId, STEPS.CONFIRM, data);
    const summary = `New inquiry:\nRoom: ${data.room_name || 'Selected room'}\nDates: ${data.check_in} to ${data.check_out}\nGuest: ${data.guest_name}\nContact: ${data.guest_contact}`;
    await channel.sendMessage(chatId, `Perfect! I've collected your inquiry. Here's what we have:\n\n${summary}\n\nThe host will contact you shortly to confirm availability.`);
    db.createInquiry(data);
    await channel.sendToHost(`New inquiry from ${data.guest_name}:\n${data.guest_contact}\nDates: ${data.check_in} to ${data.check_out}`);
    return;
  }
};

const processHostCommand = async (command, chatId, channel, ctx) => {
  if (command === 'addroom') {
    await channel.sendMessage(chatId, 'To add a room, use: /addroom Name | Description | Max guests (optional)');
  }
};

const processHostMessage = async (message, chatId, channel, ctx) => {
  const text = message.toLowerCase().trim();
  
  if (text.startsWith('/addroom ')) {
    const parts = text.substring(9).split('|').map(p => p.trim());
    const room = {
      name: parts[0],
      description: parts[1] || '',
      max_guests: parseInt(parts[2]) || 1
    };
    db.addRoom(room);
    await channel.sendMessage(chatId, `Room "${room.name}" added successfully!`);
    return;
  }

  if (text.startsWith('/unavailable ') || text.startsWith('/available ')) {
    const available = !text.startsWith('/unavailable');
    const parts = text.split(' ');
    const roomName = parts.slice(1).join(' ');
    const rooms = db.getRooms();
    const room = rooms.find(r => r.name.toLowerCase() === roomName.toLowerCase());
    if (room) {
      db.setRoomAvailability(room.id, available);
      await channel.sendMessage(chatId, `Room "${room.name}" marked as ${available ? 'available' : 'unavailable'}.`);
    } else {
      await channel.sendMessage(chatId, `Room not found: ${roomName}`);
    }
    return;
  }

  if (text === 'inquiries' || text === '/inquiries') {
    const inquiries = db.getInquiries();
    const list = inquiries.length === 0 
      ? 'No inquiries yet.' 
      : inquiries.map(i => `${i.guest_name} - ${i.check_in} to ${i.check_out} (${i.status})`).join('\n');
    await channel.sendMessage(chatId, `Inquiries:\n${list}`);
    return;
  }
};

module.exports = {
  processMessage,
  processHostCommand,
  processHostMessage,
  STEPS
};