// Main game on the FEZ engine: 10 voxel rooms with orthographic 90° world
// rotation, perspective collision, ladders, cubes and doors. Extends FezScene
// (which provides rendering, physics, rotation, local 2P and online co-op).
// Worlds 1-1..1-4 come from FezScene; 1-5..1-10 are built below.
// Every world is infested with alien swarms (invader sprites): they orbit in
// 3D, rotate with the world, hurt on touch, can be stomped from above and
// respawn after a while. Host simulates them for online guests.
class FezGameScene extends FezScene {
    constructor() {
        super('FezGameScene');
    }

    init(data) {
        super.init(data);
        this.ROOM_COUNT = 10;
    }

    create() {
        this.alienZapped = 0;
        this.alienTime = 0;
        this.aliens = [];
        this.alienSprites = [];
        this.alienText = null;
        super.create();
        this.titleText.setText('FEZ ADVENTURE');
        this.alienText = this.add.text(GAME_WIDTH - 24, 44, '', {
            fontSize: '8px', fontFamily: FONT, padding: FONT_PAD, color: '#ff9de2'
        }).setOrigin(1, 0).setDepth(100);
        this.updateHud();
    }

    updateHud() {
        this.roomText.setText('WORLD 1-' + (this.roomIndex + 1));
        this.cubeText.setText('CUBES ' + this.collectedCubes.size + '/' + this.totalCubes());
        if (this.zoneText) {
            let label = this.room.name || '';
            if (this.room.exit && this.room.exit.needCubes) {
                label += '  -  DOOR NEEDS ' + this.room.exit.needCubes + ' CUBES';
            }
            this.zoneText.setText(label);
        }
        this.updateAlienHud();
    }

    // --- Alien swarm ---------------------------------------------------------
    loadRoom(index) {
        super.loadRoom(index);
        this.setupAliens(index);
    }

    setupAliens(index) {
        if (!this.add || !this.players || !this.room) return;
        if (this.alienSprites) this.alienSprites.forEach(sp => sp.destroy());
        this.alienTime = 0;
        this.aliens = [];
        this.alienSprites = [];

        const COUNTS = [16, 18, 20, 22, 28, 30, 32, 34, 36, 48];
        const count = COUNTS[Math.max(0, Math.min(COUNTS.length - 1, index))];
        let seed = (0x9e3779b1 ^ ((index + 1) * 7919 + 17)) >>> 0;
        const rnd = () => {
            seed = (seed + 0x6d2b79f5) >>> 0;
            let t = seed;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };

        const sx = this.room.start.x, sy = this.room.start.y, sz = this.room.start.z;
        const ex = this.room.exit ? this.room.exit.x : sx;
        const ey = this.room.exit ? this.room.exit.y : sy;
        const ez = this.room.exit ? this.room.exit.z : sz;

        for (let i = 0; i < count; i++) {
            let bx = 0, by = 0, bz = 0;
            for (let tries = 0; tries < 40; tries++) {
                bx = 0.8 + rnd() * 10.4;
                by = 1.2 + rnd() * 8.2;
                bz = 0.8 + rnd() * 10.4;
                const nearStart = Math.hypot(bx - sx, bz - sz) < 2.8 && Math.abs(by - sy) < 2.2;
                const nearExit = Math.hypot(bx - ex, bz - ez) < 2.2 && Math.abs(by - ey) < 2.0;
                if (!nearStart && !nearExit) break;
            }
            const big = (index === 9 && i % 4 === 0) || (index >= 7 && i % 11 === 0);
            const a = {
                bx, by, bz,
                ax: 0.4 + rnd() * 0.9,
                az: 0.4 + rnd() * 0.9,
                ay: 0.25 + rnd() * 0.6,
                wx: 0.5 + rnd() * 1.3,
                wz: 0.5 + rnd() * 1.3,
                wy: 0.8 + rnd() * 1.6,
                ph: rnd() * Math.PI * 2,
                big,
                alive: true,
                deadTimer: 0,
                px: bx, py: by, pz: bz,
                sprite: null
            };
            const sp = this.add.sprite(this.ROOM_CX, this.ROOM_CY, 'invader_0')
                .setScale(big ? 3 : 2)
                .setOrigin(0.5, 0.5)
                .setDepth(18)
                .setFlipX(i % 2 === 1);
            sp.play('invader_fly');
            a.sprite = sp;
            this.aliens.push(a);
            this.alienSprites.push(sp);
        }
        this.players.forEach(p => { p.alienInvuln = 1.0; });
        this.updateAlienHud();
    }

