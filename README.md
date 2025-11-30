# Circleback Demo

Minimal realtime shared action document prototype. Detects action items from meeting utterances and updates live.

## Quick Start

1. Install: `npm install`
2. Start server: `npm run server` (port 3001)
3. Start frontend: `npm run dev` (port 3000)

## Usage

Enter utterances as `Speaker: text`. Actions auto-detect from keywords (send, share, do, handle, assign, update, fix). Owner assignment: respond with "I'll handle that" after an action.

## Stack

Next.js 14, Socket.IO, Express, SQLite (in-memory fallback enabled)

