const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const Database = require('better-sqlite3');

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "http://localhost:3000", methods: ["GET", "POST"] }
});

// In-memory fallback (faster for MVP)
const useDB = false;
let actions = [];
let db = null;

if (useDB) {
  db = new Database(':memory:');
  db.exec(`CREATE TABLE actions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task TEXT,
    owner TEXT,
    details TEXT,
    timestamp INTEGER
  )`);
}

const actionKeywords = ['send', 'share', 'do', 'handle', 'assign', 'update', 'fix'];
let lastUtterance = null;
let pendingOwner = null;

function detectAction(utterance) {
  const lower = utterance.toLowerCase();
  return actionKeywords.some(keyword => lower.includes(keyword));
}

function extractTask(utterance) {
  const match = utterance.match(/(?:send|share|do|handle|assign|update|fix)\s+(.+?)(?:\.|$)/i);
  return match ? match[1].trim() : utterance.substring(0, 50);
}

function findSimilarAction(task) {
  const taskWords = task.toLowerCase().split(/\s+/).filter(w => w.length > 3);
  return actions.findIndex(a => {
    const aWords = a.task.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    return taskWords.some(w => aWords.includes(w));
  });
}

io.on('connection', (socket) => {
  socket.emit('actions', actions);

  socket.on('utterance', (data) => {
    const { speaker, text } = data;
    
    // Check for owner assignment
    if (text.toLowerCase().includes("i'll handle that") || text.toLowerCase().includes("i will handle that")) {
      if (lastUtterance && lastUtterance.actionIdx !== -1) {
        actions[lastUtterance.actionIdx].owner = speaker;
        io.emit('action-update', actions[lastUtterance.actionIdx]);
      }
      pendingOwner = speaker;
      lastUtterance = { speaker, text, actionIdx: -1 };
      io.emit('utterance', { speaker, text });
      return;
    }

    // Detect action
    if (detectAction(text)) {
      const task = extractTask(text);
      const idx = findSimilarAction(task);
      
      if (idx >= 0) {
        // Update existing
        actions[idx].details = text;
        actions[idx].timestamp = Date.now();
        if (pendingOwner) {
          actions[idx].owner = pendingOwner;
          pendingOwner = null;
        }
        io.emit('action-update', actions[idx]);
      } else {
        // New action
        const action = {
          id: actions.length + 1,
          task,
          owner: pendingOwner || null,
          details: text,
          timestamp: Date.now()
        };
        actions.push(action);
        pendingOwner = null;
        io.emit('action-new', action);
      }
      lastUtterance = { speaker, text, actionIdx: idx >= 0 ? idx : actions.length - 1 };
    } else {
      lastUtterance = { speaker, text, actionIdx: -1 };
    }

    io.emit('utterance', { speaker, text });
  });
});

httpServer.listen(3001, () => {
  console.log('Server running on http://localhost:3001');
});

