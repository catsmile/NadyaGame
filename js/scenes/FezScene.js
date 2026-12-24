// Hidden "FEZ WORLD" mode: a tiny FEZ-like 2.5D platformer (1P or local 2P co-op).
// A 3D voxel room is rendered with an orthographic camera that can be rotated
// in 90° steps around the vertical axis (Q / E). Collision, collectibles and
// the exit use the 2D projection, so platforms at different depths line up and
// support the player when seen from the right side.
class FezScene extends Phaser.Scene {
    constructor(key) {
        super(key || 'FezScene');
    }

    init(data) {
        this.playerCount = (data && data.playerCount) || 1;
        this.online = (data && data.online) || null;
    }

    create() {
        this.ROOM_X = 12;
        this.ROOM_Y = 11;
        this.ROOM_Z = 12;
        this.TILE = 32;
        this.ROOM_CX = GAME_WIDTH / 2;
        this.ROOM_CY = 360;
        this.U_OFF = 16;
        this.U_SIZE = 48;

        this.PHYS = {
            WIDTH: 0.62,
            HEIGHT: 0.98,
            SPEED: 4.4,
            JUMP: -11.2,
            GRAVITY: 24,
            MAX_FALL: 18,
            CLIMB_SPEED: 3.6
        };
        if (!this.ROOM_COUNT) this.ROOM_COUNT = 6;
        this.RIGHT = [
            [1, 0],    // view 0: U = +x
            [0, -1],   // view 1: U = -z
            [-1, 0],   // view 2: U = -x
            [0, 1]     // view 3: U = +z
        ];
        this.PALETTE = {
            grass: { front: 0x4fd67a, frontAlt: 0x43c56d, side: 0x2e9c5a, sideAlt: 0x278a4e },
            dirt: { front: 0xa9653c, frontAlt: 0x985833, side: 0x7a4527, sideAlt: 0x6d3c21 },
            stone: { front: 0x8f7fe0, frontAlt: 0x8070d0, side: 0x6252b0, sideAlt: 0x5647a0 },
            gold: { front: 0xf2c14e, frontAlt: 0xe3b243, side: 0xb98a2e, sideAlt: 0xa87c28 },
            exit: { front: 0xff6fa0, frontAlt: 0xf25f92, side: 0xc94675, sideAlt: 0xb53c68 }
        };

        this.orientation = 0;
        this.theta = 0;
        this.rotating = false;
        this.transitioning = false;
        this.completed = false;
        this.animTime = 0;
        this.collectedCubes = new Set();

        this.createBackground();
        this.createHud();

        this.worldGraphics = this.add.graphics().setDepth(5);
        this.cubeGraphics = this.add.graphics().setDepth(12);

        // Players
        this.players = [];
        const defs = [{ key: 'nadya', ox: -0.22, oz: -0.22 }];
        if (this.playerCount >= 2) defs.push({ key: 'mark', ox: 0.22, oz: 0.22 });
        defs.forEach((d, i) => {
            const sprite = this.add.sprite(this.ROOM_CX, this.ROOM_CY, d.key + '_0')
                .setScale(2)
                .setOrigin(0.5, 1)
                .setDepth(20 + i);
            this.players.push({
                key: d.key,
                offsetX: d.ox,
                offsetZ: d.oz,
                sprite,
                x: 3, y: 9, z: 10.5,
                vy: 0, onGround: false, faceDir: 1,
                onLadder: false, ladderCooldown: 0
            });
        });
        if (this.playerCount >= 2) {
            this.titleText.setText('FEZ WORLD 2P');
        }

        this.keys = this.input.keyboard.addKeys({
            p1left: Phaser.Input.Keyboard.KeyCodes.A,
            p1right: Phaser.Input.Keyboard.KeyCodes.D,
            p1jump: Phaser.Input.Keyboard.KeyCodes.SPACE,
            p1jump2: Phaser.Input.Keyboard.KeyCodes.W,
            left2: Phaser.Input.Keyboard.KeyCodes.LEFT,
            right2: Phaser.Input.Keyboard.KeyCodes.RIGHT,
            jump3: Phaser.Input.Keyboard.KeyCodes.UP,
            jump4: Phaser.Input.Keyboard.KeyCodes.NUMPAD_ZERO,
            enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
            rotL: Phaser.Input.Keyboard.KeyCodes.Q,
            rotL2: Phaser.Input.Keyboard.KeyCodes.Z,
            rotR: Phaser.Input.Keyboard.KeyCodes.E,
            rotR2: Phaser.Input.Keyboard.KeyCodes.C,
            p1down: Phaser.Input.Keyboard.KeyCodes.S,
            down2: Phaser.Input.Keyboard.KeyCodes.DOWN,
            esc: Phaser.Input.Keyboard.KeyCodes.ESC
        });

        this.input.on('pointerdown', () => {
            if (this.completed) this.scene.start('MenuScene');
        });

        // Layout-independent rotation keys (physical key codes): Q/Z/[ or E/C/].
        this.input.keyboard.on('keydown', (ev) => {
            if (!ev || ev.repeat) return;
            const code = ev.code;
            if (code === 'KeyQ' || code === 'KeyZ' || code === 'BracketLeft' || code === 'Comma') {
                this.requestRotation(-1);
            } else if (code === 'KeyE' || code === 'KeyC' || code === 'BracketRight' || code === 'Period') {
                this.requestRotation(1);
            }
        });

        // Clickable on-screen rotate buttons (mouse + touch fallback).
        const btnStyle = {
            fontSize: '9px', fontFamily: FONT, padding: FONT_PAD,
            color: '#fcfcfc', backgroundColor: '#1a2a55'
        };
        this.rotBtnL = this.add.text(24, GAME_HEIGHT - 44, '< ROTATE [Q]', btnStyle)
            .setDepth(110)
            .setInteractive({ useHandCursor: true });
        this.rotBtnL.on('pointerdown', () => this.requestRotation(-1));
        this.rotBtnR = this.add.text(GAME_WIDTH - 24, GAME_HEIGHT - 44, '[E] ROTATE >', btnStyle)
            .setOrigin(1, 0).setDepth(110)
            .setInteractive({ useHandCursor: true });
        this.rotBtnR.on('pointerdown', () => this.requestRotation(1));

        TouchControls.releaseAll();
        if (TouchControls.isTouchDevice()) document.body.classList.add('touch-game');
        this.events.once('shutdown', () => {
            TouchControls.releaseAll();
            document.body.classList.remove('touch-game');
            if (this.rtc && this.rtc.pc) {
                try { this.rtc.pc.close(); } catch (e) { /* ignore */ }
                this.rtc = null;
            }
        });

        this.roomIndex = 0;
        this.loadRoom(0);
        if (this.online) this.setupOnline();
    }

