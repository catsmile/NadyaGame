// Tiny zero-dependency static + WebRTC signaling server for FEZ WORLD online.
// Run: node server.js   (PORT env optional, default 8080)
// Host opens the game, creates a room and shares the ?fez=<room> link.
// Signaling goes through /signal/:room (long polling); gameplay traffic goes
// peer-to-peer over a WebRTC DataChannel.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = parseInt(process.env.PORT || '8080', 10);
const ROOT = __dirname;

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ttf': 'font/ttf',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.txt': 'text/plain; charset=utf-8',
    '.md': 'text/plain; charset=utf-8'
};

// roomId -> { offer, answer, hostWaiter, guestWaiter, updated }
const rooms = new Map();

function getRoom(id) {
    if (!rooms.has(id)) {
        rooms.set(id, { offer: null, answer: null, hostWaiter: null, guestWaiter: null, updated: Date.now() });
    }
    return rooms.get(id);
}

function cleanupRooms() {
    const cutoff = Date.now() - 30 * 60 * 1000;
    for (const [id, room] of rooms.entries()) {
        if (room.updated < cutoff && !room.hostWaiter && !room.guestWaiter) rooms.delete(id);
    }
}
setInterval(cleanupRooms, 60 * 1000).unref();

function sendJson(res, status, obj) {
    const body = JSON.stringify(obj);
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
    });
    res.end(body);
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > 300 * 1024) {
                reject(new Error('body too large'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
    });
}

function waitFor(res, room, key, waiterKey) {
    // Long-poll up to 25 seconds; respond as soon as the value appears.
    const finish = (value) => {
        if (res.writableEnded) return;
        if (room[waiterKey]) room[waiterKey] = null;
        sendJson(res, 200, { sdp: value });
    };
    if (room[key]) {
        sendJson(res, 200, { sdp: room[key] });
        return;
    }
    room[waiterKey] = { res, finish };
    const timer = setTimeout(() => {
        if (room[waiterKey] && room[waiterKey].res === res) room[waiterKey] = null;
        if (!res.writableEnded) {
            res.writeHead(204, { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
            res.end();
        }
    }, 25000);
    res.on('close', () => {
        clearTimeout(timer);
        if (room[waiterKey] && room[waiterKey].res === res) room[waiterKey] = null;
    });
}

async function handleSignal(req, res, roomId) {
    roomId = String(roomId || '').slice(0, 64);
    if (!/^[A-Za-z0-9_-]+$/.test(roomId)) {
        sendJson(res, 400, { error: 'bad room' });
        return;
    }
    const room = getRoom(roomId);
    room.updated = Date.now();

    if (req.method === 'GET') {
        const role = new URL(req.url, 'http://x').searchParams.get('role');
        if (role === 'guest') {
            waitFor(res, room, 'offer', 'guestWaiter');
        } else if (role === 'host') {
            waitFor(res, room, 'answer', 'hostWaiter');
        } else {
            sendJson(res, 400, { error: 'bad role' });
        }
        return;
    }

    if (req.method === 'POST') {
        let data;
        try {
            data = JSON.parse(await readBody(req));
        } catch (e) {
            sendJson(res, 400, { error: 'bad json' });
            return;
        }
        const sdp = data && typeof data.sdp === 'string' ? data.sdp : null;
        if (!sdp) {
            sendJson(res, 400, { error: 'missing sdp' });
            return;
        }
        if (data.role === 'host') {
            room.offer = sdp;
            if (room.guestWaiter) {
                const w = room.guestWaiter;
                room.guestWaiter = null;
                w.finish(sdp);
            }
        } else if (data.role === 'guest') {
            room.answer = sdp;
            if (room.hostWaiter) {
                const w = room.hostWaiter;
                room.hostWaiter = null;
                w.finish(sdp);
            }
        } else {
            sendJson(res, 400, { error: 'bad role' });
            return;
        }
        sendJson(res, 200, { ok: true });
        return;
    }

    sendJson(res, 405, { error: 'method not allowed' });
}

function serveStatic(req, res, pathname) {
    let rel = decodeURIComponent(pathname);
    if (rel === '/' || rel === '') rel = '/index.html';
    const filePath = path.normalize(path.join(ROOT, rel));
    if (!filePath.startsWith(ROOT)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
    }
    fs.stat(filePath, (err, stat) => {
        if (err || !stat.isFile()) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Not found');
            return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
            'Content-Type': MIME[ext] || 'application/octet-stream',
            'Content-Length': stat.size,
            'Cache-Control': 'no-cache'
        });
        if (req.method === 'HEAD') {
            res.end();
            return;
        }
        fs.createReadStream(filePath).pipe(res);
    });
}

const server = http.createServer((req, res) => {
    if (req.method === 'OPTIONS') {
        res.writeHead(204, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
        });
        res.end();
        return;
    }
    const parsed = new URL(req.url, 'http://localhost');
    if (parsed.pathname.startsWith('/signal/')) {
        handleSignal(req, res, parsed.pathname.slice('/signal/'.length));
        return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405);
        res.end('Method not allowed');
        return;
    }
    serveStatic(req, res, parsed.pathname);
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`NadyaGame server: http://localhost:${PORT}/`);
});
