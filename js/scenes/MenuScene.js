class MenuScene extends Phaser.Scene {
    constructor() {
        super('MenuScene');
    }

    create() {
        const cx = GAME_WIDTH / 2;
        const cy = GAME_HEIGHT / 2;
        this.selected = 0; // 0 = 1 player, 1 = 2 players
        this.menuPipeX = 620;

        // Animated background — scrolling ground
        this.bgTiles = [];
        for (let i = 0; i < 60; i++) {
            const t = this.add.image(i * 16, GAME_HEIGHT - 32, 'ground_top').setOrigin(0, 0).setScale(2);
            this.bgTiles.push(t);
            const t2 = this.add.image(i * 16, GAME_HEIGHT - 16, 'ground').setOrigin(0, 0).setScale(2);
            this.bgTiles.push(t2);
        }

        // Clouds drifting
        for (let i = 0; i < 5; i++) {
            const cloud = this.add.image(
                Phaser.Math.Between(0, GAME_WIDTH),
                Phaser.Math.Between(40, 160),
                'cloud'
            ).setScale(2).setAlpha(0.7);
            this.tweens.add({
                targets: cloud,
                x: cloud.x + 300,
                duration: Phaser.Math.Between(8000, 15000),
                repeat: -1,
                onRepeat: () => { cloud.x = -100; }
            });
        }

        // Day/night cycle
        this.nightOverlay = this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0a0a30).setDepth(0).setAlpha(0);
        this.isNight = false;

        // Stars (hidden during day)
        this.stars = [];
        for (let i = 0; i < 30; i++) {
            const star = this.add.rectangle(
                Phaser.Math.Between(10, GAME_WIDTH - 10),
                Phaser.Math.Between(10, GAME_HEIGHT - 80),
                2, 2, 0xfcfcfc
            ).setDepth(0).setAlpha(0);
            this.stars.push(star);
            // Twinkle
            this.tweens.add({
                targets: star,
                alpha: { from: 0, to: 0 },
                duration: Phaser.Math.Between(600, 1200),
                yoyo: true,
                repeat: -1,
                delay: Phaser.Math.Between(0, 2000)
            });
        }

        this.time.addEvent({
            delay: 30000,
            loop: true,
            callback: () => this.toggleDayNight()
        });

        // Decorative elements (behind text)
        this.spawnMenuQuestionBlocks();
        this.spawnMenuPipe();
        this.spawnMenuEnemies();
        this.spawnMenuInvaders();
        this.createRobboFormation();

        // Bouncing title
        const title1 = this.add.text(cx, cy - 160, 'NADYA & MARK', {
            fontSize: '30px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#f83800',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.tweens.add({
            targets: title1,
            y: title1.y - 8,
            duration: 800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        const title2 = this.add.text(cx, cy - 114, 'SUPER ADVENTURE', {
            fontSize: '16px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#f8b800',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        // Rainbow shimmer on subtitle
        const subtitleColors = [0xf8b800, 0xff6600, 0xf83800, 0xff6600];
        let colorIdx = 0;
        this.time.addEvent({
            delay: 300,
            loop: true,
            callback: () => {
                colorIdx = (colorIdx + 1) % subtitleColors.length;
                title2.setTint(subtitleColors[colorIdx]);
            }
        });

        // Animated characters — walking in place
        this.nadyaPreview = this.add.sprite(cx - 80, cy - 50, 'nadya_1').setScale(5).setDepth(10);
        this.markPreview = this.add.sprite(cx + 80, cy - 50, 'mark_1').setScale(5).setDepth(10);

        // Bounce characters
        this.tweens.add({
            targets: this.nadyaPreview,
            y: this.nadyaPreview.y - 6,
            duration: 400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        this.tweens.add({
            targets: this.markPreview,
            y: this.markPreview.y - 6,
            duration: 400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
            delay: 200
        });

        // Swap walk frames
        let walkFrame = 0;
        this.time.addEvent({
            delay: 250,
            loop: true,
            callback: () => {
                walkFrame = walkFrame === 1 ? 2 : 1;
                this.nadyaPreview.setTexture('nadya_' + walkFrame);
                this.markPreview.setTexture('mark_' + walkFrame);
            }
        });

        this.add.text(cx - 80, cy + 10, 'NADYA', {
            fontSize: '11px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#f83800'
        }).setOrigin(0.5).setDepth(10);

        this.add.text(cx + 80, cy + 10, 'MARK', {
            fontSize: '11px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#3858a8'
        }).setOrigin(0.5).setDepth(10);

        // Decorative coins
        for (let i = 0; i < 3; i++) {
            const coin = this.add.sprite(cx - 40 + i * 40, cy + 45, 'coin_0').setScale(2).setDepth(10);
            this.tweens.add({
                targets: coin,
                y: coin.y - 4,
                duration: 500,
                yoyo: true,
                repeat: -1,
                delay: i * 150
            });
        }

        // Mode selection — at the top so it's always visible
        const modeY = 8;
        this.modeTop = modeY;
        this.modeLineHeight = 22;

        // Dark background panel behind mode selection (opaque enough to hide flying invaders)
        this.modePanel = this.add.rectangle(cx, modeY + 56, 340, 116, 0x08101c, 0.93).setDepth(9);

        this.add.text(cx, modeY + 10, 'SELECT MODE', {
            fontSize: '10px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#fcfcfc'
        }).setOrigin(0.5).setDepth(10);

        const optStyle = { fontSize: '11px', fontFamily: FONT, padding: FONT_PAD, color: '#fcfcfc' };
        this.options = [];

        this.options[0] = this.add.text(cx, modeY + 32, '1 PLAYER', optStyle).setOrigin(0.5).setDepth(10);
        this.options[1] = this.add.text(cx, modeY + 32 + this.modeLineHeight, '1P NO HUNGER', optStyle).setOrigin(0.5).setDepth(10);
        this.options[2] = this.add.text(cx, modeY + 32 + this.modeLineHeight * 2, '2 PLAYERS', optStyle).setOrigin(0.5).setDepth(10);
        this.options[3] = this.add.text(cx, modeY + 32 + this.modeLineHeight * 3, '2P NO HUNGER', optStyle).setOrigin(0.5).setDepth(10);

        // Hidden "flip world" option (revealed by typing FLIP or tapping the title 5 times)
        this.flipUnlocked = false;
        this.flipEnabled = false;
        this.flipOption = null;
        this.flipOption2 = null;
        this.flipOption3 = null;
        this.flipZone = null;
        this.flipZone2 = null;
        this.flipZone3 = null;
        this.flipFPressed = false;
        this.titleTapCount = 0;

        // All modes are tappable (large invisible zones; a tap selects and starts).
        const startFromTap = index => {
            this.selected = index;
            this.updateSelection();
            this.updateControlsHint();
            this.startGame();
        };
        this.options.forEach((opt, index) => {
            const zone = this.add.zone(cx, modeY + 32 + index * this.modeLineHeight, 340, this.modeLineHeight)
                .setOrigin(0.5)
                .setDepth(11)
                .setInteractive({ useHandCursor: true });
            zone.on('pointerdown', () => startFromTap(index));
        });

        // Selection arrow
        this.arrow = this.add.text(cx - 110, modeY + 32, '\u25B6', {
            fontSize: '10px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#f8b800'
        }).setOrigin(0.5).setDepth(10);

        // Arrow blink
        this.tweens.add({
            targets: this.arrow,
            alpha: 0.3,
            duration: 300,
            yoyo: true,
            repeat: -1
        });

        this.updateSelection();

        // Controls hint
        const ctrlY = cy + 95;
        this.controlsText = this.add.text(cx, ctrlY, '', {
            fontSize: '7px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#acecfc',
            lineSpacing: 5,
            align: 'center'
        }).setOrigin(0.5).setDepth(10);

        this.updateControlsHint();

        // Best score (persisted locally)
        const best = Storage.bestScore();
        if (best > 0) {
            this.add.text(cx, cy + 135, 'BEST ' + String(best).padStart(6, '0'), {
                fontSize: '8px',
                fontFamily: FONT, padding: FONT_PAD,
                color: '#f8b800'
            }).setOrigin(0.5).setDepth(10);
        }

        // Difficulty selector (top-right corner): Left/Right arrows, or tap to cycle.
        this.difficulty = Storage.difficulty();
        this.add.text(GAME_WIDTH - 96, 14, 'DIFFICULTY', {
            fontSize: '8px', fontFamily: FONT, padding: FONT_PAD, color: '#fcfcfc'
        }).setOrigin(0.5, 0).setDepth(10);
        this.diffText = this.add.text(GAME_WIDTH - 96, 34, '', {
            fontSize: '10px', fontFamily: FONT, padding: FONT_PAD, color: '#f8b800'
        }).setOrigin(0.5, 0).setDepth(10);
        this.updateDifficultyLabel();
        const diffZone = this.add.zone(GAME_WIDTH - 96, 30, 190, 46)
            .setOrigin(0.5)
            .setDepth(11)
            .setInteractive({ useHandCursor: true });
        diffZone.on('pointerdown', () => this.cycleDifficulty(1));

        // Continue button (shown when a saved game exists).
        this.continueText = null;
        this.continueZone = null;
        const save = Storage.getSave();
        if (save) {
            this.continueText = this.add.text(cx, cy + 152, 'CONTINUE 1-' + save.level + '  [C]', {
                fontSize: '10px', fontFamily: FONT, padding: FONT_PAD, color: '#50d848'
            }).setOrigin(0.5).setDepth(10);
            this.continueText.setInteractive({ useHandCursor: true })
                .on('pointerdown', () => this.continueGame());
            this.continueZone = this.add.zone(cx, cy + 152, 360, 28)
                .setOrigin(0.5)
                .setDepth(11)
                .setInteractive({ useHandCursor: true })
                .on('pointerdown', () => this.continueGame());
            this.tweens.add({
                targets: this.continueText,
                alpha: 0.5,
                duration: 600,
                yoyo: true,
                repeat: -1
            });
        }

        // Start prompt
        const touchDevice = TouchControls.isTouchDevice();
        const startText = this.add.text(cx, cy + 180, touchDevice ? 'TAP A MODE TO START' : 'PRESS ENTER OR SPACE', {
            fontSize: '10px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#50d848'
        }).setOrigin(0.5).setDepth(10);
        startText.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.startGame());

        this.tweens.add({
            targets: startText,
            alpha: 0.2,
            duration: 500,
            yoyo: true,
            repeat: -1
        });

        // Input
        this.input.keyboard.on('keydown-UP', () => this.changeSelection(-1));
        this.input.keyboard.on('keydown-DOWN', () => this.changeSelection(1));
        this.input.keyboard.on('keydown-W', () => this.changeSelection(-1));
        this.input.keyboard.on('keydown-S', () => this.changeSelection(1));
        this.input.keyboard.on('keydown-LEFT', () => this.cycleDifficulty(-1));
        this.input.keyboard.on('keydown-RIGHT', () => this.cycleDifficulty(1));
        this.input.keyboard.on('keydown-C', () => this.continueGame());

        this.input.keyboard.on('keydown-ENTER', () => this.startGame());
        this.input.keyboard.on('keydown-SPACE', () => this.startGame());

        // Secret: press F once to see the prompt, press F again to unlock.
        this.input.keyboard.on('keydown-F', () => this.handleFlipKey());

        // Touch-friendly secret: tap the title 5 times
        title1.setInteractive({ useHandCursor: true });
        title1.on('pointerdown', () => {
            this.titleTapCount++;
            if (this.titleTapCount >= 5) this.unlockFlipWorld();
        });

        if (Storage.flipUnlocked()) this.unlockFlipWorld(true);
    }

    handleFlipKey() {
        if (this.flipUnlocked) return;
        if (!this.flipFPressed) {
            this.flipFPressed = true;
            this.showFlipPrompt();
        } else {
            this.unlockFlipWorld();
        }
    }

    showFlipPrompt() {
        if (this.flipPrompt && this.flipPrompt.active) this.flipPrompt.destroy();
        const prompt = this.add.text(GAME_WIDTH / 2, 160, 'PRESS F TO OPEN FEZ WORLD', {
            fontSize: '10px',
            fontFamily: FONT,
            padding: FONT_PAD,
            color: '#ff66cc',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5).setDepth(12);
        this.flipPrompt = prompt;
        this.tweens.add({
            targets: prompt,
            alpha: 0.25,
            duration: 350,
            yoyo: true,
            repeat: -1
        });
    }

    unlockFlipWorld(silent = false) {
        if (this.flipUnlocked) return;
        if (this.flipPrompt && this.flipPrompt.active) this.flipPrompt.destroy();
        this.flipUnlocked = true;
        this.flipEnabled = Storage.flipWorld();
        if (!silent) Storage.setFlipUnlocked(true);

        // Make room for the three extra lines (1P, 2P and online FEZ WORLD)
        this.modePanel.destroy();
        this.modePanel = this.add.rectangle(GAME_WIDTH / 2, this.modeTop + 88, 340, 188, 0x08101c, 0.93).setDepth(9);

        const optStyle = { fontSize: '11px', fontFamily: FONT, padding: FONT_PAD, color: '#fcfcfc' };
        const y = this.modeTop + 32 + this.modeLineHeight * 4;
        this.flipOption = this.add.text(GAME_WIDTH / 2, y, 'SECRET: FEZ WORLD', optStyle)
            .setOrigin(0.5).setDepth(10).setColor('#ff66cc');
        this.options[4] = this.flipOption;

        this.flipZone = this.add.zone(GAME_WIDTH / 2, y, 340, this.modeLineHeight)
            .setOrigin(0.5)
            .setDepth(11)
            .setInteractive({ useHandCursor: true });
        this.flipZone.on('pointerdown', () => {
            this.selected = 4;
            this.updateSelection();
            this.updateControlsHint();
            this.scene.start('FezGameScene', { playerCount: 1 });
        });

        const y2 = this.modeTop + 32 + this.modeLineHeight * 5;
        this.flipOption2 = this.add.text(GAME_WIDTH / 2, y2, 'SECRET: FEZ WORLD 2P', optStyle)
            .setOrigin(0.5).setDepth(10).setColor('#ff66cc');
        this.options[5] = this.flipOption2;

        this.flipZone2 = this.add.zone(GAME_WIDTH / 2, y2, 340, this.modeLineHeight)
            .setOrigin(0.5)
            .setDepth(11)
            .setInteractive({ useHandCursor: true });
        this.flipZone2.on('pointerdown', () => {
            this.selected = 5;
            this.updateSelection();
            this.updateControlsHint();
            this.scene.start('FezGameScene', { playerCount: 2 });
        });

        const y3 = this.modeTop + 32 + this.modeLineHeight * 6;
        this.flipOption3 = this.add.text(GAME_WIDTH / 2, y3, 'SECRET: FEZ WORLD ONLINE', optStyle)
            .setOrigin(0.5).setDepth(10).setColor('#ff66cc');
        this.options[6] = this.flipOption3;

        this.flipZone3 = this.add.zone(GAME_WIDTH / 2, y3, 340, this.modeLineHeight)
            .setOrigin(0.5)
            .setDepth(11)
            .setInteractive({ useHandCursor: true });
        this.flipZone3.on('pointerdown', () => {
            this.selected = 6;
            this.updateSelection();
            this.updateControlsHint();
            this.scene.start('FezScene', { playerCount: 2, online: { role: 'host' } });
        });

        this.updateSelection();

        if (!silent) {
            const popup = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 70, 'SECRET OPTION UNLOCKED!', {
                fontSize: '9px',
                fontFamily: FONT,
                padding: FONT_PAD,
                color: '#ff66cc',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0.5).setDepth(12);
            this.tweens.add({
                targets: popup,
                alpha: 0,
                delay: 1800,
                duration: 600,
                onComplete: () => popup.destroy()
            });
        }
    }

    flipOptionLabel() {
        return 'SECRET: FEZ WORLD';
    }

    changeSelection(dir) {
        const max = this.flipUnlocked ? 6 : 3;
        this.selected = Phaser.Math.Clamp(this.selected + dir, 0, max);
        this.updateSelection();
        this.updateControlsHint();
    }

    updateSelection() {
        this.arrow.y = this.modeTop + 32 + this.selected * this.modeLineHeight;
        this.options.forEach((opt, i) => {
            if (this.selected === i) {
                opt.setColor('#f8b800');
            } else if (i >= 4) {
                opt.setColor('#ff66cc');
            } else {
                opt.setColor('#888888');
            }
        });
    }

    updateControlsHint() {
        if (this.selected === 4) {
            this.controlsText.setText(
                'SECRET MODE: FEZ WORLD!\nQ/E: ROTATE WORLD IN 3D  A/D: MOVE  SPACE: JUMP'
            );
            return;
        }
        if (this.selected === 5) {
            this.controlsText.setText(
                'SECRET MODE: FEZ WORLD 2P!\nP1: A/D + SPACE  P2: ARROWS + ENTER\nQ/E: ROTATE WORLD  (BOTH MUST REACH THE DOOR)'
            );
            return;
        }
        if (this.selected === 6) {
            this.controlsText.setText(
                'SECRET MODE: FEZ WORLD ONLINE!\nCREATE A ROOM AND SEND THE LINK TO PLAYER 2\nENTER/TAP: OPEN LOBBY'
            );
            return;
        }

        const is1P = this.selected <= 1;
        const noHunger = this.selected === 1 || this.selected === 3;
        const tail = noHunger ? '\nRelaxed mode - no hunger!' : '\nHunt Goombas for Food!';
        if (TouchControls.isTouchDevice()) {
            if (is1P) {
                this.controlsText.setText('TOUCH: LEFT / RIGHT  JUMP  FIRE\nDOWN: hide in pipe   BLOCK  BREAK' + tail);
            } else {
                this.controlsText.setText(
                    'P1: touch buttons or AD+SPACE  W/E/Q\nP2: Arrows+Num0  UP/Num1/Num3' + tail
                );
            }
        } else if (is1P) {
            this.controlsText.setText(
                'AD: Move  SPACE: Jump  W: Shoot\nS on pipe: Hide  W: Climb out' + tail
            );
        } else {
            this.controlsText.setText(
                'P1: AD+SPACE  W:Shoot  E:Place  Q:Break\nP2: Arrows+Num0  UP:Shoot  Num1:Place  Num3:Break' + tail
            );
        }
    }

    spawnMenuEnemies() {
        const y = GAME_HEIGHT - 48;
        const turnX = this.menuPipeX - 16; // stop before pipe

        for (let i = 0; i < 3; i++) {
            const startX = -30 - i * 60;
            const goomba = this.add.sprite(startX, y, 'goomba_0').setScale(2).setDepth(3);

            this.tweens.add({
                targets: goomba,
                x: turnX,
                duration: Phaser.Math.Between(5000, 8000),
                yoyo: true,
                repeat: -1,
                delay: i * 2500
            });

            // Swap walk frames
            this.time.addEvent({
                delay: 250,
                loop: true,
                callback: () => {
                    goomba.setTexture(
                        goomba.texture.key === 'goomba_0' ? 'goomba_1' : 'goomba_0'
                    );
                }
            });
        }
    }

    spawnMenuPipe() {
        const pipeX = this.menuPipeX;
        const groundY = GAME_HEIGHT - 32;
        const pipeTopY = groundY - 64;

        // Piranha plant (behind pipe, depth 1)
        const piranha = this.add.sprite(pipeX + 32, groundY, 'piranha_0').setScale(2);
        piranha.setOrigin(0.5, 1);
        piranha.setDepth(1);

        // Pipe tiles (in front of piranha, depth 5)
        this.add.image(pipeX, pipeTopY, 'pipe_tl').setOrigin(0, 0).setScale(2).setDepth(5);
        this.add.image(pipeX + 32, pipeTopY, 'pipe_tr').setOrigin(0, 0).setScale(2).setDepth(5);
        this.add.image(pipeX, groundY - 32, 'pipe_bl').setOrigin(0, 0).setScale(2).setDepth(5);
        this.add.image(pipeX + 32, groundY - 32, 'pipe_br').setOrigin(0, 0).setScale(2).setDepth(5);

        // Animate piranha: start hidden inside pipe, rise to peek above
        this.tweens.add({
            targets: piranha,
            y: pipeTopY - 8,
            duration: 1000,
            hold: 1500,
            yoyo: true,
            repeat: -1,
            repeatDelay: 2000,
            ease: 'Sine.easeInOut'
        });

        // Swap piranha frames
        this.time.addEvent({
            delay: 200,
            loop: true,
            callback: () => {
                piranha.setTexture(
                    piranha.texture.key === 'piranha_0' ? 'piranha_1' : 'piranha_0'
                );
            }
        });
    }

    spawnMenuQuestionBlocks() {
        const groundY = GAME_HEIGHT - 32;
        const positions = [
            { x: 100, y: groundY - 128 },
            { x: 260, y: groundY - 96 },
            { x: 500, y: groundY - 128 }
        ];

        positions.forEach((pos, i) => {
            const qblock = this.add.sprite(pos.x, pos.y, 'question_0').setScale(2).setDepth(2);

            // Animate texture
            let frame = 0;
            this.time.addEvent({
                delay: 400,
                loop: true,
                callback: () => {
                    frame = (frame + 1) % 4;
                    qblock.setTexture('question_' + frame);
                }
            });

            // Subtle float
            this.tweens.add({
                targets: qblock,
                y: pos.y - 3,
                duration: 600,
                yoyo: true,
                repeat: -1,
                delay: i * 200,
                ease: 'Sine.easeInOut'
            });
        });
    }

    spawnMenuInvaders() {
        this.menuInvaders = [];
        this.menuBullets = [];

        // 3 invaders drifting across the top
        for (let i = 0; i < 3; i++) {
            const inv = this.add.sprite(
                Phaser.Math.Between(100, GAME_WIDTH - 100),
                Phaser.Math.Between(30, 110),
                'invader_0'
            ).setScale(2.5).setDepth(6);
            inv.dirX = (Math.random() < 0.5 ? 1 : -1) * Phaser.Math.Between(30, 60);
            inv.dirY = (Math.random() < 0.5 ? 1 : -1) * Phaser.Math.Between(8, 20);
            this.menuInvaders.push(inv);
        }

        // Animate invader frames
        this.time.addEvent({
            delay: 300,
            loop: true,
            callback: () => {
                this.menuInvaders.forEach(inv => {
                    if (!inv.active) return;
                    inv.setTexture(inv.texture.key === 'invader_0' ? 'invader_1' : 'invader_0');
                });
            }
        });

        // Characters shoot randomly at invaders
        this.time.addEvent({
            delay: Phaser.Math.Between(1200, 2500),
            loop: true,
            callback: () => {
                this.menuCharacterShoot();
            }
        });
    }

    menuCharacterShoot() {
        // Pick a random shooter: nadya or mark
        const shooter = Math.random() < 0.5 ? this.nadyaPreview : this.markPreview;

        // Create bullet — flies straight up
        const bullet = this.add.rectangle(shooter.x, shooter.y - 30, 6, 14, 0xf8f800).setDepth(11);
        bullet.shooterX = shooter.x;
        this.menuBullets.push(bullet);

        const targetY = -20;
        const dist = bullet.y - targetY;
        const duration = dist * 2.5;

        this.tweens.add({
            targets: bullet,
            y: targetY,
            duration: duration,
            ease: 'Linear',
            onUpdate: () => {
                if (!bullet.active) return;
                // Check hit against invaders while flying up
                for (const inv of this.menuInvaders) {
                    if (!inv.active || !inv.visible) continue;
                    if (Math.abs(bullet.x - inv.x) < 20 && Math.abs(bullet.y - inv.y) < 20) {
                        bullet.destroy();
                        this.menuInvaderExplode(inv);
                        return;
                    }
                }
            },
            onComplete: () => {
                // Missed — destroy bullet off screen
                if (bullet.active) bullet.destroy();
            }
        });
    }

    menuInvaderExplode(inv) {
        const ex = inv.x;
        const ey = inv.y;
        inv.setVisible(false);

        // Green particle burst
        for (let i = 0; i < 6; i++) {
            const p = this.add.rectangle(
                ex + Phaser.Math.Between(-4, 4),
                ey + Phaser.Math.Between(-4, 4),
                Phaser.Math.Between(4, 8),
                Phaser.Math.Between(4, 8),
                Phaser.Math.RND.pick([0x00e800, 0x50ff50, 0x00a800])
            ).setDepth(15);
            this.tweens.add({
                targets: p,
                x: p.x + Phaser.Math.Between(-40, 40),
                y: p.y + Phaser.Math.Between(-40, 40),
                alpha: 0,
                scaleX: 0.2,
                scaleY: 0.2,
                duration: Phaser.Math.Between(300, 500),
                onComplete: () => p.destroy()
            });
        }

        // Respawn after delay at random edge
        this.time.delayedCall(Phaser.Math.Between(1500, 3000), () => {
            if (!inv.active) return;
            inv.setVisible(true);
            const fromLeft = Math.random() < 0.5;
            inv.x = fromLeft ? -30 : GAME_WIDTH + 30;
            inv.y = Phaser.Math.Between(30, 110);
            inv.dirX = fromLeft ? Phaser.Math.Between(30, 60) : -Phaser.Math.Between(30, 60);
            inv.dirY = (Math.random() < 0.5 ? 1 : -1) * Phaser.Math.Between(8, 20);
        });
    }

    // A swarm of LEGO invaders flies in and spells "ROBBO" at the bottom of the menu.
    createRobboFormation() {
        const font = {
            R: ['1111.', '1...1', '1...1', '1111.', '1.1..', '1..1.', '1...1'],
            O: ['.111.', '1...1', '1...1', '1...1', '1...1', '1...1', '.111.'],
            B: ['1111.', '1...1', '1...1', '1111.', '1...1', '1...1', '1111.']
        };
        const word = 'ROBBO';
        const cell = 11;
        const cols = word.length * 5 + (word.length - 1);
        const startX = GAME_WIDTH / 2 - (cols * cell) / 2;
        const baseY = 588 - (7 * cell) / 2;
        const sprites = [];

        let colOffset = 0;
        for (const ch of word) {
            const rows = font[ch];
            for (let r = 0; r < 7; r++) {
                for (let c = 0; c < 5; c++) {
                    if (rows[r][c] === '1') {
                        const tx = startX + (colOffset + c) * cell + cell / 2;
                        const ty = baseY + r * cell + cell / 2;
                        const spr = this.add.sprite(-40, -40, 'invader_0')
                            .setScale(cell / 16)
                            .setDepth(7)
                            .setVisible(false)
                            .setAlpha(0);
                        spr.formX = tx;
                        spr.formY = ty;
                        sprites.push(spr);
                    }
                }
            }
            colOffset += 6;
        }

        this.robboState = {
            phase: 'idle',
            timer: 2200,       // first formation shortly after the menu opens
            elapsed: 0,
            duration: 0,
            sprites,
            starts: [],
            flip: 0
        };
    }

    updateRobboFormation(delta) {
        const st = this.robboState;
        if (!st) return;

        if (st.phase === 'idle') {
            st.timer -= delta;
            if (st.timer > 0) return;
            // Start fly-in from around the screen edges.
            st.phase = 'in';
            st.elapsed = 0;
            st.duration = 1200;
            st.starts = st.sprites.map(s => {
                const edge = Phaser.Math.Between(0, 2);
                let x, y;
                if (edge === 0) {
                    x = Phaser.Math.Between(0, GAME_WIDTH);
                    y = -30;
                } else if (edge === 1) {
                    x = -30;
                    y = Phaser.Math.Between(500, 650);
                } else {
                    x = GAME_WIDTH + 30;
                    y = Phaser.Math.Between(500, 650);
                }
                return {
                    x, y,
                    delay: Phaser.Math.Between(0, 320)
                };
            });
            st.sprites.forEach(s => {
                s.setVisible(true).setAlpha(1);
            });
            return;
        }

        st.elapsed += delta;

        if (st.phase === 'in') {
            let allDone = true;
            st.sprites.forEach((s, i) => {
                const from = st.starts[i];
                const local = Phaser.Math.Clamp((st.elapsed - from.delay) / st.duration, 0, 1);
                const e = 1 - Math.pow(1 - local, 3);
                s.x = from.x + (s.formX - from.x) * e;
                s.y = from.y + (s.formY - from.y) * e;
                if (local < 1) allDone = false;
            });
            if (st.elapsed > 1100 && allDone) {
                st.phase = 'hold';
                st.elapsed = 0;
            }
            if (st.elapsed > 3200) {
                st.phase = 'hold';
                st.elapsed = 0;
            }
        } else if (st.phase === 'hold') {
            const wob = st.elapsed * 0.005;
            st.sprites.forEach((s, i) => {
                s.x = s.formX;
                s.y = s.formY + Math.sin(wob + (i % 7) * 0.8) * 1.2;
            });
            if (st.elapsed >= 4200) {
                st.phase = 'out';
                st.elapsed = 0;
                st.duration = 900;
                st.starts = st.sprites.map(s => ({ x: s.x, y: s.y }));
            }
        } else if (st.phase === 'out') {
            const t = Math.min(1, st.elapsed / st.duration);
            const e = t * t;
            st.sprites.forEach((s, i) => {
                const from = st.starts[i];
                const drift = ((i % 11) - 5) * 14;
                s.x = from.x + drift * e;
                s.y = from.y - 320 * e;
                s.alpha = 1 - e * 0.9;
            });
            if (t >= 1) {
                st.sprites.forEach(s => {
                    s.setVisible(false).setAlpha(1);
                });
                st.phase = 'idle';
                st.timer = 11000;
            }
        }

        // Marching frames while visible.
        const flip = Math.floor(st.elapsed / 240) % 2;
        if (flip !== st.flip) {
            st.flip = flip;
            st.sprites.forEach(s => {
                if (s.visible) s.setTexture('invader_' + flip);
            });
        }
    }

    update(time, delta) {
        const dt = delta / 1000;

        // Move invaders
        if (this.menuInvaders) {
            this.menuInvaders.forEach(inv => {
                if (!inv.active || !inv.visible) return;
                inv.x += inv.dirX * dt;
                inv.y += inv.dirY * dt;

                // Bounce off top/bottom
                if (inv.y < 20 || inv.y > 120) {
                    inv.dirY *= -1;
                }
                // Wrap horizontally
                if (inv.x < -40) { inv.x = GAME_WIDTH + 30; }
                if (inv.x > GAME_WIDTH + 40) { inv.x = -30; }
            });
        }

        this.updateRobboFormation(delta);
    }

    toggleDayNight() {
        this.isNight = !this.isNight;
        if (this.isNight) {
            // Transition to night
            this.tweens.add({ targets: this.nightOverlay, alpha: 0.65, duration: 3000 });
            this.stars.forEach(star => {
                this.tweens.add({ targets: star, alpha: { from: 0.3, to: 1 }, duration: Phaser.Math.Between(600, 1200), yoyo: true, repeat: -1, delay: Phaser.Math.Between(0, 3000) });
            });
        } else {
            // Transition to day
            this.tweens.add({ targets: this.nightOverlay, alpha: 0, duration: 3000 });
            this.stars.forEach(star => {
                this.tweens.killTweensOf(star);
                star.setAlpha(0);
            });
        }
    }

    updateDifficultyLabel() {
        if (!this.diffText) return;
        const colors = { easy: '#50d848', normal: '#f8b800', hard: '#f83800' };
        this.diffText.setText('\u25C0 ' + this.difficulty.toUpperCase() + ' \u25B6');
        this.diffText.setColor(colors[this.difficulty] || '#f8b800');
    }

    cycleDifficulty(dir) {
        const order = ['easy', 'normal', 'hard'];
        const idx = Math.max(0, order.indexOf(this.difficulty));
        this.difficulty = order[(idx + dir + order.length) % order.length];
        Storage.setDifficulty(this.difficulty);
        // The saved game follows the chosen difficulty too.
        const save = Storage.getSave();
        if (save) {
            save.difficulty = this.difficulty;
            Storage.setSave(save);
        }
        this.updateDifficultyLabel();
    }

    continueGame() {
        const save = Storage.getSave();
        if (!save) return;
        this.scene.start('GameScene', {
            playerCount: save.playerCount,
            noHunger: save.noHunger,
            difficulty: save.difficulty,
            level: save.level,
            score: save.score,
            coins: save.coins,
            checkpointCol: save.checkpointCol
        });
    }

    startGame() {
        if (this.selected === 4) {
            this.scene.start('FezGameScene', { playerCount: 1 });
            return;
        }
        if (this.selected === 5) {
            this.scene.start('FezGameScene', { playerCount: 2 });
            return;
        }
        if (this.selected === 6) {
            this.scene.start('FezScene', { playerCount: 2, online: { role: 'host' } });
            return;
        }
        // Main modes: classic 2D platformer (GameScene).
        const modes = [
            { playerCount: 1, noHunger: false },
            { playerCount: 1, noHunger: true },
            { playerCount: 2, noHunger: false },
            { playerCount: 2, noHunger: true }
        ];
        this.scene.start('GameScene', modes[this.selected]);
    }
}