    alienPos(a, t) {
        const x = a.bx + a.ax * Math.sin(a.wx * t + a.ph);
        const z = a.bz + a.az * Math.cos(a.wz * t + a.ph * 1.3);
        const y = a.by + a.ay * Math.sin(a.wy * t + a.ph * 0.7);
        return {
            x: Math.max(0.3, Math.min(11.7, x)),
            y: Math.max(0.4, Math.min(10.6, y)),
            z: Math.max(0.3, Math.min(11.7, z))
        };
    }

    stompAlien(i) {
        const a = this.aliens[i];
        if (!a || !a.alive) return;
        a.alive = false;
        a.deadTimer = 4.5 + (i % 5) * 0.7;
        const spx = a.sprite.x, spy = a.sprite.y;
        a.sprite.setVisible(false);
        const cols = [0x00e800, 0xffe066, 0xff6fa0, 0x9de8ff];
        for (let k = 0; k < 6; k++) {
            const ang = (Math.PI * 2 * k) / 6;
            const piece = this.add.rectangle(spx, spy, 6, 6, cols[k % cols.length]).setDepth(30);
            this.tweens.add({
                targets: piece,
                x: spx + Math.cos(ang) * (26 + (k % 2) * 10),
                y: spy + Math.sin(ang) * (22 + (k % 3) * 6),
                alpha: 0,
                duration: 420,
                onComplete: () => piece.destroy()
            });
        }
        this.alienZapped = (this.alienZapped || 0) + 1;
        this.updateAlienHud();
    }

    updateAlienHud() {
        if (!this.alienText || !this.alienText.scene || !this.aliens) return;
        let alive = 0;
        for (const a of this.aliens) if (a.alive) alive++;
        this.alienText.setText('ALIENS ' + alive + '/' + this.aliens.length + '  ZAPPED ' + (this.alienZapped || 0));
    }

    updateAliens(delta) {
        if (!this.aliens) return;
        const dt = Math.min(delta / 1000, 0.05);
        for (const p of this.players) {
            if (p.alienInvuln > 0) p.alienInvuln = Math.max(0, p.alienInvuln - dt);
        }
        if (this.completed) {
            for (const sp of this.alienSprites) sp.setVisible(false);
            return;
        }
        const isGuest = !!(this.online && this.net && this.net.role === 'guest');
        const isHostOnline = !!(this.online && this.net && this.net.role === 'host');
        if (!(isHostOnline && !this.net.connected)) this.alienTime += dt;
        const t = this.alienTime;
        const canHurt = !isGuest && !this.rotating && !this.transitioning && !(this.roomLock > 0);

        for (let i = 0; i < this.aliens.length; i++) {
            const a = this.aliens[i];
            if (!a.alive) {
                a.sprite.setVisible(false);
                if (!isGuest) {
                    a.deadTimer -= dt;
                    if (a.deadTimer <= 0) {
                        a.alive = true;
                        a.sprite.setVisible(true);
                    }
                }
                continue;
            }
            const pos = this.alienPos(a, t);
            a.px = pos.x; a.py = pos.y; a.pz = pos.z;
            const sp = this.projectPoint(pos.x, pos.y, pos.z);
            a.sprite.setVisible(true);
            a.sprite.setPosition(sp.x, sp.y);
            if (!canHurt) continue;

            const half = a.big ? 24 : 16;
            for (const p of this.players) {
                if (p.alienInvuln > 0) continue;
                const pp = this.projectPoint(p.x, p.y - 0.5, p.z);
                if (Math.abs(pp.x - sp.x) >= half + 10) continue;
                const feet = this.projectPoint(p.x, p.y, p.z);
                const bodyTop = feet.y - 31;
                if (sp.y + half <= bodyTop || sp.y - half >= feet.y) continue;
                const prevFeet = feet.y - p.vy * dt * 32;
                if (p.vy > 1.5 && (feet.y < sp.y + 2 || prevFeet <= sp.y - half + 8)) {
                    this.stompAlien(i);
                    p.vy = this.PHYS.JUMP * 0.82;
                    p.onGround = false;
                    p.alienInvuln = 0.35;
                    break;
                }
                this.respawnPlayer(p);
                p.alienInvuln = 1.6;
                break;
            }
        }
    }

