class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    init(data) {
        this.playerCount = (data && data.playerCount) || 2;
        this.noHunger = (data && data.noHunger) || false;
        this.level = (data && data.level) || 1;
        this.startScore = (data && data.score) || 0;
        this.startCoins = (data && data.coins) || 0;
        this.flipWorld = !!(data && data.flipWorld);
        const diff = data && data.difficulty;
        this.difficulty = (diff === 'easy' || diff === 'hard' || diff === 'normal')
            ? diff
            : Storage.difficulty();
        this.startCheckpointCol = (data && data.checkpointCol !== undefined && data.checkpointCol !== null)
            ? data.checkpointCol
            : null;
    }

    // --- Difficulty tuning ---------------------------------------------------
    difficultySpeed() {
        if (this.difficulty === 'easy') return 0.65;
        if (this.difficulty === 'hard') return 1.5;
        return 1;
    }

    difficultyHunger() {
        if (this.difficulty === 'easy') return 0.5;
        if (this.difficulty === 'hard') return 1.6;
        return 1;
    }

    difficultyBombSpeed() {
        if (this.difficulty === 'easy') return 0.75;
        if (this.difficulty === 'hard') return 1.3;
        return 1;
    }

    // --- Progress save (auto-save at level start and at every checkpoint) ----
    saveProgress(checkpointCol) {
        if (!Storage || !Storage.setSave) return;
        if (this.level > TOTAL_LEVELS) return;
        Storage.setSave({
            level: this.level,
            playerCount: this.playerCount,
            noHunger: !!this.noHunger,
            difficulty: this.difficulty,
            score: this.score || 0,
            coins: this.coinCount || 0,
            checkpointCol: (checkpointCol === undefined || checkpointCol === null) ? null : checkpointCol
        });
    }

    create() {
        this.score = this.startScore;
        this.coinCount = this.startCoins;
        // 2D mode: the level timer never runs out (HUD shows INF).
        this.infiniteTimer = true;
        this.gameTimer = Infinity;
        this.gameOver = false;
        this.levelComplete = false;
        this.flagBannerDropped = false;
        this.respawning = false;
        this.activeCheckpoint = null;
        this.worldRot = null;

        // Build tilemap
        this.createLevel();

        // Decorations (behind everything)
        this.createDecorations();

        // Geometry Dash-style checkpoints (green diamonds)
        this.createCheckpoints();

        // Continue from a saved checkpoint (if this level was continued from the menu).
        let continuedCp = null;
        if (this.startCheckpointCol !== null) {
            continuedCp = this.checkpoints.find(cp => cp.col === this.startCheckpointCol) || null;
            if (continuedCp) {
                for (const cp of this.checkpoints) {
                    if (cp.col <= continuedCp.col) this.activateCheckpoint(cp, true);
                }
                this.activeCheckpoint = continuedCp;
            }
        }
        const p1SpawnX = continuedCp ? continuedCp.x : 3 * TILE;
        const p2SpawnX = continuedCp ? continuedCp.x + 16 : 4 * TILE;

        // Create players
        this.player1 = new Player(this, p1SpawnX, 10 * TILE, 'nadya');
        if (this.playerCount >= 2) {
            this.player2 = new Player(this, p2SpawnX, 10 * TILE, 'mark');
        } else {
            // Dummy invisible player 2 for single-player mode
            this.player2 = new Player(this, 3 * TILE, 10 * TILE, 'mark');
            this.player2.setVisible(false);
            this.player2.alive = false;
            this.player2.body.checkCollision.none = true;
            this.player2.body.setAllowGravity(false);
        }

        // Input
        this.inputManager = new InputManager(this);
        if (this.flipWorld) {
            this.input.keyboard.on('keydown-R', () => this.rotateWorldPlane('z'));
            this.input.keyboard.on('keydown-H', () => this.rotateWorldPlane('y'));
            this.input.keyboard.on('keydown-V', () => this.rotateWorldPlane('x'));
        }
        TouchControls.releaseAll();
        if (TouchControls.isTouchDevice()) document.body.classList.add('touch-game');
        this.events.once('shutdown', () => {
            TouchControls.releaseAll();
            document.body.classList.remove('touch-game');
        });

        // Camera
        const mapWidth = LEVEL_COLS * TILE;
        this.cameraManager = new CameraManager(this, this.player1, this.player2, mapWidth);
        if (this.flipWorld) this.setupWorldRotation();

        // Mushroom group
        this.mushrooms = this.physics.add.group();

        // Food group (dropped by goombas)
        this.foodItems = this.physics.add.group();

        // Invader groups
        this.invaderBombs = this.physics.add.group({ allowGravity: false });
        this.playerBullets = this.physics.add.group({ allowGravity: false });

        // Million-bullet alien barrage (lightweight pooled bullets, no physics bodies)
        this.stormBullets = [];
        this.stormPool = [];
        this.stormRemaining = 0;
        this.stormEmitted = 0;
        this.stormMaxLive = 1600;

        // Create entities
        this.createCoins();
        this.createEnemies();
        this.createPiranhaPlants();
        this.createInvaders();
        this.createBoss();
        this.createFlag();

        // Castle
        this.add.image(204 * TILE, 9 * TILE, 'castle').setOrigin(0.5, 1).setDepth(1);

        // Collisions
        this.setupCollisions();

        // Launch HUD
        this.scene.launch('HUDScene', {
            gameScene: this
        });

        if (this.level > 1) this.showLevelBanner();

        // World bounds for falling
        this.physics.world.setBounds(0, 0, mapWidth, LEVEL_ROWS * TILE + 48);

        // Auto-save progress (level start / continued checkpoint).
        this.saveProgress(continuedCp ? continuedCp.col : null);
    }

    // --- Hidden "ROTATE WORLD" easter egg --------------------------------
    // The playfield is a flat 2D card that can be turned in 3D-like ways:
    //   H — 180° around the vertical axis  (left-right mirror, X scale 1→-1)
    //   V — 180° around the horizontal axis (upside down, Y scale 1→-1)
    //   R — 90° around the screen normal    (spin in plane, auto-fit)
    // Implemented as a 2x2 screen-space transform applied to the camera matrix
    // in preRender; physics and the HUD scene are untouched.
    setupWorldRotation() {
        this.worldRot = {
            base: [1, 0, 0, 1],      // resting screen-space orientation matrix
            baseScale: 1,            // fit scale for 90°-family orientations
            display: [1, 0, 0, 1],   // matrix currently applied to the camera
            displayScale: 1,
            animating: false,
            axis: 'y',
            endAngle: Math.PI,
            duration: 500,
            elapsed: 0,
            fromScale: 1,
            toScale: 1
        };

        const cam = this.cameras.main;
        if (!cam._worldRotWrapped) {
            cam._worldRotWrapped = true;
            const scene = this;
            const originalPreRender = cam.preRender;
            cam.preRender = function () {
                originalPreRender.call(this);
                if (scene.worldRot) scene.applyWorldRotationToCamera();
            };
        }
    }

    worldRotMatMul(A, B) {
        return [
            A[0] * B[0] + A[1] * B[2],
            A[0] * B[1] + A[1] * B[3],
            A[2] * B[0] + A[3] * B[2],
            A[2] * B[1] + A[3] * B[3]
        ];
    }

    worldRotAnimMatrix(axis, angle) {
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        if (axis === 'y') return [c, 0, 0, 1];   // turn around vertical axis
        if (axis === 'x') return [1, 0, 0, c];   // turn around horizontal axis
        return [c, -s, s, c];                    // spin around screen normal
    }

    worldRotFullMatrix(axis) {
        if (axis === 'y') return [-1, 0, 0, 1];
        if (axis === 'x') return [1, 0, 0, -1];
        return [0, -1, 1, 0];
    }

    worldRotFitScale(mat) {
        // A 90°/270° in-plane spin swaps screen axes; shrink slightly so it fits.
        return Math.abs(mat[0]) < 0.5 ? Math.min(GAME_WIDTH, GAME_HEIGHT) / Math.max(GAME_WIDTH, GAME_HEIGHT) : 1;
    }

    rotateWorldPlane(axis) {
        if (!this.flipWorld || !this.worldRot || this.worldRot.animating) return;
        if (this.gameOver || this.levelComplete) return;

        const wr = this.worldRot;
        const target = this.worldRotMatMul(this.worldRotFullMatrix(axis), wr.base);
        wr.animating = true;
        wr.axis = axis;
        wr.endAngle = axis === 'z' ? Math.PI / 2 : Math.PI;
        wr.duration = axis === 'z' ? 430 : 520;
        wr.elapsed = 0;
        wr.fromScale = wr.baseScale;
        wr.toScale = this.worldRotFitScale(target);
    }

    updateWorldRotation(delta) {
        const wr = this.worldRot;
        if (!wr || !wr.animating) return;

        wr.elapsed += delta;
        const t = Math.min(wr.elapsed / wr.duration, 1);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const R = this.worldRotAnimMatrix(wr.axis, wr.endAngle * ease);
        wr.display = this.worldRotMatMul(R, wr.base);
        wr.displayScale = wr.fromScale + (wr.toScale - wr.fromScale) * ease;

        if (t >= 1) {
            wr.base = this.worldRotMatMul(this.worldRotFullMatrix(wr.axis), wr.base);
            wr.baseScale = wr.toScale;
            wr.display = wr.base.slice();
            wr.displayScale = wr.baseScale;
            wr.animating = false;
        }
    }

    applyWorldRotationToCamera() {
        const wr = this.worldRot;
        if (!wr) return;
        const cam = this.cameras.main;
        const m = cam.matrix.matrix;
        const a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5];
        const s = wr.displayScale;
        const oa = wr.display[0] * s, ob = wr.display[1] * s;
        const oc = wr.display[2] * s, od = wr.display[3] * s;
        const cx = cam.x + cam.width / 2;
        const cy = cam.y + cam.height / 2;

        m[0] = oa * a + ob * b;
        m[1] = oc * a + od * b;
        m[2] = oa * c + ob * d;
        m[3] = oc * c + od * d;
        m[4] = oa * (e - cx) + ob * (f - cy) + cx;
        m[5] = oc * (e - cx) + od * (f - cy) + cy;
    }

    shouldSwapHorizontal() {
        if (!this.flipWorld || !this.worldRot) return false;
        return this.worldRot.base[0] < -0.5;
    }

    showLevelBanner() {
        const banner = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'LEVEL ' + this.level, {
            fontSize: '28px',
            fontFamily: FONT,
            padding: FONT_PAD,
            color: '#f8b800',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(100).setScrollFactor(0);

        this.time.delayedCall(1400, () => {
            if (!banner.active) return;
            this.tweens.add({
                targets: banner,
                alpha: 0,
                duration: 400,
                onComplete: () => banner.destroy()
            });
        });
    }

    createLevel() {
        const levelData = LevelData.getLevel(this.level);

        // Map tile indices to texture keys
        this.tileTextures = {
            [TILES.GROUND]: 'ground',
            [TILES.GROUND_TOP]: 'ground_top',
            [TILES.BRICK]: 'brick',
            [TILES.QUESTION]: 'question_0',
            [TILES.QUESTION_USED]: 'question_used',
            [TILES.PIPE_TL]: 'pipe_tl',
            [TILES.PIPE_TR]: 'pipe_tr',
            [TILES.PIPE_BL]: 'pipe_bl',
            [TILES.PIPE_BR]: 'pipe_br'
        };

        // Use static physics group for performance
        this.groundLayer = this.physics.add.staticGroup();
        this.brickLayer = this.physics.add.staticGroup();
        this.questionLayer = this.physics.add.staticGroup();
        this.pipeLayer = this.physics.add.staticGroup();
        this.hiddenLayer = this.physics.add.staticGroup();

        this.levelData = levelData;

        // Plain pipes (2 tiles wide, bottom on row 12) that can be hidden in.
        this.pipes = [];

        for (let r = 0; r < LEVEL_ROWS; r++) {
            for (let c = 0; c < LEVEL_COLS; c++) {
                const tile = levelData[r][c];
                if (tile === TILES.EMPTY) continue;

                const x = c * TILE + TILE / 2;
                const y = r * TILE + TILE / 2;

                if (tile === TILES.GROUND || tile === TILES.GROUND_TOP) {
                    const tex = tile === TILES.GROUND_TOP ? 'ground_top' : 'ground';
                    this.groundLayer.create(x, y, tex);
                } else if (tile === TILES.BRICK) {
                    const brick = this.brickLayer.create(x, y, 'brick');
                    brick.tileCol = c;
                    brick.tileRow = r;
                } else if (tile === TILES.QUESTION) {
                    const qblock = this.questionLayer.create(x, y, 'question_0');
                    qblock.tileCol = c;
                    qblock.tileRow = r;
                    qblock.used = false;
                    // Animate ? block
                    this.tweens.add({
                        targets: qblock,
                        scaleX: { from: 1, to: 1 },
                        duration: 400,
                        repeat: -1
                    });
                } else if (tile >= TILES.PIPE_TL && tile <= TILES.PIPE_BR) {
                    const tex = this.tileTextures[tile];
                    this.pipeLayer.create(x, y, tex);
                    if (tile === TILES.PIPE_TL) {
                        const height = 12 - r;
                        this.pipes.push({
                            col: c,
                            x: c * TILE + TILE,
                            topRow: r,
                            topY: r * TILE,
                            height,
                            hasPiranha: false
                        });
                    }
                }
            }
        }

        // Hide prompt labels (shown while standing on any pipe).
        this.pipeHints = [
            this.makePipeHint('S / ↓  HIDE'),
            this.makePipeHint('↓  HIDE')
        ];

        // Place hidden blocks in random empty spots
        this.placeHiddenBlocks(levelData);

        // Animate ? blocks with texture swap
        this.qAnimTimer = 0;
        this.qAnimFrame = 0;
    }

    createCheckpoints() {
        this.checkpoints = [];

        // Approximate positions, snapped to a safe stretch of ground.
        const targets = [34, 68, 102, 136, 170, 188];
        const used = new Set();

        targets.forEach(target => {
            let col = null;
            for (let dist = 0; dist <= 14 && col === null; dist++) {
                for (const c of [target - dist, target + dist]) {
                    if (c < 18 || c > 193 || used.has(c)) continue;
                    if (this.isCheckpointSpot(c, false)) { col = c; break; }
                }
            }
            // Tight levels (e.g. Nightmare islands) may have no 5-tile flat area:
            // fall back to a single clear ground tile with headroom.
            for (let dist = 0; dist <= 34 && col === null; dist++) {
                for (const c of [target - dist, target + dist]) {
                    if (c < 18 || c > 193 || used.has(c)) continue;
                    if (this.isCheckpointSpot(c, true)) { col = c; break; }
                }
            }
            if (col === null) return;
            used.add(col);

            const x = col * TILE + TILE / 2;
            const baseY = 12 * TILE;

            // Stem and base on the ground
            this.add.rectangle(x, baseY - 2, 12, 4, 0x0a3a0a, 0.8).setDepth(4);
            this.add.rectangle(x, baseY - 12, 2, 20, 0x1a6a1a, 0.9).setDepth(4);

            // Diamond marker (inactive = dim green)
            const diamond = this.add.container(x, baseY - 26);
            const outer = this.add.rectangle(0, 0, 11, 11, 0x1e7a1e).setAngle(45);
            const inner = this.add.rectangle(0, 0, 5, 5, 0x63d863).setAngle(45);
            outer.setStrokeStyle(1, 0x0a3a0a);
            diamond.add([outer, inner]);
            diamond.setDepth(6).setAlpha(0.65);

            this.checkpoints.push({ col, x, active: false, diamond, outer, inner });
        });
    }

    isCheckpointSpot(col, relaxed = false) {
        const d = this.levelData;
        if (relaxed) {
            return d[12][col] === TILES.GROUND_TOP &&
                d[11][col] === TILES.EMPTY &&
                d[10][col] === TILES.EMPTY &&
                d[9][col] === TILES.EMPTY;
        }
        // Prefer a flat 5-tile stretch of ground with headroom (no pipes/stairs nearby).
        for (let dc = -2; dc <= 2; dc++) {
            const c = col + dc;
            if (c < 0 || c >= LEVEL_COLS) return false;
            if (d[12][c] !== TILES.GROUND_TOP) return false;
            if (d[11][c] !== TILES.EMPTY || d[10][c] !== TILES.EMPTY) return false;
        }
        return d[9][col] === TILES.EMPTY;
    }

    checkCheckpoints() {
        for (const cp of this.checkpoints) {
            if (cp.active) continue;
            const p1Reached = this.player1.alive && this.player1.x >= cp.x;
            const p2Reached = this.playerCount >= 2 && this.player2.alive && this.player2.x >= cp.x;
            if (!p1Reached && !p2Reached) break;
            this.activateCheckpoint(cp);
        }
    }

    activateCheckpoint(cp, silent = false) {
        cp.active = true;
        this.activeCheckpoint = cp;

        cp.diamond.setAlpha(1);
        cp.outer.setFillStyle(0x00e800);
        cp.inner.setFillStyle(0xffffff);

        // Pulse the active diamond
        this.tweens.add({
            targets: cp.diamond,
            scale: { from: 1, to: 1.3 },
            duration: 450,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        if (!silent) {
            // Flash burst
            this.tweens.add({
                targets: cp.diamond,
                alpha: { from: 1, to: 0.55 },
                duration: 120,
                yoyo: true,
                repeat: 2,
                onComplete: () => cp.diamond.setAlpha(1)
            });

            const popup = this.add.text(cp.x, cp.diamond.y - 16, 'CHECKPOINT!', {
                fontSize: '7px',
                fontFamily: FONT,
                padding: FONT_PAD,
                color: '#50ff50',
                stroke: '#003300',
                strokeThickness: 2
            }).setOrigin(0.5).setDepth(30);

            this.tweens.add({
                targets: popup,
                y: popup.y - 18,
                alpha: 0,
                duration: 900,
                onComplete: () => popup.destroy()
            });

            // Auto-save at this checkpoint.
            this.saveProgress(cp.col);
        }
    }

    scheduleCheckpointRespawn() {
        if (this.respawning) return;
        this.respawning = true;
        this.time.delayedCall(PLAYER.RESPAWN_DELAY, () => {
            this.respawning = false;
            if (this.gameOver || this.levelComplete || !this.sys.isActive()) return;
            this.respawnAtCheckpoint();
        });
    }

    respawnAtCheckpoint() {
        const cp = this.activeCheckpoint;
        const y = 10 * TILE;

        const players = [this.player1];
        if (this.playerCount >= 2) players.push(this.player2);

        players.forEach((p, i) => {
            const x = cp ? cp.x : (i === 0 ? 3 * TILE : 4 * TILE);
            p.finished = false;
            p.hunger = HUNGER.MAX;
            p.hungerTimer = 0;
            p.respawn(x, y);
        });

        if (cp) {
            const popup = this.add.text(cp.x, cp.diamond.y - 12, 'RESPAWN', {
                fontSize: '7px',
                fontFamily: FONT,
                padding: FONT_PAD,
                color: '#f8b800',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0.5).setDepth(30);
            this.tweens.add({
                targets: popup,
                y: popup.y - 18,
                alpha: 0,
                duration: 900,
                onComplete: () => popup.destroy()
            });
        }
    }

    placeHiddenBlocks(levelData) {
        // Rows 6-9 are good heights for hidden blocks (above ground, reachable by jump)
        const candidates = [];
        for (let c = 10; c < LEVEL_COLS - 15; c++) {
            for (let r = 6; r <= 9; r++) {
                // Must be empty, and have empty space below (so player can hit from underneath)
                if (levelData[r][c] === TILES.EMPTY &&
                    levelData[r + 1][c] === TILES.EMPTY &&
                    levelData[r - 1][c] === TILES.EMPTY) {
                    candidates.push({ r, c });
                }
            }
        }

        // Shuffle and pick a few
        Phaser.Utils.Array.Shuffle(candidates);
        const count = Math.min(6, candidates.length);

        for (let i = 0; i < count; i++) {
            const { r, c } = candidates[i];
            const x = c * TILE + TILE / 2;
            const y = r * TILE + TILE / 2;

            const block = this.hiddenLayer.create(x, y, 'question_used');
            block.setAlpha(0); // invisible
            block.used = false;
            block.tileCol = c;
            block.tileRow = r;
        }
    }

    createCoins() {
        this.coins = this.physics.add.group({
            allowGravity: false
        });

        const coinData = LevelData.getCoins(this.level);
        coinData.forEach(cd => {
            const coin = new Coin(this, cd.col * TILE + TILE / 2, cd.row * TILE + TILE / 2);
            this.coins.add(coin);
        });
    }

    createEnemies() {
        this.goombas = this.physics.add.group();
        this.koopas = this.physics.add.group();
        this.shells = this.physics.add.group();

        const enemyData = LevelData.getEnemies(this.level);
        enemyData.forEach(ed => {
            const x = ed.col * TILE + TILE / 2;
            const y = ed.row * TILE + TILE / 2;
            if (ed.type === 'goomba') {
                const goomba = new Goomba(this, x, y);
                this.goombas.add(goomba);
            } else if (ed.type === 'koopa') {
                const koopa = new Koopa(this, x, y);
                this.koopas.add(koopa);
            }
        });

        // VERY many ground enemies: 1,000,000,000x the previous horde — tens of
        // quadrillions per level. That many cannot be stored, so they are generated
        // procedurally around the camera and recycled as you go.
        const lv = Math.max(1, Math.min(10, this.level || 1));
        this.hordeTotal = (300 + (lv - 1) * 25) * 100 * 1000000000; // 3e13 .. 5.25e13
        this.hordeSpawned = 0;
        this.hordeLive = [];
        this.maxHordeAlive = 700;
        this.hordeSurfaces = this.buildHordeSurfaces(lv);
    }

    // Standing surface row per column (first solid tile with headroom), or -1 for pits.
    buildHordeSurfaces(level) {
        const d = LevelData.getLevel(level || 1);
        const surfaces = new Array(LEVEL_COLS).fill(-1);
        const solid = (r, c) => {
            if (r < 0 || r >= LEVEL_ROWS || c < 0 || c >= LEVEL_COLS) return false;
            const t = d[r][c];
            return t === TILES.GROUND || t === TILES.GROUND_TOP || t === TILES.BRICK ||
                t === TILES.QUESTION || t === TILES.QUESTION_USED || t === TILES.PIPE_TL ||
                t === TILES.PIPE_TR || t === TILES.PIPE_BL || t === TILES.PIPE_BR;
        };
        for (let c = 0; c < LEVEL_COLS; c++) {
            for (let r = 2; r <= 12; r++) {
                if (solid(r, c) && !solid(r - 1, c) && !solid(r - 2, c)) {
                    surfaces[c] = r;
                    break;
                }
            }
        }
        return surfaces;
    }

    // Cheap deterministic 32-bit hash of a (possibly huge) spawn index.
    hordeHash(i) {
        const lo = (i % 4294967296) >>> 0;
        const hi = Math.floor(i / 4294967296) >>> 0;
        let h = (lo ^ Math.imul(hi, 0x9e3779b1)) >>> 0;
        h ^= h >>> 16;
        h = Math.imul(h, 0x85ebca6b) >>> 0;
        h ^= h >>> 13;
        h = Math.imul(h, 0xc2b2ae35) >>> 0;
        h ^= h >>> 16;
        return h >>> 0;
    }

    spawnHordeEnemy(p) {
        if (!p) return null;
        let enemy;
        if (p.type === 'goomba') {
            enemy = new Goomba(this, p.x, p.y);
            enemy.startDir = p.dir;
            this.goombas.add(enemy);
        } else {
            enemy = new Koopa(this, p.x, p.y);
            enemy.startDir = p.dir;
            enemy.setFlipX(p.dir > 0);
            this.koopas.add(enemy);
        }
        return enemy;
    }

    updateEnemyHorde() {
        if (!this.hordeTotal || !this.hordeSurfaces) return;
        const cam = this.cameras.main;
        const viewLeft = cam.worldView.x;
        const viewRight = viewLeft + cam.worldView.width;
        const maxAlive = this.maxHordeAlive;

        // Forget dead/removed horde enemies.
        if (this.hordeLive.length) {
            this.hordeLive = this.hordeLive.filter(e => e.active && e.scene);
        }
        // Recycle horde enemies that are far outside the camera window.
        const retireLeft = viewLeft - TILE * 7;
        const retireRight = viewRight + TILE * 12;
        for (let i = this.hordeLive.length - 1; i >= 0; i--) {
            const e = this.hordeLive[i];
            if (e.x < retireLeft || e.x > retireRight) {
                e.destroy();
                this.hordeLive.splice(i, 1);
            }
        }

        // Fill the camera window: positions cycle across the screen with a
        // golden-ratio sequence, so the horde is a uniform solid wall of enemies.
        const minX = 18 * TILE + TILE / 2; // keep the spawn area safe
        const spanLeft = Math.max(viewLeft - TILE * 2, minX);
        const spanRight = viewRight + TILE * 4;
        const spanWidth = Math.max(1, spanRight - spanLeft);
        const phantom = 0.6180339887498949;
        let spawnedThisFrame = 0;
        let attempts = 0;
        while (this.hordeLive.length < maxAlive &&
               this.hordeSpawned < this.hordeTotal &&
               spawnedThisFrame < 70 &&
               attempts < 140) {
            attempts++;
            const idx = this.hordeSpawned;
            this.hordeSpawned = idx + 1;
            const frac = (idx * phantom) % 1;
            const x = spanLeft + frac * spanWidth;
            // Don't materialise an enemy right on top of a player.
            if (this.player1 && this.player1.alive && Math.abs(x - this.player1.x) < 28) continue;
            if (this.playerCount >= 2 && this.player2 && this.player2.alive && Math.abs(x - this.player2.x) < 28) continue;
            const col = Phaser.Math.Clamp(Math.floor(x / TILE), 0, LEVEL_COLS - 1);
            const surfaceRow = this.hordeSurfaces[col];
            if (surfaceRow < 0) continue; // pit column: retry with the next index
            const h = this.hordeHash(idx);
            const type = (h & 0xff) < 158 ? 'goomba' : 'koopa';
            const dir = (h & 0x100) ? 1 : -1;
            const enemy = this.spawnHordeEnemy({ x, y: surfaceRow * TILE - TILE / 2, type, dir });
            if (enemy) {
                this.hordeLive.push(enemy);
                spawnedThisFrame++;
            }
        }
    }

    createPiranhaPlants() {
        this.piranhaPlants = [];
        const plantData = LevelData.getPiranhaPlants(this.level);
        plantData.forEach(pd => {
            const plant = new PiranhaPlant(this, pd.col, pd.topRow);
            this.piranhaPlants.push(plant);
            // Piranha plants stay tucked in while a player is near the pipe,
            // so hiding works in every pipe (even with a plant).
            const pipe = this.pipes.find(pp => Math.abs(pp.x - plant.pipeX) < 1);
            if (pipe) pipe.hasPiranha = true;
        });
    }

    createInvaders() {
        this.invaders = this.physics.add.group({ allowGravity: false });
        const invaderData = LevelData.getInvaders(this.level);
        invaderData.forEach(id => {
            const invader = new Invader(this, id.col * TILE + TILE / 2, id.row * TILE + TILE / 2);
            this.invaders.add(invader);
            // Re-set after group.add resets body
            invader.body.setAllowGravity(false);
        });

        // VERY many invaders: a dense, deterministic swarm over the whole level.
        this.buildInvaderSwarm(this.level).forEach(id => {
            const invader = new Invader(this, id.x, id.y, id.opts);
            this.invaders.add(invader);
            invader.body.setAllowGravity(false);
        });
    }

    buildInvaderSwarm(level) {
        const list = [];
        let seed = (0x1b873593 ^ ((level || 1) * 2654435761)) >>> 0;
        const rnd = () => {
            seed = (seed + 0x6d2b79f5) >>> 0;
            let t = seed;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        const lv = Math.max(1, Math.min(10, level || 1));
        const count = Math.round((300 + (lv - 1) * 25) / 16); // sixteenth of the old swarm: 19 .. 33
        const colMin = 3, colMax = 204;
        const tints = [0xffffff, 0xb8ffb8, 0x9dff9d, 0xfff0a0, 0xd0c8ff, 0xa0f0ff];
        for (let i = 0; i < count; i++) {
            const col = colMin + ((i + rnd()) / count) * (colMax - colMin);
            const row = 1.0 + rnd() * 5.2; // sky rows ~1..6
            const big = rnd() < 0.16;
            list.push({
                x: col * TILE + TILE / 2,
                y: row * TILE + TILE / 2,
                opts: {
                    dir: rnd() < 0.5 ? -1 : 1,
                    speed: 16 + rnd() * 36,
                    patrolHalf: 28 + rnd() * 64,
                    bobAmp: 4 + rnd() * 14,
                    bobSpeed: 0.0012 + rnd() * 0.0022,
                    bobPhase: rnd() * Math.PI * 2,
                    scale: big ? 1.5 : 1,
                    tint: tints[Math.floor(rnd() * tints.length)]
                }
            });
        }
        return list;
    }

    maxInvaderBombs() {
        const base = 3 + Math.floor((this.level || 1) / 4); // 3..5 bombs at once
        if (this.difficulty === 'easy') return Math.max(1, base - 2);
        if (this.difficulty === 'hard') return base + 2;
        return base;
    }

    findBossSpawnCol() {
        // Find solid ground near the middle of the level with headroom for the boss.
        for (let offset = 0; offset <= 60; offset++) {
            for (const c of [BOSS.SPAWN_COL + offset, BOSS.SPAWN_COL - offset]) {
                if (c < 20 || c > LEVEL_COLS - 25) continue;
                if (this.levelData[12][c] === TILES.GROUND_TOP &&
                    this.levelData[11][c] === TILES.EMPTY &&
                    this.levelData[10][c] === TILES.EMPTY &&
                    this.levelData[9][c] === TILES.EMPTY) {
                    return c;
                }
            }
        }
        return null;
    }

    createBoss() {
        this.boss = null;
        const col = this.findBossSpawnCol();
        const chance = this.level >= 10 ? 1 : BOSS.SPAWN_CHANCE;
        if (col !== null && Math.random() < chance) {
            const x = col * TILE + TILE / 2;
            const y = BOSS.SPAWN_ROW * TILE + TILE / 2;
            this.boss = new Boss(this, x, y);
        }
    }

    // --- Million-bullet alien barrage ----------------------------------------
    // Every alien volley fires 1,000,000 bullets. They are streamed as lightweight
    // pooled sprites (no physics bodies): up to stormMaxLive on screen at once.
    spawnInvaderBulletStorm(x, y) {
        this.stormRemaining = 1000000; // one million bullets per volley
        this.stormSourceX = x;
    }

    updateBulletStorm(delta) {
        if (!this.stormBullets) return;
        const dt = Math.min(delta || 16.67, 50) / 1000;
        const cam = this.cameras.main;
        const viewLeft = cam.worldView.x;
        const viewWidth = cam.worldView.width;

        // "Shoot" the volley: 6000 bullets per frame are counted (the whole million
        // drains in ~2.8 s), the visible ones fill the pool up to the live cap.
        if (this.stormRemaining > 0) {
            const emit = Math.min(this.stormRemaining, 6000);
            this.stormRemaining -= emit;
            this.stormEmitted += emit;
            let spawnBudget = Math.min(emit, Math.max(0, this.stormMaxLive - this.stormBullets.length));
            while (spawnBudget > 0) {
                spawnBudget--;
                const sx = viewLeft - 8 + Math.random() * (viewWidth + 16);
                let img = this.stormPool.pop();
                if (!img) {
                    img = this.add.image(sx, -10, 'invader_bomb_0').setDepth(8);
                }
                img.setVisible(true).setPosition(sx, -10);
                this.stormBullets.push({
                    x: sx,
                    y: -10,
                    vy: 450 + Math.random() * 280,
                    img
                });
            }
        }

        // Move, hit players, die on the ground / bottom.
        const p1 = this.player1;
        const p2 = this.playerCount >= 2 ? this.player2 : null;
        const p1Vuln = !!(p1 && p1.alive && !p1.isUntouchable());
        const p2Vuln = !!(p2 && p2.alive && !p2.isUntouchable());
        const p1x = p1 ? p1.x : 0, p1y = p1 ? p1.y : 0;
        const p2x = p2 ? p2.x : 0, p2y = p2 ? p2.y : 0;
        const surfaces = this.hordeSurfaces;
        const fallbackFloor = LEVEL_ROWS * TILE + 16;
        for (let i = this.stormBullets.length - 1; i >= 0; i--) {
            const b = this.stormBullets[i];
            b.y += b.vy * dt;
            const col = b.x < 0 ? 0 : (b.x >= LEVEL_COLS * TILE ? LEVEL_COLS - 1 : (b.x / TILE) | 0);
            const surf = surfaces ? surfaces[col] : 12;
            const floorY = surf > 0 ? surf * TILE + 4 : fallbackFloor;
            let dead = b.y >= floorY;
            if (!dead && p1Vuln && Math.abs(b.x - p1x) < 10 && Math.abs(b.y - p1y) < 13) {
                dead = true;
                p1.die();
                this.checkGameOver();
            }
            if (!dead && p2Vuln && Math.abs(b.x - p2x) < 10 && Math.abs(b.y - p2y) < 13) {
                dead = true;
                p2.die();
                this.checkGameOver();
            }
            if (dead) {
                b.img.setVisible(false);
                this.stormPool.push(b.img);
                const last = this.stormBullets.pop();
                if (i < this.stormBullets.length) this.stormBullets[i] = last;
            } else {
                b.img.setPosition(b.x, b.y);
            }
        }
    }

    spawnInvaderBomb(x, y) {
        const bomb = this.physics.add.sprite(x, y, 'invader_bomb_0');
        bomb.setSize(4, 8);
        bomb.setDepth(8);
        bomb.play('invader_bomb_flash');
        this.invaderBombs.add(bomb);
        // Set velocity AFTER adding to group (group.add resets body)
        bomb.body.setAllowGravity(false);
        bomb.setVelocityY(INVADER.BOMB_SPEED * this.difficultyBombSpeed());
    }

    spawnPlayerBullet(player) {
        const bullet = new PlayerBullet(this, player.x, player.y - 10);
        this.playerBullets.add(bullet);
        // Re-set velocity AFTER adding to group (group.add resets body)
        bullet.body.setAllowGravity(false);
        bullet.setVelocityY(-PLAYER.BULLET_SPEED);
    }

    createFlag() {
        this.flag = new Flag(this, 200);
    }

    createDecorations() {
        const decoData = LevelData.getDecorations(this.level);
        decoData.forEach(d => {
            const x = d.col * TILE;
            const y = d.row * TILE;
            const img = this.add.image(x, y, d.type).setOrigin(0, 1).setDepth(0);

            // Parallax for clouds
            if (d.type === 'cloud') {
                img.setScrollFactor(0.5);
            }
        });
    }

    setupCollisions() {
        const players = [this.player1, this.player2];

        players.forEach(player => {
            // Ground collisions
            this.physics.add.collider(player, this.groundLayer);
            this.physics.add.collider(player, this.pipeLayer);

            // Brick collision with hit detection
            this.physics.add.collider(player, this.brickLayer, (p, brick) => {
                this.hitBrick(p, brick);
            });

            // ? block collision with hit detection
            this.physics.add.collider(player, this.questionLayer, (p, qblock) => {
                this.hitQuestionBlock(p, qblock);
            });

            // Coin collection
            this.physics.add.overlap(player, this.coins, (p, coin) => {
                if (p.hiddenInPipe) return;
                this.collectCoin(coin);
            });

            // Goomba collision
            this.physics.add.collider(player, this.goombas, (p, goomba) => {
                this.playerEnemyCollision(p, goomba);
            });

            // Koopa collision
            this.physics.add.collider(player, this.koopas, (p, koopa) => {
                this.playerKoopaCollision(p, koopa);
            });

            // Shell collision
            this.physics.add.collider(player, this.shells, (p, shell) => {
                this.playerShellCollision(p, shell);
            });

            // Piranha Plant collision
            this.piranhaPlants.forEach(plant => {
                this.physics.add.overlap(player, plant, (p, pl) => {
                    this.playerPiranhaCollision(p, pl);
                });
            });

            // Hidden block collision
            this.physics.add.collider(player, this.hiddenLayer, (p, block) => {
                this.hitHiddenBlock(p, block);
            });

            // Invader bomb hits player
            this.physics.add.overlap(player, this.invaderBombs, (p, bomb) => {
                if (p.isUntouchable()) return;
                bomb.destroy();
                p.die();
                this.checkGameOver();
            });

            // Player vs invader: stomp from above = kill, else die
            this.physics.add.overlap(player, this.invaders, (p, inv) => {
                if (p.isUntouchable() || !inv.alive) return;
                if (p.hasFire) {
                    inv.die();
                    this.addScore(SCORE.INVADER);
                    this.showScorePopup(inv.x, inv.y, SCORE.INVADER);
                    return;
                }
                if (p.body.velocity.y > 0 && p.body.bottom <= inv.body.top + 8) {
                    inv.die();
                    p.bounce();
                    this.addScore(SCORE.INVADER);
                    this.showScorePopup(inv.x, inv.y, SCORE.INVADER);
                } else {
                    p.die();
                    this.checkGameOver();
                }
            });

            // Flag overlap
            this.physics.add.overlap(player, this.flag.parts, (p) => {
                if (p.hiddenInPipe) return;
                this.reachFlag(p);
            });
        });

        // Enemy collisions with ground
        this.physics.add.collider(this.goombas, this.groundLayer);
        this.physics.add.collider(this.goombas, this.brickLayer);
        this.physics.add.collider(this.goombas, this.pipeLayer);
        this.physics.add.collider(this.goombas, this.questionLayer);

        this.physics.add.collider(this.koopas, this.groundLayer);
        this.physics.add.collider(this.koopas, this.brickLayer);
        this.physics.add.collider(this.koopas, this.pipeLayer);
        this.physics.add.collider(this.koopas, this.questionLayer);

        this.physics.add.collider(this.shells, this.groundLayer);
        this.physics.add.collider(this.shells, this.brickLayer);
        this.physics.add.collider(this.shells, this.pipeLayer);
        this.physics.add.collider(this.shells, this.questionLayer);

        // Shell kills enemies
        this.physics.add.collider(this.shells, this.goombas, (shell, goomba) => {
            if (Math.abs(shell.body.velocity.x) > 10) {
                goomba.stomped();
                this.addScore(SCORE.GOOMBA);
            }
        });

        this.physics.add.collider(this.shells, this.koopas, (shell, koopa) => {
            if (Math.abs(shell.body.velocity.x) > 10) {
                koopa.destroy();
                this.addScore(SCORE.KOOPA);
            }
        });

        // Bombs hit ground/blocks -> destroy bomb
        this.physics.add.collider(this.invaderBombs, this.groundLayer, (bomb) => { bomb.destroy(); });
        this.physics.add.collider(this.invaderBombs, this.brickLayer, (bomb) => { bomb.destroy(); });
        this.physics.add.collider(this.invaderBombs, this.pipeLayer, (bomb) => { bomb.destroy(); });
        this.physics.add.collider(this.invaderBombs, this.questionLayer, (bomb) => { bomb.destroy(); });

        // Bombs kill goombas/koopas
        this.physics.add.overlap(this.invaderBombs, this.goombas, (bomb, goomba) => {
            if (goomba.alive) {
                goomba.stomped();
                bomb.destroy();
            }
        });
        this.physics.add.overlap(this.invaderBombs, this.koopas, (bomb, koopa) => {
            if (koopa.active) {
                koopa.destroy();
                bomb.destroy();
            }
        });

        // Player bullets hit invaders
        this.physics.add.overlap(this.playerBullets, this.invaders, (bullet, inv) => {
            if (!inv.alive) return;
            inv.die();
            bullet.destroy();
            this.addScore(SCORE.INVADER);
            this.showScorePopup(inv.x, inv.y, SCORE.INVADER);
        });

        // Player bullets hit bombs
        this.physics.add.overlap(this.playerBullets, this.invaderBombs, (bullet, bomb) => {
            const bx = bomb.x, by = bomb.y;
            bullet.destroy();
            bomb.destroy();
            this.addScore(SCORE.BOMB_DESTROY);
            this.showScorePopup(bx, by, SCORE.BOMB_DESTROY);
        });

        // Player bullets hit tiles -> destroy bullet
        this.physics.add.collider(this.playerBullets, this.groundLayer, (bullet) => { bullet.destroy(); });
        this.physics.add.collider(this.playerBullets, this.brickLayer, (bullet) => { bullet.destroy(); });
        this.physics.add.collider(this.playerBullets, this.pipeLayer, (bullet) => { bullet.destroy(); });
        this.physics.add.collider(this.playerBullets, this.questionLayer, (bullet) => { bullet.destroy(); });

        // Boss collisions
        if (this.boss) {
            // Boss walks on terrain
            this.physics.add.collider(this.boss, this.groundLayer);
            this.physics.add.collider(this.boss, this.brickLayer);
            this.physics.add.collider(this.boss, this.pipeLayer);
            this.physics.add.collider(this.boss, this.questionLayer);

            // Boss vs Players
            players.forEach(player => {
                this.physics.add.overlap(player, this.boss, (p, boss) => {
                    if (p.isUntouchable() || !boss.alive) return;
                    if (p.hasFire) {
                        boss.takeHit();
                    } else {
                        p.die();
                        this.checkGameOver();
                    }
                });
            });

            // Boss kills goombas
            this.physics.add.overlap(this.boss, this.goombas, (boss, goomba) => {
                if (!boss.alive || !goomba.alive) return;
                goomba.stomped();
            });

            // Boss kills koopas
            this.physics.add.overlap(this.boss, this.koopas, (boss, koopa) => {
                if (!boss.alive || !koopa.active) return;
                koopa.destroy();
            });

            // Boss kills invaders
            this.physics.add.overlap(this.boss, this.invaders, (boss, inv) => {
                if (!boss.alive || !inv.alive) return;
                inv.die();
            });

            // Boss destroys shells
            this.physics.add.overlap(this.boss, this.shells, (boss, shell) => {
                if (!boss.alive) return;
                shell.destroy();
            });

        }
    }

    hitBrick(player, brick) {
        // Hit from below: player's center is below brick's center and head is touching
        if (player.body.blocked.up && player.y > brick.y) {
            this.brickBreakEffect(brick.x, brick.y);
            brick.destroy();
        }
    }

    hitQuestionBlock(player, qblock) {
        if (qblock.used) return;
        if (player.body.blocked.up && player.y > qblock.y) {
            qblock.used = true;
            qblock.setTexture('question_used');
            this.levelData[qblock.tileRow][qblock.tileCol] = TILES.QUESTION_USED;

            // Bounce animation
            this.tweens.add({
                targets: qblock,
                y: qblock.y - 4,
                duration: 80,
                yoyo: true,
                onComplete: () => {
                    qblock.refreshBody();
                }
            });

            // Random chance to spawn mushroom instead of coin
            if (Math.random() < MUSHROOM_CHANCE) {
                this.spawnMushroom(qblock.x, qblock.y - TILE);
            } else {
                this.spawnBlockCoin(qblock.x, qblock.y - TILE);
            }
        }
    }

    hitHiddenBlock(player, block) {
        if (block.used) return;
        if (player.body.blocked.up && player.y > block.y) {
            block.used = true;
            block.setAlpha(1);

            // Bounce animation
            this.tweens.add({
                targets: block,
                y: block.y - 4,
                duration: 80,
                yoyo: true,
                onComplete: () => {
                    block.refreshBody();
                }
            });

            this.spawnBlockCoin(block.x, block.y - TILE);
        }
    }

    spawnBlockCoin(x, y) {
        const coin = this.add.image(x, y, 'coin_0').setDepth(15);
        this.tweens.add({
            targets: coin,
            y: y - 32,
            alpha: 0,
            duration: 400,
            onComplete: () => {
                coin.destroy();
            }
        });
        this.addScore(SCORE.COIN);
        this.coinCount++;
    }

    spawnMushroom(x, y) {
        const isRed = Math.random() < 0.5;
        const key = isRed ? 'mushroom_red' : 'mushroom_blue';
        const mush = this.physics.add.image(x, y, key);
        mush.setDepth(5);
        mush.setSize(14, 14);
        mush.mushroomType = isRed ? 'fire' : 'lowgrav';
        mush.body.setAllowGravity(true);
        mush.setVelocityX(40);
        mush.setBounce(0.2);
        this.mushrooms.add(mush);

        // Collide with terrain
        this.physics.add.collider(mush, this.groundLayer);
        this.physics.add.collider(mush, this.brickLayer);
        this.physics.add.collider(mush, this.pipeLayer);
        this.physics.add.collider(mush, this.questionLayer);

        // Pop-up effect
        this.tweens.add({
            targets: mush,
            y: y - 12,
            duration: 200,
            ease: 'Back.easeOut'
        });

        // Overlap with players
        [this.player1, this.player2].forEach(player => {
            this.physics.add.overlap(player, mush, (p, m) => {
                this.collectMushroom(p, m);
            });
        });
    }

    collectMushroom(player, mush) {
        if (!mush.active || !player.alive || player.hiddenInPipe) return;
        mush.destroy();
        this.addScore(SCORE.MUSHROOM);

        if (mush.mushroomType === 'fire') {
            player.applyFire();
        } else {
            player.applyLowGrav();
        }

        // Score popup
        const popup = this.add.text(player.x, player.y - 12, String(SCORE.MUSHROOM), {
            fontSize: '7px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#fcfcfc'
        }).setOrigin(0.5).setDepth(20);
        this.tweens.add({
            targets: popup,
            y: popup.y - 20,
            alpha: 0,
            duration: 600,
            onComplete: () => popup.destroy()
        });
    }

    placeBlock(player) {
        if (!player.alive) return;
        // Place block in the direction player is facing, at feet level
        const dir = player.flipX ? -1 : 1;
        const col = Math.floor((player.x + dir * TILE) / TILE);
        const row = Math.floor(player.y / TILE);

        // Bounds check
        if (col < 0 || col >= LEVEL_COLS || row < 0 || row >= LEVEL_ROWS) return;

        // Only place in empty space
        if (this.levelData[row][col] !== TILES.EMPTY) return;

        // Update level data
        this.levelData[row][col] = TILES.BRICK;

        // Create the brick sprite
        const x = col * TILE + TILE / 2;
        const y2 = row * TILE + TILE / 2;
        const brick = this.brickLayer.create(x, y2, 'brick');
        brick.tileCol = col;
        brick.tileRow = row;
        brick.refreshBody();
    }

    removeBlock(player) {
        if (!player.alive) return;
        // Remove block in the direction player is facing, at feet level
        const dir = player.flipX ? -1 : 1;
        const col = Math.floor((player.x + dir * TILE) / TILE);
        const row = Math.floor(player.y / TILE);

        if (col < 0 || col >= LEVEL_COLS || row < 0 || row >= LEVEL_ROWS) return;

        const tile = this.levelData[row][col];
        // Can only remove bricks and used question blocks
        if (tile !== TILES.BRICK && tile !== TILES.QUESTION_USED) return;

        this.levelData[row][col] = TILES.EMPTY;

        // Find and destroy the matching sprite
        const targetX = col * TILE + TILE / 2;
        const targetY = row * TILE + TILE / 2;

        const layers = [this.brickLayer, this.questionLayer];
        for (const layer of layers) {
            const children = layer.getChildren();
            for (let i = children.length - 1; i >= 0; i--) {
                const child = children[i];
                if (child.tileCol === col && child.tileRow === row) {
                    this.brickBreakEffect(child.x, child.y);
                    child.destroy();
                    return;
                }
            }
        }
    }

    // A shot/stomped/burned alien drops food; it pops out and falls down to the ground.
    spawnInvaderFood(x, y) {
        this.spawnFood(x, Math.max(24, y), { pop: 60, spread: 22 });
    }

    spawnFood(x, y, opts = {}) {
        const food = this.physics.add.image(x, y - 8, 'food');
        food.setDepth(5);
        food.setSize(14, 8);
        food.body.setAllowGravity(true);
        food.setBounce(0.3);
        this.foodItems.add(food);

        // Pop up
        const pop = opts.pop !== undefined ? opts.pop : 120;
        const spread = opts.spread !== undefined ? opts.spread : 30;
        food.setVelocityY(-pop);
        food.setVelocityX(Phaser.Math.Between(-spread, spread));

        // Collide with terrain
        this.physics.add.collider(food, this.groundLayer);
        this.physics.add.collider(food, this.brickLayer);
        this.physics.add.collider(food, this.pipeLayer);
        this.physics.add.collider(food, this.questionLayer);

        // Overlap with players
        [this.player1, this.player2].forEach(player => {
            this.physics.add.overlap(player, food, (p, f) => {
                if (!f.active || !p.alive || p.hiddenInPipe) return;
                p.feed(HUNGER.GOOMBA_FOOD);
                f.destroy();
                // Popup
                const popup = this.add.text(p.x, p.y - 12, '+' + HUNGER.GOOMBA_FOOD, {
                    fontSize: '7px',
                    fontFamily: FONT, padding: FONT_PAD,
                    color: '#00ff00'
                }).setOrigin(0.5).setDepth(20);
                this.tweens.add({
                    targets: popup,
                    y: popup.y - 16,
                    alpha: 0,
                    duration: 500,
                    onComplete: () => popup.destroy()
                });
            });
        });

        // Despawn after 10 seconds
        this.time.delayedCall(10000, () => {
            if (food.active) food.destroy();
        });
    }

    brickBreakEffect(x, y) {
        for (let i = 0; i < 4; i++) {
            const piece = this.add.rectangle(
                x + (i % 2 === 0 ? -4 : 4),
                y + (i < 2 ? -4 : 4),
                4, 4, COLORS.BRICK
            ).setDepth(15);

            this.tweens.add({
                targets: piece,
                x: piece.x + (i % 2 === 0 ? -20 : 20),
                y: piece.y + (i < 2 ? -30 : 10),
                angle: Phaser.Math.Between(-360, 360),
                alpha: 0,
                duration: 500,
                onComplete: () => piece.destroy()
            });
        }
    }

    collectCoin(coin) {
        if (!coin.active) return;
        coin.collect();
        this.addScore(SCORE.COIN);
        this.coinCount++;
    }

    playerEnemyCollision(player, goomba) {
        if (player.isUntouchable()) return;
        if (!goomba.alive) return;

        // Fire power-up: kill on any touch
        if (player.hasFire) {
            this.spawnFood(goomba.x, goomba.y);
            goomba.stomped();
            this.addScore(SCORE.GOOMBA);
            return;
        }

        // Stomp check
        if (player.body.velocity.y > 0 && player.body.bottom <= goomba.body.top + 8) {
            this.spawnFood(goomba.x, goomba.y);
            goomba.stomped();
            player.bounce();
            this.addScore(SCORE.GOOMBA);
        } else {
            player.die();
            this.checkGameOver();
        }
    }

    playerKoopaCollision(player, koopa) {
        if (player.isUntouchable()) return;
        if (!koopa.active) return;

        // Fire power-up: kill on any touch
        if (player.hasFire) {
            this.addScore(SCORE.KOOPA);
            koopa.destroy();
            return;
        }

        if (player.body.velocity.y > 0 && player.body.bottom <= koopa.body.top + 8) {
            player.bounce();
            this.addScore(SCORE.KOOPA);
            // Convert to shell
            const shell = this.createShell(koopa.x, koopa.y);
            koopa.destroy();
        } else {
            player.die();
            this.checkGameOver();
        }
    }

    createShell(x, y) {
        const shell = this.physics.add.image(x, y, 'koopa_2');
        shell.setSize(14, 12);
        shell.body.setAllowGravity(true);
        shell.moving = false;
        this.shells.add(shell);

        // Re-add colliders for the new shell
        this.physics.add.collider(shell, this.groundLayer);
        this.physics.add.collider(shell, this.brickLayer);
        this.physics.add.collider(shell, this.pipeLayer);

        return shell;
    }

    playerShellCollision(player, shell) {
        if (player.isUntouchable()) return;

        if (!shell.moving || player.hasFire) {
            // Kick the shell (or fire player always kicks)
            const dir = player.x < shell.x ? 1 : -1;
            shell.setVelocityX(dir * ENEMY.SHELL_SPEED);
            shell.moving = true;
        } else {
            // Moving shell hurts
            if (player.body.velocity.y > 0 && player.body.bottom <= shell.body.top + 8) {
                shell.setVelocityX(0);
                shell.moving = false;
                player.bounce();
            } else {
                player.die();
                this.checkGameOver();
            }
        }
    }

    screenGlitch() {
        const cam = this.cameras.main;

        // Rapid color flash
        cam.flash(150, 255, 0, 0, true);

        // Shake
        cam.shake(400, 0.02, true);

        // Glitch slices — horizontal offset bars
        const slices = [];
        for (let i = 0; i < 8; i++) {
            const yy = Phaser.Math.Between(0, GAME_HEIGHT);
            const h = Phaser.Math.Between(4, 20);
            const slice = this.add.rectangle(
                GAME_WIDTH / 2 + Phaser.Math.Between(-30, 30),
                yy, GAME_WIDTH, h,
                Phaser.Math.RND.pick([0xff0000, 0x00ff00, 0x0000ff, 0xffffff])
            ).setAlpha(0.6).setDepth(100).setScrollFactor(0);
            slices.push(slice);
        }

        // Horizontal offset jitter
        let jitterCount = 0;
        const jitterEvent = this.time.addEvent({
            delay: 50,
            repeat: 7,
            callback: () => {
                cam.setScroll(
                    cam.scrollX + Phaser.Math.Between(-3, 3),
                    cam.scrollY + Phaser.Math.Between(-1, 1)
                );
                // Shift slices
                slices.forEach(s => {
                    if (s.active) s.x += Phaser.Math.Between(-20, 20);
                });
            }
        });

        // Clean up
        this.time.delayedCall(500, () => {
            slices.forEach(s => { if (s.active) s.destroy(); });
        });
    }

    playerPiranhaCollision(player, plant) {
        if (player.isUntouchable()) return;
        if (!plant.active) return;
        if (plant.state === 'hidden') return;

        // Fire power-up kills piranha
        if (player.hasFire) {
            plant.disableBody(true, true);
            this.addScore(SCORE.GOOMBA);
            return;
        }

        player.die();
        this.checkGameOver();
    }

    reachFlag(player) {
        if (player.finished || !player.alive || player.hiddenInPipe) return;

        // Score based on grab height (higher = more points)
        const grabY = player.y;
        const topY = this.flag.topY;
        const bottomY = this.flag.bottomY;
        const ratio = 1 - Phaser.Math.Clamp((grabY - topY) / (bottomY - topY), 0, 1);
        // 100 at bottom, 5000 at top
        const flagScore = Math.round(100 + ratio * 4900);
        this.addScore(flagScore);

        // Show score popup
        const popup = this.add.text(player.x, player.y - 8, String(flagScore), {
            fontSize: '7px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#fcfcfc'
        }).setOrigin(0.5).setDepth(20);
        this.tweens.add({
            targets: popup,
            y: popup.y - 24,
            alpha: 0,
            duration: 800,
            onComplete: () => popup.destroy()
        });

        // Slide banner down (only once, on first player contact)
        if (!this.flagBannerDropped) {
            this.flagBannerDropped = true;
            const slideTime = (bottomY - Math.max(grabY, topY)) * 6;
            this.flag.slideBannerDown(Math.max(slideTime, 200));
        }

        // NES-style flag slide sequence
        player.startFlagSlide(this.flag.poleX, topY, bottomY, () => {
            this.checkLevelComplete();
        });
    }

    checkLevelComplete() {
        const p1Done = this.player1.finished || !this.player1.alive;
        const p2Done = this.playerCount === 1 ? true : (this.player2.finished || !this.player2.alive);

        if (p1Done && p2Done && !this.levelComplete) {
            this.levelComplete = true;
            this.time.delayedCall(1000, () => {
                this.scene.stop('HUDScene');
                if (this.level < TOTAL_LEVELS) {
                    this.scene.start('GameScene', {
                        playerCount: this.playerCount,
                        noHunger: this.noHunger,
                        difficulty: this.difficulty,
                        level: this.level + 1,
                        score: this.score,
                        coins: this.coinCount,
                        flipWorld: this.flipWorld
                    });
                } else {
                    Storage.clearSave();
                    this.scene.start('GameOverScene', {
                        win: true,
                        score: this.score,
                        coins: this.coinCount,
                        playerCount: this.playerCount,
                        noHunger: this.noHunger,
                        difficulty: this.difficulty,
                        level: this.level,
                        flipWorld: this.flipWorld
                    });
                }
            });
        }
    }

    addScore(amount) {
        this.score += amount;
    }

    showScorePopup(x, y, amount) {
        const popup = this.add.text(x, y - 8, String(amount), {
            fontSize: '7px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#fcfcfc'
        }).setOrigin(0.5).setDepth(20);
        this.tweens.add({
            targets: popup,
            y: popup.y - 20,
            alpha: 0,
            duration: 600,
            onComplete: () => popup.destroy()
        });
    }

    tickTimer() {
        // Infinite timer: time never runs out in 2D mode.
        if (this.infiniteTimer) return;
        if (this.gameOver || this.levelComplete) return;
        this.gameTimer--;
        if (this.gameTimer <= 0) {
            this.player1.die();
            if (this.playerCount >= 2) this.player2.die();
            this.triggerGameOver();
        }
    }

    checkGameOver() {
        if (this.gameOver || this.levelComplete) return;
        const p1Dead = !this.player1.alive;
        const p2Dead = !this.player2.alive;

        if (this.playerCount === 1) {
            // Single player — respawn from the last checkpoint
            if (p1Dead) {
                this.scheduleCheckpointRespawn();
            }
        } else {
            if (p1Dead && p2Dead) {
                // Both down — restart from the last checkpoint together
                this.scheduleCheckpointRespawn();
            } else if (p1Dead && this.player2.alive) {
                this.time.delayedCall(PLAYER.RESPAWN_DELAY, () => {
                    if (this.player2.alive && !this.player1.alive && !this.gameOver && !this.levelComplete) {
                        this.player1.respawn(this.player2.x - 16, this.player2.y);
                    }
                });
            } else if (p2Dead && this.player1.alive) {
                this.time.delayedCall(PLAYER.RESPAWN_DELAY, () => {
                    if (this.player1.alive && !this.player2.alive && !this.gameOver && !this.levelComplete) {
                        this.player2.respawn(this.player1.x + 16, this.player1.y);
                    }
                });
            }
        }
    }

    triggerGameOver() {
        if (this.gameOver) return;
        this.gameOver = true;
        this.time.delayedCall(2000, () => {
            this.scene.stop('HUDScene');
            this.scene.start('GameOverScene', {
                win: false,
                score: this.score,
                coins: this.coinCount,
                playerCount: this.playerCount,
                noHunger: this.noHunger,
                level: this.level,
                flipWorld: this.flipWorld
            });
        });
    }

    // --- Pipe hiding ---------------------------------------------------------
    makePipeHint(label) {
        return this.add.text(0, 0, label, {
            fontSize: '6px',
            fontFamily: FONT,
            padding: FONT_PAD,
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5, 1).setDepth(25).setVisible(false);
    }

    findHidePipe(player) {
        if (!this.pipes) return null;
        const feetY = player.body.bottom;
        for (const pipe of this.pipes) {
            // A pipe is two tiles wide (center x ± TILE). Accept any stand that
            // overlaps the pipe top, including perched on its left/right edge.
            if (player.body.right <= pipe.x - TILE || player.body.left >= pipe.x + TILE) continue;
            if (Math.abs(feetY - pipe.topY) > 3) continue;
            return pipe;
        }
        return null;
    }

    updatePipeHide(player, input, delta, hintIndex) {
        if (!player) return;
        if (player.pipeInvuln > 0) player.pipeInvuln = Math.max(0, player.pipeInvuln - delta);
        const hint = this.pipeHints ? this.pipeHints[hintIndex] : null;
        if (!player.alive || player.finished) {
            if (player.hiddenInPipe) this.cleanupPipeHide(player);
            if (hint) hint.setVisible(false);
            return;
        }
        if (player.hiddenInPipe) {
            if (hint) hint.setVisible(false);
            const h = player.hiddenInPipe;
            h.elapsed += delta;
            const remain = Math.max(0, h.duration - h.elapsed);
            const frac = remain / h.duration;
            if (h.bar && h.bar.active) {
                h.bar.setDisplaySize(Math.max(0.01, 26 * frac), 3);
                h.bar.setFillStyle(frac > 0.35 ? 0x50d848 : 0xff5030);
            }
            if (input.upJustDown || h.elapsed >= h.duration) {
                this.exitPipe(player, h.elapsed >= h.duration);
            }
            return;
        }
        const pipe = player.body.blocked.down ? this.findHidePipe(player) : null;
        if (hint) {
            if (pipe) hint.setPosition(pipe.x, pipe.topY - 4).setVisible(true);
            else hint.setVisible(false);
        }
        if (pipe && input.downJustDown) {
            this.enterPipe(player, pipe);
            if (hint) hint.setVisible(false);
        }
    }

    enterPipe(player, pipe) {
        if (!player.enterPipe(pipe)) return;
        const h = player.hiddenInPipe;
        const y = pipe.topY - 18;
        h.barBg = this.add.rectangle(pipe.x, y, 28, 5, 0x222222).setDepth(25);
        h.bar = this.add.rectangle(pipe.x - 13, y, 26, 3, 0x50d848).setOrigin(0, 0.5).setDepth(26);
        this.pipePuff(pipe.x, pipe.topY);
    }

    exitPipe(player, timedOut) {
        const h = player.hiddenInPipe;
        if (!h) return;
        const pipe = h.pipe;
        if (h.bar && h.bar.active) h.bar.destroy();
        if (h.barBg && h.barBg.active) h.barBg.destroy();
        player.exitPipe();
        player.pipeInvuln = 500;
        this.pipePuff(pipe.x, pipe.topY);
        if (timedOut) {
            const popup = this.add.text(pipe.x, pipe.topY - 22, 'POP!', {
                fontSize: '7px',
                fontFamily: FONT,
                padding: FONT_PAD,
                color: '#f8b800',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0.5).setDepth(30);
            this.tweens.add({
                targets: popup,
                y: popup.y - 14,
                alpha: 0,
                duration: 600,
                onComplete: () => popup.destroy()
            });
        }
    }

    cleanupPipeHide(player) {
        const h = player.hiddenInPipe;
        if (!h) return;
        if (h.bar && h.bar.active) h.bar.destroy();
        if (h.barBg && h.barBg.active) h.barBg.destroy();
        player.hiddenInPipe = null;
        player.setVisible(true);
        player.body.checkCollision.none = false;
        player.body.setAllowGravity(true);
    }

    pipePuff(x, y) {
        for (let i = 0; i < 5; i++) {
            const puff = this.add.rectangle(
                x + (i - 2) * 4,
                y - 4,
                3, 3,
                i % 2 ? 0x50d848 : 0xfcfcfc
            ).setDepth(25);
            this.tweens.add({
                targets: puff,
                x: puff.x + (i - 2) * 5,
                y: y - 18 - (i % 2) * 4,
                alpha: 0,
                duration: 320,
                onComplete: () => puff.destroy()
            });
        }
    }

    update(time, delta) {
        if (this.gameOver || this.levelComplete) return;

        // Hidden world rotation animation
        this.updateWorldRotation(delta);

        // Input handling
        const swapHorizontal = this.shouldSwapHorizontal();
        const p1Input = this.inputManager.getP1();
        if (swapHorizontal) {
            // World is mirrored horizontally: swap left/right so movement matches
            // what the player sees on screen.
            const l = p1Input.left;
            p1Input.left = p1Input.right;
            p1Input.right = l;
        }
        const p1WasHidden = !!this.player1.hiddenInPipe;
        this.updatePipeHide(this.player1, p1Input, delta, 0);
        // Pressing up inside a pipe climbs out and must not fire a shot.
        if (p1WasHidden) p1Input.shootJustDown = false;
        this.player1.handleInput(p1Input);
        if (this.playerCount >= 2) {
            const p2Input = this.inputManager.getP2();
            if (swapHorizontal) {
                const l = p2Input.left;
                p2Input.left = p2Input.right;
                p2Input.right = l;
            }
            const p2WasHidden = !!this.player2.hiddenInPipe;
            this.updatePipeHide(this.player2, p2Input, delta, 1);
            if (p2WasHidden) p2Input.shootJustDown = false;
            this.player2.handleInput(p2Input);
        }

        // Hunger (paused while hidden inside a pipe; drained at the difficulty rate)
        if (!this.noHunger) {
            const hungerDelta = delta * this.difficultyHunger();
            if (!this.player1.hiddenInPipe) this.player1.updateHunger(hungerDelta);
            if (this.playerCount >= 2 && !this.player2.hiddenInPipe) {
                this.player2.updateHunger(hungerDelta);
            }
        }

        // Checkpoints
        this.checkCheckpoints();

        // Camera
        this.cameraManager.update();

        // Check falling off screen
        if (this.player1.alive && this.player1.y > LEVEL_ROWS * TILE + 16) {
            this.player1.alive = false;
            this.player1.setVisible(false);
            this.screenGlitch();
            this.checkGameOver();
        }
        if (this.player2.alive && this.player2.y > LEVEL_ROWS * TILE + 16) {
            this.player2.alive = false;
            this.player2.setVisible(false);
            this.screenGlitch();
            this.checkGameOver();
        }

        // Update boss
        if (this.boss && this.boss.active) {
            this.boss.update();
            // Cleanup if fell off screen
            if (this.boss.y > LEVEL_ROWS * TILE + 48) {
                this.boss.alive = false;
                this.boss.destroy();
                this.boss = null;
            }
        }

        // Stream the huge enemy horde around the camera
        this.updateEnemyHorde();

        // Update enemies
        this.goombas.getChildren().forEach(g => {
            if (g.update) g.update();
        });
        this.koopas.getChildren().forEach(k => {
            if (k.update) k.update();
        });

        // Update piranha plants (filter out destroyed ones)
        this.piranhaPlants = this.piranhaPlants.filter(p => p.active);
        const alivePlayers = [this.player1, this.player2];
        this.piranhaPlants.forEach(p => p.update(alivePlayers));

        // Fire effect particles
        [this.player1, this.player2].forEach(p => {
            if (p.alive && p.hasFire && !p.hiddenInPipe) {
                p.fireParticleTimer += delta;
                if (p.fireParticleTimer > 120) {
                    p.fireParticleTimer = 0;
                    const spark = this.add.rectangle(
                        p.x + Phaser.Math.Between(-6, 6),
                        p.y + Phaser.Math.Between(-8, 4),
                        2, 2,
                        Phaser.Math.RND.pick([0xff6600, 0xff0000, 0xffcc00])
                    ).setDepth(11);
                    this.tweens.add({
                        targets: spark,
                        y: spark.y - 10,
                        alpha: 0,
                        duration: 300,
                        onComplete: () => spark.destroy()
                    });
                }
            }
        });

        // Update invaders
        this.invaders.getChildren().forEach(inv => {
            if (inv.update) inv.update();
        });

        // Million-bullet alien barrage
        this.updateBulletStorm(delta);

        // Update player bullets
        this.playerBullets.getChildren().forEach(b => {
            if (b.update) b.update();
        });

        // Remove off-screen shells and mushrooms
        this.shells.getChildren().forEach(s => {
            if (s.y > LEVEL_ROWS * TILE + 32) s.destroy();
        });
        this.mushrooms.getChildren().forEach(m => {
            if (m.y > LEVEL_ROWS * TILE + 32) m.destroy();
        });
        this.foodItems.getChildren().forEach(f => {
            if (f.y > LEVEL_ROWS * TILE + 32) f.destroy();
        });

        // Remove off-screen bombs and bullets
        this.invaderBombs.getChildren().forEach(b => {
            if (b.y > LEVEL_ROWS * TILE + 32) b.destroy();
        });

        // Animate ? blocks
        this.qAnimTimer += delta;
        if (this.qAnimTimer > 400) {
            this.qAnimTimer = 0;
            this.qAnimFrame = (this.qAnimFrame + 1) % 4;
            this.questionLayer.getChildren().forEach(q => {
                if (!q.used) {
                    q.setTexture('question_' + this.qAnimFrame);
                }
            });
        }
    }
}