    // --- Online co-op (WebRTC DataChannel + tiny /signal long-poll server) --
    // Host creates a room, shares the ?fez=<room> link, and runs the simulation.
    // Guest opens the link: SDP is exchanged via /signal/<room>, gameplay
    // inputs/snapshots flow directly peer-to-peer over WebRTC.
    setupOnline() {
        this.net = {
            role: this.online.role,
            room: this.online.hostId || null,
            conn: null,
            connected: false,
            link: '',
            accum: 0,
            guestInput: { left: false, right: false, up: false, down: false, jumpQueued: false, rotQueued: 0 },
            lastLeft: false,
            lastRight: false,
            lastUp: false,
            lastDown: false,
            cubesKey: ''
        };
        this.guestState = null;
        this.rtc = { pc: null, dc: null, iceConfig: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] } };
        this.createNetOverlay();

        if (typeof RTCPeerConnection === 'undefined') {
            this.showNetOverlay('ONLINE UNAVAILABLE', 'WEBRTC IS NOT SUPPORTED BY THIS BROWSER');
            return;
        }
        if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
            this.showNetOverlay('ONLINE NEEDS SERVER', 'RUN "node server.js" AND OPEN http://localhost:8080/');
            return;
        }

        if (this.net.role === 'host') this.startHostOnline();
        else this.startGuestOnline(this.online.hostId);
    }

    signalUrl(room) {
        return window.location.origin + '/signal/' + encodeURIComponent(room);
    }

    waitIceGathering(pc, timeout = 2000) {
        if (pc.iceGatheringState === 'complete') return Promise.resolve();
        return new Promise(resolve => {
            let done = false;
            const finish = () => {
                if (done) return;
                done = true;
                clearTimeout(timer);
                pc.removeEventListener('icegatheringstatechange', onChange);
                resolve();
            };
            const onChange = () => {
                if (pc.iceGatheringState === 'complete') finish();
            };
            const timer = setTimeout(finish, timeout);
            pc.addEventListener('icegatheringstatechange', onChange);
        });
    }

    async signalPost(room, role, sdp) {
        const res = await fetch(this.signalUrl(room), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role, sdp })
        });
        if (!res.ok) throw new Error('SIGNAL HTTP ' + res.status);
    }

    async signalGetSdp(room, role) {
        for (;;) {
            const res = await fetch(this.signalUrl(room) + '?role=' + role);
            if (res.status === 204) continue;
            if (!res.ok) throw new Error('SIGNAL HTTP ' + res.status);
            const data = await res.json();
            if (data && data.sdp) return data.sdp;
        }
    }

    async startHostOnline() {
        const room = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
        this.net.room = room;
        this.showNetOverlay('FEZ WORLD ONLINE', 'CREATING ROOM...');
        try {
            const pc = new RTCPeerConnection(this.rtc.iceConfig);
            this.rtc.pc = pc;
            const dc = pc.createDataChannel('fez', { ordered: true });
            this.rtc.dc = dc;
            this.bindDataChannel(dc, 'host');
            pc.onconnectionstatechange = () => {
                if (!this.net.connected && (pc.connectionState === 'failed' || pc.connectionState === 'disconnected')) {
                    this.showNetOverlay('CONNECTION ERROR', 'PEER CONNECTION ' + pc.connectionState.toUpperCase());
                }
            };

            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            await this.waitIceGathering(pc, 2000);
            await this.signalPost(room, 'host', pc.localDescription.sdp);

            let url;
            try {
                url = new URL(window.location.href);
                url.searchParams.set('fez', room);
                url.hash = '';
                this.net.link = url.toString();
            } catch (e) {
                this.net.link = window.location.href.split('?')[0] + '?fez=' + room;
            }
            this.showNetOverlay(
                'FEZ WORLD ONLINE',
                'LINK FOR PLAYER 2:\n' + this.net.link + '\n\nCLICK TO COPY LINK\nWAITING FOR FRIEND...'
            );

            const answerSdp = await this.signalGetSdp(room, 'host');
            if (pc.signalingState === 'have-local-offer') {
                await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
            }
        } catch (err) {
            this.showNetOverlay('CONNECTION ERROR', String(err && err.message || err));
        }
    }

    async startGuestOnline(room) {
        this.net.room = room;
        this.roomLock = 999;
        this.showNetOverlay('FEZ WORLD ONLINE', 'CONNECTING TO HOST...');
        try {
            const pc = new RTCPeerConnection(this.rtc.iceConfig);
            this.rtc.pc = pc;
            pc.ondatachannel = (ev) => {
                this.rtc.dc = ev.channel;
                this.bindDataChannel(ev.channel, 'guest');
            };
            pc.onconnectionstatechange = () => {
                if (!this.net.connected && (pc.connectionState === 'failed' || pc.connectionState === 'disconnected')) {
                    this.showNetOverlay('CONNECTION ERROR', 'PEER CONNECTION ' + pc.connectionState.toUpperCase());
                }
            };

            const offerSdp = await this.signalGetSdp(room, 'guest');
            await pc.setRemoteDescription({ type: 'offer', sdp: offerSdp });
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await this.waitIceGathering(pc, 2000);
            await this.signalPost(room, 'guest', pc.localDescription.sdp);
        } catch (err) {
            this.showNetOverlay('CONNECTION ERROR', String(err && err.message || err));
        }
    }

    createNetOverlay() {
        const cx = GAME_WIDTH / 2;
        const cy = GAME_HEIGHT / 2;
        const container = this.add.container(cx, cy).setDepth(300);
        const bg = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x08101c, 0.9).setInteractive();
        const title = this.add.text(0, -120, '', {
            fontSize: '18px', fontFamily: FONT, padding: FONT_PAD, color: '#f8b800', align: 'center'
        }).setOrigin(0.5);
        const body = this.add.text(0, 20, '', {
            fontSize: '9px', fontFamily: FONT, padding: FONT_PAD, color: '#fcfcfc',
            align: 'center', lineSpacing: 8, wordWrap: { width: 700 }
        }).setOrigin(0.5);
        const hint = this.add.text(0, 260, 'ESC: MENU', {
            fontSize: '8px', fontFamily: FONT, padding: FONT_PAD, color: '#acecfc'
        }).setOrigin(0.5);
        container.add([bg, title, body, hint]);
        this.netOverlay = container;
        this.netOverlayTitle = title;
        this.netOverlayBody = body;

        bg.on('pointerdown', () => {
            if (this.completed) {
                this.scene.start('MenuScene');
                return;
            }
            if (this.net && this.net.role === 'host' && this.net.link && !this.net.connected) {
                try {
                    navigator.clipboard.writeText(this.net.link);
                    this.showNetOverlay(
                        'LINK COPIED!',
                        this.net.link + '\n\nWAITING FOR FRIEND...',
                        'lobby'
                    );
                } catch (e) {
                    this.showNetOverlay(
                        'COPY THIS LINK',
                        this.net.link + '\n\nWAITING FOR FRIEND...',
                        'lobby'
                    );
                }
            }
        });
    }

    showNetOverlay(title, body) {
        if (!this.netOverlay) return;
        this.netOverlay.setVisible(true);
        this.netOverlayTitle.setText(title);
        this.netOverlayBody.setText(body);
    }

    hideNetOverlay() {
        if (this.netOverlay) this.netOverlay.setVisible(false);
    }

    bindDataChannel(dc, role) {
        this.net.conn = {
            send: (obj) => {
                if (dc.readyState === 'open') dc.send(JSON.stringify(obj));
            }
        };
        dc.onopen = () => {
            this.net.connected = true;
            this.hideNetOverlay();
            this.roomLock = 0.4;
            if (role === 'host') this.net.accum = 999;
        };
        dc.onmessage = (ev) => {
            try { this.handleNetData(JSON.parse(ev.data)); } catch (e) { /* ignore malformed */ }
        };
        dc.onclose = () => {
            this.net.connected = false;
            this.showNetOverlay('DISCONNECTED', 'PRESS ESC FOR MENU');
        };
        dc.onerror = (err) => {
            this.showNetOverlay('CONNECTION ERROR', String(err && err.message || 'DATACHANNEL ERROR'));
        };
    }

    handleNetData(data) {
        if (!data || !this.net) return;
        if (this.net.role === 'host') {
            if (data.t === 'i') {
                this.net.guestInput.left = !!data.l;
                this.net.guestInput.right = !!data.r;
                this.net.guestInput.up = !!data.u;
                this.net.guestInput.down = !!data.d;
            } else if (data.t === 'j') {
                this.net.guestInput.jumpQueued = true;
            } else if (data.t === 'rot') {
                this.net.guestInput.rotQueued = data.d === 1 ? 1 : -1;
            }
        } else if (this.net.role === 'guest') {
            if (data.t === 's') this.guestState = data;
        }
    }

    sendHostSnapshot() {
        if (!this.net || this.net.role !== 'host' || !this.net.connected || !this.net.conn) return;
        const snap = {
            t: 's',
            r: this.roomIndex,
            o: this.orientation,
            th: +this.theta.toFixed(4),
            rot: this.rotating ? 1 : 0,
            tr: this.transitioning ? 1 : 0,
            comp: this.completed ? 1 : 0,
            lk: +this.roomLock.toFixed(2),
            c: Array.from(this.collectedCubes),
            p: this.players.map(p => [
                +p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3),
                +p.vy.toFixed(2), p.onGround ? 1 : 0, p.faceDir, p.moving ? 1 : 0,
                p.onLadder ? 1 : 0
            ])
        };
        try {
            this.net.conn.send(snap);
        } catch (e) {
            // ignore transient send errors
        }
    }

    applyGuestState(s) {
        if (s.r !== this.roomIndex) {
            this.loadRoom(s.r);
        }
        this.orientation = s.o;
        if (Math.abs(this.theta - s.th) > 0.0001) {
            this.theta = s.th;
            this.redrawWorld();
        }
        this.rotating = !!s.rot;
        this.transitioning = !!s.tr;
        this.roomLock = s.lk;

        const cKey = s.c.join(',');
        if (cKey !== this.net.cubesKey) {
            this.net.cubesKey = cKey;
            this.collectedCubes = new Set(s.c);
            this.updateHud();
        }

        s.p.forEach((a, i) => {
            const p = this.players[i];
            if (!p) return;
            p.x = a[0]; p.y = a[1]; p.z = a[2]; p.vy = a[3];
            p.onGround = !!a[4];
            p.faceDir = a[5];
            p.moving = !!a[6];
            p.onLadder = !!a[7];
        });

        if (s.comp && !this.completed) {
            this.showComplete();
            return;
        }
        if (this.completed) return;
        this.drawCubes();
        this.players.forEach(p => this.drawPlayer(p));
    }

    updateGuestOnline(delta) {
        const k = this.keys;
        if (this.completed) {
            if (Phaser.Input.Keyboard.JustDown(k.enter) || Phaser.Input.Keyboard.JustDown(k.esc)) {
                this.scene.start('MenuScene');
            }
            return;
        }
        if (Phaser.Input.Keyboard.JustDown(k.esc)) {
            this.scene.start('MenuScene');
            return;
        }
        if (!this.net.connected) {
            this.drawCubes();
            this.players.forEach(p => this.drawPlayer(p));
            return;
        }

        // Send local movement / climb / jump / rotate inputs to the host.
        const left = k.p1left.isDown || k.left2.isDown || TouchControls.isDown('left');
        const right = k.p1right.isDown || k.right2.isDown || TouchControls.isDown('right');
        const up = k.p1jump2.isDown || k.jump3.isDown;
        const down = k.p1down.isDown || k.down2.isDown;
        if (left !== this.net.lastLeft || right !== this.net.lastRight ||
            up !== this.net.lastUp || down !== this.net.lastDown) {
            this.net.lastLeft = left;
            this.net.lastRight = right;
            this.net.lastUp = up;
            this.net.lastDown = down;
            try { this.net.conn.send({ t: 'i', l: left, r: right, u: up, d: down }); } catch (e) { /* ignore */ }
        }
        const jumpPressed = Phaser.Input.Keyboard.JustDown(k.p1jump) ||
            Phaser.Input.Keyboard.JustDown(k.jump4) ||
            Phaser.Input.Keyboard.JustDown(k.enter) ||
            TouchControls.consumePress('jump');
        if (jumpPressed) {
            try { this.net.conn.send({ t: 'j' }); } catch (e) { /* ignore */ }
        }
        if (TouchControls.consumePress('place')) {
            try { this.net.conn.send({ t: 'rot', d: -1 }); } catch (e) { /* ignore */ }
        }
        if (TouchControls.consumePress('remove')) {
            try { this.net.conn.send({ t: 'rot', d: 1 }); } catch (e) { /* ignore */ }
        }

        if (this.guestState) {
            const s = this.guestState;
            this.guestState = null;
            this.applyGuestState(s);
        }
    }

    createBackground() {
        const g = this.add.graphics().setDepth(-10);
        const bands = [0x0b1530, 0x0e1b3a, 0x112246, 0x142a52, 0x18325f, 0x1c3b6d];
        const bandH = GAME_HEIGHT / bands.length;
        bands.forEach((color, i) => {
            g.fillStyle(color, 1);
            g.fillRect(0, Math.floor(i * bandH), GAME_WIDTH, Math.ceil(bandH) + 1);
        });

        let seed = 1337;
        const rnd = () => {
            seed = (seed * 1103515245 + 12345) & 0x7fffffff;
            return seed / 0x7fffffff;
        };
        for (let i = 0; i < 90; i++) {
            const x = Math.floor(rnd() * GAME_WIDTH);
            const y = Math.floor(rnd() * (GAME_HEIGHT * 0.7));
            const s = rnd() > 0.8 ? 3 : 2;
            g.fillStyle(0xfcfcfc, 0.25 + rnd() * 0.55);
            g.fillRect(x, y, s, s);
        }

        g.fillStyle(0xf8e8a8, 0.9);
        g.fillCircle(650, 130, 40);
        g.fillStyle(0x112246, 1);
        g.fillCircle(666, 118, 34);

        g.fillStyle(0x0a1330, 0.8);
        g.fillEllipse(140, 610, 220, 48);
        g.fillEllipse(620, 630, 260, 52);
    }

    createHud() {
        const style = { fontSize: '10px', fontFamily: FONT, padding: FONT_PAD, color: '#fcfcfc' };
        const small = { fontSize: '8px', fontFamily: FONT, padding: FONT_PAD, color: '#acecfc' };

        this.titleText = this.add.text(GAME_WIDTH / 2, 20, 'FEZ WORLD', {
            fontSize: '12px', fontFamily: FONT, padding: FONT_PAD, color: '#f8b800'
        }).setOrigin(0.5, 0).setDepth(100);
        this.roomText = this.add.text(24, 22, 'ROOM 1/6', style).setDepth(100);
        this.cubeText = this.add.text(GAME_WIDTH - 24, 22, 'CUBES 0/14', style).setOrigin(1, 0).setDepth(100);
        this.zoneText = this.add.text(GAME_WIDTH / 2, 44, '', {
            fontSize: '8px', fontFamily: FONT, padding: FONT_PAD, color: '#acecfc'
        }).setOrigin(0.5, 0).setDepth(100);
        this.hintText = this.add.text(
            GAME_WIDTH / 2,
            GAME_HEIGHT - 18,
            'A/D MOVE  SPACE JUMP  W/S CLIMB  Q/E ROTATE WORLD  ESC MENU',
            small
        ).setOrigin(0.5, 1).setDepth(100);
    }

    // --- Rooms -------------------------------------------------------------
    buildRoom(index) {
        const X = this.ROOM_X, Y = this.ROOM_Y, Z = this.ROOM_Z;
        const blocks = new Map();
        const ladders = [];
        const add = (x, y, z, type, collide = true) => {
            if (x < 0 || x >= X || y < 0 || y >= Y || z < 0 || z >= Z) return;
            blocks.set(`${x},${y},${z}`, { x, y, z, type, collide });
        };
        const floor = (x0, x1, z0, z1, yTop, thick = 2) => {
            for (let x = x0; x <= x1; x++) {
                for (let z = z0; z <= z1; z++) {
                    add(x, yTop, z, 'grass');
                    for (let dy = 1; dy < thick; dy++) add(x, yTop + dy, z, 'dirt');
                }
            }
        };
        const door = (x, z, yBase) => {
            add(x, yBase - 1, z, 'exit', false);
            add(x, yBase - 2, z, 'exit', false);
        };
        const ladder = (x, z, y0, y1) => {
            for (let y = y0; y <= y1; y++) ladders.push({ x, y, z });
        };

        if (index === 0) {
            floor(2, 3, 2, 11, 9, 2);
            door(2, 2, 9);
            return {
                name: 'DEPTH HALL', blocks, ladders,
                start: { x: 3.0, y: 9, z: 10.5 },
                exit: { x: 2.5, z: 2.5, y: 9, axis: 'z' },
                cubes: [
                    { x: 0.5, y: 7.2, z: 6.0 },
                    { x: 3.0, y: 6.7, z: 8.7 }
                ]
            };
        }

        if (index === 1) {
            floor(2, 3, 9, 11, 8, 3);
            floor(2, 3, 5, 8, 9, 2);
            floor(1, 4, 0, 4, 10, 1);
            door(2, 0, 10);
            return {
                name: 'STAIRWELL', blocks, ladders,
                start: { x: 3.0, y: 8, z: 10.5 },
                exit: { x: 2.5, z: 0.5, y: 10, axis: 'z' },
                cubes: [
                    { x: 0.5, y: 7.2, z: 6.5 },
                    { x: 1.2, y: 8.2, z: 2.5 }
                ]
            };
        }

        if (index === 2) {
            floor(8, 9, 7, 11, 8, 1);
            floor(2, 10, 3, 6, 10, 1);
            door(2, 5, 10);
            return {
                name: 'CORNER TOWER', blocks, ladders,
                start: { x: 9.0, y: 8, z: 10.5 },
                exit: { x: 2.5, z: 5.5, y: 10, axis: 'x' },
                cubes: [
                    { x: 9.0, y: 6.4, z: 9.5 },
                    { x: -0.5, y: 8.4, z: 4.5 },
                    { x: 4.5, y: 8.4, z: 3.7 }
                ]
            };
        }

        if (index === 3) {
            // Ladder Shaft: climb up, then step across to the high door.
            floor(2, 9, 8, 10, 10, 1);
            floor(4, 8, 8, 10, 3, 1);
            ladder(3, 9, 2, 9);
            door(7, 8, 3);
            return {
                name: 'LADDER SHAFT', blocks, ladders,
                start: { x: 3.0, y: 10, z: 9.5 },
                exit: { x: 7.5, z: 8.5, y: 3, axis: 'x' },
                cubes: [
                    { x: 1.0, y: 8.0, z: 9.0 },
                    { x: 6.0, y: 1.8, z: 8.7 }
                ]
            };
        }

        if (index === 4) {
            // Twin Bridges: rotate to drop in depth, rotate back, climb, cross.
            floor(2, 3, 8, 10, 9, 2);
            floor(2, 3, 2, 7, 10, 1);
            floor(4, 7, 2, 5, 3, 1);
            ladder(3, 4, 2, 9);
            door(6, 3, 3);
            return {
                name: 'TWIN BRIDGES', blocks, ladders,
                start: { x: 3.0, y: 9, z: 9.5 },
                exit: { x: 6.5, z: 3.5, y: 3, axis: 'x' },
                cubes: [
                    { x: 0.0, y: 7.4, z: 8.8 },
                    { x: 6.0, y: 8.3, z: 4.5 },
                    { x: 7.0, y: 1.6, z: 3.2 }
                ]
            };
        }

        // index 5 — Vault Tower: final door needs enough cubes.
        floor(1, 10, 8, 10, 10, 1);
        floor(8, 10, 8, 10, 3, 1);
        ladder(7, 9, 2, 9);
        door(9, 9, 3);
        return {
            name: 'VAULT TOWER', blocks, ladders,
            start: { x: 5.0, y: 10, z: 9.5 },
            exit: { x: 9.5, z: 9.5, y: 3, axis: 'x', needCubes: 8 },
            cubes: [
                { x: 0.0, y: 8.4, z: 9.0 },
                { x: 9.0, y: 1.6, z: 9.0 }
            ]
        };
    }

    loadRoom(index) {
        this.roomIndex = index;
        this.room = this.buildRoom(index);
        this.blocks = this.room.blocks;
        this.ladders = this.room.ladders || [];
        this.room.cubes.forEach((c, i) => { c.id = `${index}-${i}`; });

        this.proj = [];
        this.ladderProj = [];
        for (let o = 0; o < 4; o++) {
            const mask = [];
            const lmask = [];
            for (let u = 0; u < this.U_SIZE; u++) {
                mask.push(new Array(this.ROOM_Y).fill(false));
                lmask.push(new Array(this.ROOM_Y).fill(false));
            }
            this.proj.push(mask);
            this.ladderProj.push(lmask);
        }
        for (const b of this.blocks.values()) {
            if (!b.collide) continue;
            const uByO = [b.x, -b.z - 1, -b.x - 1, b.z];
            for (let o = 0; o < 4; o++) {
                const idx = uByO[o] + this.U_OFF;
                if (idx >= 0 && idx < this.U_SIZE) this.proj[o][idx][b.y] = true;
            }
        }
        for (const l of this.ladders) {
            const uByO = [l.x, -l.z - 1, -l.x - 1, l.z];
            for (let o = 0; o < 4; o++) {
                const idx = uByO[o] + this.U_OFF;
                if (idx >= 0 && idx < this.U_SIZE) this.ladderProj[o][idx][l.y] = true;
            }
        }

        this.orientation = 0;
        this.theta = 0;
        this.rotating = false;
        this.transitioning = false;
        this.roomLock = 0.3;

        const s = this.room.start;
        this.players.forEach(p => {
            p.x = s.x + p.offsetX;
            p.y = s.y;
            p.z = s.z + p.offsetZ;
            p.vy = 0;
            p.onGround = false;
            p.faceDir = 1;
            p.onLadder = false;
            p.ladderCooldown = 0;
        });

        this.redrawWorld();
        this.updateHud();
    }

    // --- Projection helpers ------------------------------------------------
    projectU(o, x, z) {
        if (o === 0) return x;
        if (o === 1) return -z;
        if (o === 2) return -x;
        return z;
    }

    hasBlock(x, y, z) {
        return this.blocks.has(`${x},${y},${z}`);
    }

    solidAt(o, uCell, row) {
        const idx = uCell + this.U_OFF;
        if (idx < 0 || idx >= this.U_SIZE || row < 0 || row >= this.ROOM_Y) return false;
        return this.proj[o][idx][row];
    }

    ladderAt(o, U, feetY) {
        const p = this.PHYS;
        const left = U - p.WIDTH / 2;
        const right = U + p.WIDTH / 2;
        const top = feetY - p.HEIGHT;
        const c0 = Math.floor(left + 0.001);
        const c1 = Math.floor(right - 0.001);
        const r0 = Math.floor(top + 0.001);
        const r1 = Math.floor(feetY - 0.001);
        for (let c = c0; c <= c1; c++) {
            const idx = c + this.U_OFF;
            if (idx < 0 || idx >= this.U_SIZE) continue;
            for (let r = r0; r <= r1; r++) {
                if (r >= 0 && r < this.ROOM_Y && this.ladderProj[o][idx][r]) return true;
            }
        }
        return false;
    }

    collidingCells(o, U, feetY) {
        const p = this.PHYS;
        const left = U - p.WIDTH / 2;
        const right = U + p.WIDTH / 2;
        const top = feetY - p.HEIGHT;
        const c0 = Math.floor(left + 0.001);
        const c1 = Math.floor(right - 0.001);
        const r0 = Math.floor(top + 0.001);
        const r1 = Math.floor(feetY - 0.001);
        const hits = [];
        for (let c = c0; c <= c1; c++) {
            for (let r = r0; r <= r1; r++) {
                if (this.solidAt(o, c, r)) hits.push({ c, r });
            }
        }
        return hits;
    }

    collides(o, U, feetY) {
        return this.collidingCells(o, U, feetY).length > 0;
    }

    // --- Physics -----------------------------------------------------------
    respawnPlayer(player) {
        const s = this.room.start;
        player.x = s.x + player.offsetX;
        player.y = s.y;
        player.z = s.z + player.offsetZ;
        player.vy = 0;
        player.onGround = false;
        player.onLadder = false;
        player.ladderCooldown = 0;
        this.cameras.main.flash(140, 60, 90, 200);
    }

    updatePhysics(player, dt, left, right, jumpPressed, climbUp, climbDown) {
        const p = player;
        const o = this.orientation;
        const dir = (right ? 1 : 0) - (left ? 1 : 0);

        if (dir !== 0) {
            const totalU = dir * this.PHYS.SPEED * dt;
            if (totalU !== 0) {
                const steps = Math.max(1, Math.ceil(Math.abs(totalU) / 0.1));
                const stepU = totalU / steps;
                for (let i = 0; i < steps; i++) {
                    const curU = this.projectU(o, p.x, p.z);
                    if (this.collides(o, curU + stepU, p.y)) break;
                    const rv = this.RIGHT[o];
                    p.x += stepU * rv[0];
                    p.z += stepU * rv[1];
                }
            }
            p.faceDir = dir;
        }

        const curU = this.projectU(o, p.x, p.z);
        const ladderHere = p.ladderCooldown <= 0 && this.ladderAt(o, curU, p.y);

        if (jumpPressed && (p.onGround || p.onLadder || ladderHere)) {
            p.vy = this.PHYS.JUMP;
            p.onGround = false;
            p.onLadder = false;
            if (ladderHere) p.ladderCooldown = 0.25;
        } else if (ladderHere && (climbUp || climbDown || (p.onLadder && !p.onGround))) {
            p.onLadder = true;
            p.onGround = false;
            p.vy = climbUp ? -this.PHYS.CLIMB_SPEED : (climbDown ? this.PHYS.CLIMB_SPEED : 0);
        } else {
            p.onLadder = false;
        }

        if (p.ladderCooldown > 0) p.ladderCooldown = Math.max(0, p.ladderCooldown - dt);

        if (!p.onLadder) {
            p.vy = Math.min(p.vy + this.PHYS.GRAVITY * dt, this.PHYS.MAX_FALL);
        }
        const newY = p.y + p.vy * dt;

        if (this.collides(o, curU, newY)) {
            if (p.vy > 0) {
                const hits = this.collidingCells(o, curU, newY);
                let minRow = Infinity;
                for (const h of hits) if (h.r < minRow) minRow = h.r;
                p.y = minRow;
                p.vy = 0;
                p.onGround = true;
            } else {
                const hits = this.collidingCells(o, curU, newY);
                let maxRow = -Infinity;
                for (const h of hits) if (h.r > maxRow) maxRow = h.r;
                const snapped = maxRow + 1 + this.PHYS.HEIGHT;
                p.y = this.collides(o, curU, snapped) ? p.y : snapped;
                p.vy = 0;
            }
        } else {
            p.y = newY;
            p.onGround = false;
        }

        if (!p.onGround && p.vy >= 0 && this.collides(o, curU, p.y + 0.06)) {
            if (p.vy === 0) p.onGround = true;
        }

        if (p.y > this.ROOM_Y + 2.5) this.respawnPlayer(p);
    }

    // --- World rotation ----------------------------------------------------
    requestRotation(dir) {
        if (this.completed || this.transitioning || this.rotating) return;
        if (this.roomLock > 0) return;
        if (this.online && this.net) {
            if (!this.net.connected) return;
            if (this.net.role === 'guest') {
                try { this.net.conn.send({ t: 'rot', d: dir === 1 ? 1 : -1 }); } catch (e) { /* ignore */ }
                return;
            }
        }
        this.startRotation(dir);
    }

    startRotation(dir) {
        if (this.rotating || this.transitioning) return;
        this.rotating = true;
        this.rotFrom = this.theta;
        this.rotTargetTheta = this.theta + dir * Math.PI / 2;
        this.rotToO = (this.orientation + dir + 4) % 4;
        this.rotElapsed = 0;
        this.rotDuration = 420;
        this.players.forEach(p => { p.vy = 0; });
    }

    finishRotation() {
        const prevO = this.orientation;
        this.orientation = this.rotToO;
        this.theta = this.rotTargetTheta;
        if (Math.abs(this.theta) > Math.PI * 4) this.theta %= Math.PI * 2;
        this.rotating = false;

        let blocked = false;
        for (const p of this.players) {
            const U = this.projectU(this.orientation, p.x, p.z);
            if (this.collides(this.orientation, U, p.y)) {
                let fixed = false;
                for (let lift = 0.1; lift <= 3.0; lift += 0.1) {
                    if (!this.collides(this.orientation, U, p.y - lift)) {
                        p.y -= lift;
                        p.vy = 0;
                        fixed = true;
                        break;
                    }
                }
                if (!fixed) { blocked = true; break; }
            }
        }
        if (blocked) {
            this.orientation = prevO;
            this.theta = this.rotFrom;
        }
        this.redrawWorld();
        this.checkExit();
    }

    updateRotation(delta) {
        this.rotElapsed += delta;
        const t = Math.min(this.rotElapsed / this.rotDuration, 1);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        this.theta = this.rotFrom + (this.rotTargetTheta - this.rotFrom) * ease;
        this.redrawWorld();
        if (t >= 1) this.finishRotation();
    }

    // --- Game flow ---------------------------------------------------------
    playerAtExit(p) {
        const ex = this.room.exit;
        const nearY = Math.abs(p.y - ex.y) < 0.75;
        const nearX = Math.abs(p.x - ex.x) < 0.9;
        const nearZ = Math.abs(p.z - ex.z) < 0.9;
        const axis = ex.axis || 'z';
        return nearY && nearX && (axis === 'x' ? true : nearZ);
    }

    checkExit() {
        if (this.transitioning || this.completed) return;
        if (!this.players.every(p => this.playerAtExit(p))) return;

        const ex = this.room.exit;
        if (ex.needCubes && this.collectedCubes.size < ex.needCubes) {
            if (!this._needCubeMsgAt || this.time.now - this._needCubeMsgAt > 1500) {
                this._needCubeMsgAt = this.time.now;
                const need = ex.needCubes - this.collectedCubes.size;
                const popup = this.add.text(GAME_WIDTH / 2, 120, 'NEED ' + need + ' MORE CUBES!', {
                    fontSize: '10px', fontFamily: FONT, padding: FONT_PAD, color: '#ff6fa0',
                    stroke: '#000000', strokeThickness: 2
                }).setOrigin(0.5).setDepth(120);
                this.tweens.add({
                    targets: popup, y: popup.y - 20, alpha: 0, duration: 1200,
                    onComplete: () => popup.destroy()
                });
            }
            return;
        }

        this.transitioning = true;
        this.cameras.main.flash(240, 255, 220, 120);
        this.time.delayedCall(360, () => {
            if (this.roomIndex + 1 < this.ROOM_COUNT) {
                this.loadRoom(this.roomIndex + 1);
            } else {
                this.showComplete();
            }
        });
    }

    totalCubes() {
        let n = 0;
        for (let i = 0; i < this.ROOM_COUNT; i++) n += this.buildRoom(i).cubes.length;
        return n;
    }

    showComplete() {
        this.completed = true;
        this.transitioning = false;
        this.worldGraphics.clear();
        this.cubeGraphics.clear();
        this.players.forEach(p => p.sprite.setVisible(false));
        const total = this.totalCubes();
        this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x08101c, 0.88).setDepth(200);
        this.add.text(GAME_WIDTH / 2, 210, 'FEZ WORLD\nCOMPLETE!', {
            fontSize: '30px', fontFamily: FONT, padding: FONT_PAD, color: '#50d848',
            align: 'center', lineSpacing: 8, stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(201);
        this.add.text(GAME_WIDTH / 2, 370, 'CUBES ' + this.collectedCubes.size + ' / ' + total, {
            fontSize: '16px', fontFamily: FONT, padding: FONT_PAD, color: '#f8b800'
        }).setOrigin(0.5).setDepth(201);
        this.add.text(GAME_WIDTH / 2, 470, 'PRESS ENTER OR TAP FOR MENU', {
            fontSize: '10px', fontFamily: FONT, padding: FONT_PAD, color: '#fcfcfc'
        }).setOrigin(0.5).setDepth(201);
    }

    updateHud() {
        this.roomText.setText('ROOM ' + (this.roomIndex + 1) + '/' + this.ROOM_COUNT);
        this.cubeText.setText('CUBES ' + this.collectedCubes.size + '/' + this.totalCubes());
        if (this.zoneText) {
            let label = this.room.name || '';
            if (this.room.exit && this.room.exit.needCubes) {
                label += '  -  DOOR NEEDS ' + this.room.exit.needCubes + ' CUBES';
            }
            this.zoneText.setText(label);
        }
    }

    // --- Rendering ---------------------------------------------------------
    projectPoint(x, y, z, theta = this.theta) {
        const cos = Math.cos(theta);
        const sin = Math.sin(theta);
        const rx = x - this.ROOM_X / 2;
        const rz = z - this.ROOM_Z / 2;
        return {
            x: this.ROOM_CX + (rx * cos - rz * sin) * this.TILE,
            y: this.ROOM_CY + (y - this.ROOM_Y / 2) * this.TILE
        };
    }

    redrawWorld() {
        const g = this.worldGraphics;
        g.clear();
        const theta = this.theta;
        const cos = Math.cos(theta);
        const sin = Math.sin(theta);
        const cx = this.ROOM_X / 2;
        const cz = this.ROOM_Z / 2;
        const camDirX = sin;
        const camDirZ = cos;

        const dirs = [
            { dx: 0, dz: 1, nx: 0, nz: 1, side: false },
            { dx: 0, dz: -1, nx: 0, nz: -1, side: false },
            { dx: 1, dz: 0, nx: 1, nz: 0, side: true },
            { dx: -1, dz: 0, nx: -1, nz: 0, side: true }
        ];
        const faces = [];

        for (const b of this.blocks.values()) {
            const pal = this.PALETTE[b.type] || this.PALETTE.stone;
            const alt = ((b.x + b.y + b.z) & 1) === 1;
            for (const d of dirs) {
                if (d.nx * camDirX + d.nz * camDirZ <= 0.001) continue;
                if (this.hasBlock(b.x + d.dx, b.y, b.z + d.dz)) continue;

                let corners;
                if (d.dz === 1) {
                    const z = b.z + 1;
                    corners = [[b.x, b.y, z], [b.x + 1, b.y, z], [b.x + 1, b.y + 1, z], [b.x, b.y + 1, z]];
                } else if (d.dz === -1) {
                    const z = b.z;
                    corners = [[b.x, b.y, z], [b.x, b.y + 1, z], [b.x + 1, b.y + 1, z], [b.x + 1, b.y, z]];
                } else if (d.dx === 1) {
                    const x = b.x + 1;
                    corners = [[x, b.y, b.z], [x, b.y + 1, b.z], [x, b.y + 1, b.z + 1], [x, b.y, b.z + 1]];
                } else {
                    const x = b.x;
                    corners = [[x, b.y, b.z], [x, b.y, b.z + 1], [x, b.y + 1, b.z + 1], [x, b.y + 1, b.z]];
                }

                const pts = [];
                let mx = 0, mz = 0;
                for (const c of corners) {
                    const rx = c[0] - cx;
                    const rz = c[2] - cz;
                    pts.push({
                        x: this.ROOM_CX + (rx * cos - rz * sin) * this.TILE,
                        y: this.ROOM_CY + (c[1] - this.ROOM_Y / 2) * this.TILE
                    });
                    mx += rx;
                    mz += rz;
                }
                mx /= 4;
                mz /= 4;
                const depth = mx * sin + mz * cos;
                const color = d.side
                    ? (alt ? pal.sideAlt : pal.side)
                    : (alt ? pal.frontAlt : pal.front);
                faces.push({ pts, depth, color });
            }
        }

        // Ladders: draw rails + rungs on the face most towards the camera.
        const ladderColor = 0xd9a441;
        const ladderSide = 0xb07c2a;
        for (const l of (this.ladders || [])) {
            let best = null;
            let bestDot = 0.001;
            for (const d of dirs) {
                const dot = d.nx * camDirX + d.nz * camDirZ;
                if (dot > bestDot) { bestDot = dot; best = d; }
            }
            if (!best) continue;
            if (this.hasBlock(l.x + best.dx, l.y, l.z + best.dz)) continue;

            // Map a (u,v) rectangle on the chosen face to world corners.
            const facePt = (u, v) => {
                if (best.dz === 1) return [l.x + u, l.y + v, l.z + 1];
                if (best.dz === -1) return [l.x + u, l.y + v, l.z];
                if (best.dx === 1) return [l.x + 1, l.y + v, l.z + u];
                return [l.x, l.y + v, l.z + u];
            };
            const pushQuad = (u0, u1, v0, v1, color) => {
                const cs2 = [facePt(u0, v0), facePt(u1, v0), facePt(u1, v1), facePt(u0, v1)];
                const pts = [];
                let mx = 0, mz = 0;
                for (const c of cs2) {
                    const rx = c[0] - cx;
                    const rz = c[2] - cz;
                    pts.push({
                        x: this.ROOM_CX + (rx * cos - rz * sin) * this.TILE,
                        y: this.ROOM_CY + (c[1] - this.ROOM_Y / 2) * this.TILE
                    });
                    mx += rx; mz += rz;
                }
                mx /= 4; mz /= 4;
                faces.push({ pts, depth: mx * sin + mz * cos, color });
            };
            const col = best.side ? ladderSide : ladderColor;
            pushQuad(0.10, 0.24, 0, 1, col);
            pushQuad(0.76, 0.90, 0, 1, col);
            pushQuad(0.10, 0.90, 0.20, 0.34, col);
            pushQuad(0.10, 0.90, 0.46, 0.60, col);
            pushQuad(0.10, 0.90, 0.72, 0.86, col);
        }

        faces.sort((a, b) => a.depth - b.depth);
        for (const f of faces) {
            g.fillStyle(f.color, 1);
            g.fillPoints(f.pts, true);
        }
    }

    drawIsoCube(g, cx, cy, h, yaw) {
        const cs = Math.cos(yaw);
        const sn = Math.sin(yaw);
        const faces = [
            { n: [0, -1, 0], c: 0xffe889 },
            { n: [0, 1, 0], c: 0x8a5a1a },
            { n: [0, 0, 1], c: 0xf2c14e },
            { n: [0, 0, -1], c: 0xc9982e },
            { n: [1, 0, 0], c: 0xd9aa3a },
            { n: [-1, 0, 0], c: 0xe8ba44 }
        ];
        const list = [];
        for (const f of faces) {
            const [nx, ny, nz] = f.n;
            const rnx = nx * cs - nz * sn;
            const rnz = nx * sn + nz * cs;
            if (rnz + ny * -0.45 <= 0.0001) continue;

            const pts = [];
            let depth = 0;
            for (let sx = -1; sx <= 1; sx += 2) {
                for (let sz = -1; sz <= 1; sz += 2) {
                    let lx, ly, lz;
                    if (ny !== 0) {
                        ly = ny * h; lx = sx * h; lz = sz * h;
                    } else if (nx !== 0) {
                        lx = nx * h; ly = sx * h; lz = sz * h;
                    } else {
                        lz = nz * h; lx = sx * h; ly = sz * h;
                    }
                    const rx = lx * cs - lz * sn;
                    const rz = lx * sn + lz * cs;
                    pts.push({ x: cx + rx, y: cy + ly - rz * 0.45 });
                    depth += rz;
                }
            }
            list.push({ pts, depth, color: f.c });
        }
        list.sort((a, b) => a.depth - b.depth);
        for (const f of list) {
            g.fillStyle(f.color, 1);
            g.fillPoints(f.pts, true);
        }
    }

    drawCubes() {
        const g = this.cubeGraphics;
        g.clear();
        const time = this.time.now;
        for (const c of this.room.cubes) {
            if (this.collectedCubes.has(c.id)) continue;
            const pos = this.projectPoint(c.x, c.y, c.z);
            const bob = Math.sin(time * 0.004 + c.y * 3) * 4;
            const spin = time * 0.0022 + c.x + c.z;
            this.drawIsoCube(g, pos.x, pos.y + bob, 9, spin);
        }
    }

    checkCubes() {
        for (const c of this.room.cubes) {
            if (this.collectedCubes.has(c.id)) continue;
            const cp = this.projectPoint(c.x, c.y, c.z);
            let got = false;
            for (const p of this.players) {
                const pp = this.projectPoint(p.x, p.y - 0.5, p.z);
                if (Math.abs(cp.x - pp.x) < 24 && Math.abs(cp.y - pp.y) < 30) { got = true; break; }
            }
            if (!got) continue;
            this.collectedCubes.add(c.id);
            this.updateHud();
            const popup = this.add.text(cp.x, cp.y - 14, '+1 CUBE', {
                fontSize: '8px', fontFamily: FONT, padding: FONT_PAD, color: '#f8b800',
                stroke: '#000000', strokeThickness: 2
            }).setOrigin(0.5).setDepth(40);
            this.tweens.add({
                targets: popup,
                y: popup.y - 24,
                alpha: 0,
                duration: 800,
                onComplete: () => popup.destroy()
            });
        }
    }

    drawPlayer(p) {
        const pos = this.projectPoint(p.x, p.y, p.z);
        p.sprite.setPosition(pos.x, pos.y);
        p.sprite.setFlipX(p.faceDir < 0);
        const prefix = p.key + '_';
        if (p.onLadder) {
            if (p.sprite.anims.currentAnim?.key !== prefix + 'walk') p.sprite.play(prefix + 'walk', true);
        } else if (!p.onGround) {
            if (p.sprite.anims.currentAnim?.key !== prefix + 'jump') p.sprite.play(prefix + 'jump', true);
        } else if (p.moving) {
            if (p.sprite.anims.currentAnim?.key !== prefix + 'walk') p.sprite.play(prefix + 'walk', true);
        } else if (p.sprite.anims.currentAnim?.key !== prefix + 'idle') {
            p.sprite.play(prefix + 'idle', true);
        }
    }

    update(time, delta) {
        const dt = Math.min(delta / 1000, 0.05);
        this.animTime += delta;

        // Online co-op: guest only sends inputs and renders host snapshots.
        if (this.online && this.net) {
            if (this.net.role === 'guest') {
                this.updateGuestOnline(delta);
                return;
            }
            if (!this.net.connected) {
                if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) this.scene.start('MenuScene');
                return;
            }
            this.net.accum += delta;
            if (this.net.accum >= 33) {
                this.net.accum = 0;
                this.sendHostSnapshot();
            }
        }
        const onlineHost = !!(this.online && this.net && this.net.role === 'host');

        if (this.completed) {
            if (Phaser.Input.Keyboard.JustDown(this.keys.enter) || Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
                this.scene.start('MenuScene');
            }
            return;
        }

        if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
            this.scene.start('MenuScene');
            return;
        }

        if (this.transitioning) {
            this.drawCubes();
            if (onlineHost) this.sendHostSnapshot();
            return;
        }

        const k = this.keys;
        this.players.forEach(p => { p.moving = false; });

        if (this.rotating) {
            if (onlineHost) this.net.guestInput.rotQueued = 0;
            this.updateRotation(delta);
            this.drawCubes();
            this.players.forEach(p => this.drawPlayer(p));
            if (onlineHost) this.sendHostSnapshot();
            return;
        }

        const locked = this.roomLock > 0;
        if (locked) this.roomLock = Math.max(0, this.roomLock - dt);

        let netRot = 0;
        if (onlineHost) {
            netRot = this.net.guestInput.rotQueued;
            this.net.guestInput.rotQueued = 0;
        }

        if (!locked) {
            let dir = netRot;
            if (TouchControls.consumePress('place')) dir = -1;
            if (TouchControls.consumePress('remove')) dir = 1;
            if (dir) {
                this.startRotation(dir);
                this.drawCubes();
                this.players.forEach(p => this.drawPlayer(p));
                return;
            }
        }

        const dSpace = Phaser.Input.Keyboard.JustDown(k.p1jump);
        const dW = Phaser.Input.Keyboard.JustDown(k.p1jump2);
        const dUp = Phaser.Input.Keyboard.JustDown(k.jump3);
        const dNum0 = Phaser.Input.Keyboard.JustDown(k.jump4);
        const dEnter = Phaser.Input.Keyboard.JustDown(k.enter);
        const touchJump = TouchControls.consumePress('jump');
        const single = this.playerCount === 1;
        const p1AllKeys = onlineHost || single;

        const p1Left = !locked && (k.p1left.isDown || (p1AllKeys && k.left2.isDown) || TouchControls.isDown('left'));
        const p1Right = !locked && (k.p1right.isDown || (p1AllKeys && k.right2.isDown) || TouchControls.isDown('right'));
        const p1ClimbUp = !locked && (k.p1jump2.isDown || (p1AllKeys && k.jump3.isDown));
        const p1ClimbDown = !locked && (k.p1down.isDown || (p1AllKeys && k.down2.isDown));
        const p1Jump = !locked && (
            dSpace || touchJump ||
            (!this.players[0].onLadder && (dW || (p1AllKeys && dUp))) ||
            (onlineHost && (dEnter || dNum0))
        );

        if (this.playerCount >= 2) {
            let p2Left, p2Right, p2Jump, p2ClimbUp, p2ClimbDown;
            if (onlineHost) {
                const gi = this.net.guestInput;
                p2Left = !locked && gi.left;
                p2Right = !locked && gi.right;
                p2ClimbUp = !locked && gi.up;
                p2ClimbDown = !locked && gi.down;
                p2Jump = !locked && gi.jumpQueued;
                if (!locked) gi.jumpQueued = false;
            } else {
                p2Left = !locked && k.left2.isDown;
                p2Right = !locked && k.right2.isDown;
                p2ClimbUp = !locked && k.jump3.isDown;
                p2ClimbDown = !locked && k.down2.isDown;
                p2Jump = !locked && (dEnter || dNum0 || (!this.players[1].onLadder && dUp));
            }
            this.players[0].moving = p1Left || p1Right;
            this.players[1].moving = p2Left || p2Right;
            this.updatePhysics(this.players[0], dt, p1Left, p1Right, p1Jump, p1ClimbUp, p1ClimbDown);
            this.updatePhysics(this.players[1], dt, p2Left, p2Right, p2Jump, p2ClimbUp, p2ClimbDown);
        } else {
            this.players[0].moving = p1Left || p1Right;
            this.updatePhysics(this.players[0], dt, p1Left, p1Right, p1Jump, p1ClimbUp, p1ClimbDown);
        }

        this.checkCubes();
        this.drawCubes();
        this.players.forEach(p => this.drawPlayer(p));
        this.checkExit();
    }
}