    update(time, delta) {
        super.update(time, delta);
        this.updateAliens(delta);
    }

    applyGuestState(s) {
        super.applyGuestState(s);
        if (this.aliens && Array.isArray(s.al)) {
            for (let i = 0; i < this.aliens.length; i++) {
                const a = this.aliens[i];
                const alive = !!s.al[i];
                if (a.alive !== alive) {
                    a.alive = alive;
                    a.sprite.setVisible(alive);
                }
            }
            this.updateAlienHud();
        }
        if (typeof s.at === 'number') this.alienTime = s.at;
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
            al: this.aliens ? this.aliens.map(a => a.alive ? 1 : 0) : [],
            at: +this.alienTime.toFixed(2),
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

    buildRoom(index) {
        if (index < 4) return super.buildRoom(index);

        const X = this.ROOM_X, Y = this.ROOM_Y, Z = this.ROOM_Z;
        const blocks = new Map();
        const ladders = [];
        const add = (x, y, z, type, collide = true) => {
            if (x < 0 || x >= X || y < 0 || y >= Y || z < 0 || z >= Z) return;
            blocks.set(`${x},${y},${z}`, { x, y, z, type, collide });
        };
        const floor = (x0, x1, z0, z1, yTop, thick = 1, type = 'grass') => {
            for (let x = x0; x <= x1; x++) {
                for (let z = z0; z <= z1; z++) {
                    add(x, yTop, z, type);
                    for (let dy = 1; dy < thick; dy++) add(x, yTop + dy, z, 'dirt');
                }
            }
        };
        const pillar = (x, z, top) => {
            for (let y = top; y <= 10; y++) add(x, y, z, y === top ? 'grass' : 'dirt');
        };
        const ladder = (x, z, y0, y1) => {
            for (let y = y0; y <= y1; y++) ladders.push({ x, y, z });
        };
        const door = (x, z, yBase) => {
            add(x, yBase - 1, z, 'exit', false);
            add(x, yBase - 2, z, 'exit', false);
        };

        if (index === 4) {
            // 1-5 LADDER LABYRINTH: climb a ladder, collect, rotate, cross the gap.
            floor(8, 10, 8, 10, 10, 1);
            ladder(10, 8, 2, 9);
            floor(5, 9, 5, 8, 3, 1);
            floor(5, 9, 1, 3, 3, 1);
            door(8, 2, 3);
            return {
                name: 'LADDER LABYRINTH', blocks, ladders,
                start: { x: 9.0, y: 10, z: 9.0 },
                exit: { x: 8.5, z: 2.5, y: 3, axis: 'x' },
                cubes: [
                    { x: 9.0, y: 9.1, z: 9.0 },
                    { x: 8.5, y: 2.1, z: 6.5 },
                    { x: 8.5, y: 0.4, z: 6.0 }
                ]
            };
        }

        if (index === 5) {
            // 1-6 SKY BRIDGE: climb across x, rotate 90° and drop over z.
            floor(1, 2, 1, 2, 10, 1);
            floor(5, 6, 1, 2, 8, 1);
            floor(9, 10, 1, 2, 6, 1);
            floor(9, 10, 6, 7, 10, 1);
            door(9, 6, 10);
            return {
                name: 'SKY BRIDGE', blocks, ladders,
                start: { x: 1.5, y: 10, z: 1.5 },
                exit: { x: 9.5, z: 6.5, y: 10, axis: 'x' },
                cubes: [
                    { x: 5.5, y: 7.1, z: 1.5 },
                    { x: 9.5, y: 5.1, z: 1.5 },
                    { x: 9.5, y: 9.1, z: 6.5 }
                ]
            };
        }

        if (index === 6) {
            // 1-7 SPIRAL WELL: ladder up, rotate, z-gap, rotate back, drop to the door.
            floor(1, 4, 8, 10, 10, 1);
            ladder(4, 9, 3, 9);
            floor(1, 3, 5, 9, 4, 1);
            floor(1, 3, 1, 3, 4, 1);
            floor(5, 9, 1, 3, 6, 1);
            door(8, 2, 6);
            return {
                name: 'SPIRAL WELL', blocks, ladders,
                start: { x: 3.5, y: 10, z: 9.5 },
                exit: { x: 8.5, z: 2.5, y: 6, axis: 'z' },
                cubes: [
                    { x: 3.5, y: 3.1, z: 8.0 },
                    { x: 3.5, y: 2.9, z: 2.5 },
                    { x: 7.0, y: 5.1, z: 2.5 }
                ]
            };
        }

        if (index === 7) {
            // 1-8 PERSPECTIVE GAUNTLET: x-jump, rotate, z-drop, rotate back,
            // x-jump, rotate again, z-drop to the door.
            // o=0 columns: A x9-10 row10, B x6-7 row8, C x6-7 row8,
            // D x3-4 row6, E x3-4 row6. o=1 columns: z9-10 rows 8+10,
            // z5-6 rows 6+8 (C+D overlap), z1-2 row 6 (E).
            floor(9, 10, 9, 10, 10, 1);   // A start
            floor(6, 7, 9, 10, 8, 1);     // B
            floor(6, 7, 5, 6, 8, 1);      // C (depth twin of B)
            floor(3, 4, 5, 6, 6, 1);      // D
            floor(3, 4, 1, 2, 6, 1);      // E (depth twin of D)
            door(3, 2, 6);
            return {
                name: 'PERSPECTIVE GAUNTLET', blocks, ladders,
                start: { x: 10.0, y: 10, z: 10.0 },
                exit: { x: 3.5, z: 2.0, y: 6, axis: 'z' },
                cubes: [
                    { x: 6.5, y: 7.1, z: 9.5 },
                    { x: 3.5, y: 5.1, z: 5.8 },
                    { x: 4.5, y: 5.1, z: 2.5 }
                ]
            };
        }

        if (index === 8) {
            // 1-9 THE CLOCKWORK: x-jumps, a rotated drop, a ladder, a final leap.
            floor(9, 10, 8, 10, 10, 1);
            floor(7, 8, 8, 10, 9, 1);
            floor(2, 5, 8, 10, 8, 1);
            floor(2, 6, 4, 6, 10, 1);
            ladder(6, 5, 3, 9);
            floor(7, 9, 4, 6, 4, 1);
            floor(7, 9, 1, 2, 4, 1);
            door(8, 1, 4);
            return {
                name: 'THE CLOCKWORK', blocks, ladders,
                start: { x: 9.7, y: 10, z: 9.5 },
                exit: { x: 8.5, z: 1.5, y: 4, axis: 'z' },
                cubes: [
                    { x: 5.0, y: 7.1, z: 9.5 },
                    { x: 5.0, y: 9.1, z: 5.5 },
                    { x: 8.5, y: 3.1, z: 2.5 }
                ]
            };
        }

        // 1-10 NIGHTMARE: 1x1 pillar leaps with 3-cell gaps and rise-2 jumps,
        // mandatory 90 deg rotations with perspective drops. The door needs 12 cubes.
        floor(9, 10, 9, 10, 10, 1);
        pillar(6, 9, 8);
        pillar(3, 6, 6);
        pillar(0, 3, 4);
        pillar(1, 2, 6);
        pillar(11, 0, 4);
        door(1, 0, 4);
        return {
            name: 'NIGHTMARE', blocks, ladders,
            start: { x: 9.7, y: 10, z: 9.7 },
            exit: { x: 1.5, z: 0.5, y: 4, axis: 'z', needCubes: 12 },
            cubes: [
                { x: 6.5, y: 7.1, z: 9.5 },
                { x: 3.3, y: 5.1, z: 6.5 },
                { x: 1.5, y: 5.1, z: 2.5 }
            ]
        };
    }
}
