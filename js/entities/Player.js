class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, key) {
        super(scene, x, y, key + '_0');
        this.playerKey = key;
        this.alive = true;
        this.finished = false;
        this.invincible = false;
        this.spawnX = x;
        this.spawnY = y;

        // Double jump
        this.jumpsLeft = PLAYER.MAX_JUMPS;

        // Hunger
        this.hunger = HUNGER.MAX;
        this.hungerTimer = 0;

        // Power-ups
        this.hasFire = false;
        this.hasLowGrav = false;
        this.baseGravityY = GRAVITY;
        this.fireTimer = null;
        this.lowGravTimer = null;
        this.fireParticleTimer = 0;
        this.shootCooldownTimer = 0;
        this.respawnId = 0;

        // Pipe hiding: { pipe, elapsed, duration, bar, barBg } while inside
        this.hiddenInPipe = null;
        this.pipeInvuln = 0;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setSize(12, 14);
        this.setOffset(2, 2);
        this.setCollideWorldBounds(false);
        this.setDepth(10);
    }

    // Fully hidden inside a pipe: no enemy, projectile or boss can touch us.
    isUntouchable() {
        return !this.alive || this.invincible || this.pipeInvuln > 0 || !!this.hiddenInPipe;
    }

    // Tuck into a pipe: 2 blocks = 4s, 3 blocks = 6s, 4 blocks = 8s.
    enterPipe(pipe) {
        if (!this.alive || this.finished || this.hiddenInPipe) return false;
        this.hiddenInPipe = {
            pipe,
            elapsed: 0,
            duration: 2000 * pipe.height,
            bar: null,
            barBg: null
        };
        this.setVelocity(0, 0);
        this.body.setAllowGravity(false);
        this.body.checkCollision.none = true;
        this.setPosition(pipe.x, pipe.topY + 8);
        this.setVisible(false);
        return true;
    }

    exitPipe() {
        const h = this.hiddenInPipe;
        if (!h) return null;
        const pipe = h.pipe;
        this.hiddenInPipe = null;
        this.setVisible(true);
        this.body.checkCollision.none = false;
        this.body.setAllowGravity(true);
        this.setPosition(pipe.x, pipe.topY - 8);
        this.setVelocity(0, -180);
        return pipe;
    }

    handleInput(input) {
        if (!this.alive || this.finished) return;
        if (this.hiddenInPipe) {
            this.setVelocity(0, 0);
            return;
        }

        const onGround = this.body.blocked.down;

        // Reset jumps when on ground
        if (onGround) {
            this.jumpsLeft = PLAYER.MAX_JUMPS;
        }

        // Horizontal movement
        if (input.left) {
            this.setVelocityX(-PLAYER.SPEED);
            this.setFlipX(true);
        } else if (input.right) {
            this.setVelocityX(PLAYER.SPEED);
            this.setFlipX(false);
        } else {
            this.setVelocityX(0);
        }

        // Jump / double jump
        if (input.jumpJustDown && this.jumpsLeft > 0) {
            this.setVelocityY(PLAYER.JUMP_VELOCITY);
            this.jumpsLeft--;
        }

        // Variable jump height: cut jump short if button released
        if (!input.jump && this.body.velocity.y < PLAYER.JUMP_CUT) {
            this.setVelocityY(PLAYER.JUMP_CUT);
        }

        // Shooting
        if (this.shootCooldownTimer > 0) {
            this.shootCooldownTimer -= this.scene.game.loop.delta;
        }
        if (input.shootJustDown && this.shootCooldownTimer <= 0) {
            this.shootCooldownTimer = PLAYER.SHOOT_COOLDOWN;
            if (this.scene.spawnPlayerBullet) {
                this.scene.spawnPlayerBullet(this);
            }
        }

        // Block place/remove
        if (input.placeJustDown && this.scene.placeBlock) {
            this.scene.placeBlock(this);
        }
        if (input.removeJustDown && this.scene.removeBlock) {
            this.scene.removeBlock(this);
        }

        // Animations
        if (!onGround) {
            this.play(this.playerKey + '_jump', true);
        } else if (this.body.velocity.x !== 0) {
            this.play(this.playerKey + '_walk', true);
        } else {
            this.play(this.playerKey + '_idle', true);
        }
    }

    applyFire() {
        // Clear previous fire timer if any
        if (this.fireTimer) this.fireTimer.remove(false);

        this.hasFire = true;
        this.setTint(0xff6600);

        this.fireTimer = this.scene.time.delayedCall(PLAYER.FIRE_DURATION, () => {
            this.clearFire();
        });
    }

    clearFire() {
        this.hasFire = false;
        if (!this.hasLowGrav) {
            this.clearTint();
        } else {
            this.setTint(0x60b0ff);
        }
        this.fireTimer = null;
    }

    applyLowGrav() {
        if (this.lowGravTimer) this.lowGravTimer.remove(false);

        this.hasLowGrav = true;
        this.body.gravity.y = -GRAVITY * (1 - PLAYER.LOW_GRAV_FACTOR);
        if (!this.hasFire) {
            this.setTint(0x60b0ff);
        }

        this.lowGravTimer = this.scene.time.delayedCall(PLAYER.LOW_GRAV_DURATION, () => {
            this.clearLowGrav();
        });
    }

    clearLowGrav() {
        this.hasLowGrav = false;
        this.body.gravity.y = 0;
        if (!this.hasFire) {
            this.clearTint();
        } else {
            this.setTint(0xff6600);
        }
        this.lowGravTimer = null;
    }

    die() {
        if (!this.alive || this.invincible) return;
        if (this.hiddenInPipe && this.scene.cleanupPipeHide) this.scene.cleanupPipeHide(this);
        this.alive = false;
        this.hasFire = false;
        this.hasLowGrav = false;
        this.body.gravity.y = 0;
        this.clearTint();
        if (this.fireTimer) { this.fireTimer.remove(false); this.fireTimer = null; }
        if (this.lowGravTimer) { this.lowGravTimer.remove(false); this.lowGravTimer = null; }

        this.play(this.playerKey + '_dead');
        this.body.setAllowGravity(true);
        this.setVelocity(0, PLAYER.JUMP_VELOCITY);
        this.body.checkCollision.none = true;
        this.setDepth(20);

        // Glitch effect
        if (this.scene.screenGlitch) {
            this.scene.screenGlitch();
        }

        const deadId = this.respawnId;
        this.scene.time.delayedCall(2000, () => {
            if (this.respawnId === deadId && !this.alive) {
                this.setVisible(false);
            }
        });
    }

    respawn(x, y) {
        if (this.hiddenInPipe && this.scene.cleanupPipeHide) this.scene.cleanupPipeHide(this);
        this.respawnId++;
        this.pipeInvuln = 0;
        this.alive = true;
        this.finished = false;
        this.setPosition(x, y);
        this.setVelocity(0, 0);
        this.body.checkCollision.none = false;
        this.setVisible(true);
        this.setDepth(10);
        this.setAlpha(0.5);
        this.invincible = true;
        this.jumpsLeft = PLAYER.MAX_JUMPS;
        this.body.gravity.y = 0;

        const invId = this.respawnId;
        this.scene.time.delayedCall(PLAYER.INVINCIBLE_TIME, () => {
            if (this.respawnId !== invId) return;
            this.setAlpha(1);
            this.invincible = false;
        });
    }

    updateHunger(delta) {
        if (!this.alive) return;
        this.hungerTimer += delta;
        if (this.hungerTimer >= 1000) {
            this.hungerTimer -= 1000;
            this.hunger = Math.max(0, this.hunger - HUNGER.DRAIN_RATE);
            if (this.hunger <= 0) {
                this.die();
                if (this.scene.checkGameOver) this.scene.checkGameOver();
            }
        }
    }

    feed(amount) {
        this.hunger = Math.min(HUNGER.MAX, this.hunger + amount);
    }

    bounce() {
        this.setVelocityY(PLAYER.BOUNCE);
        // Restore double jump after bouncing on enemy
        this.jumpsLeft = PLAYER.MAX_JUMPS - 1;
    }

    // NES-style flag sequence: grab pole -> slide down -> hop off -> walk to castle
    startFlagSlide(poleX, topY, bottomY, onComplete) {
        if (this.hiddenInPipe && this.scene.cleanupPipeHide) this.scene.cleanupPipeHide(this);
        this.finished = true;
        this.body.setAllowGravity(false);
        this.setVelocity(0, 0);
        this.body.checkCollision.none = true;

        // Snap to pole
        this.x = poleX + 6;
        this.setFlipX(true);
        this.play(this.playerKey + '_idle', true);

        // Clamp grab position: don't start above the pole top
        const grabY = Math.max(this.y, topY);
        this.y = grabY;

        // Slide duration depends on how high the player grabbed
        const slideDistance = bottomY - grabY;
        const slideDuration = Math.max(slideDistance * 6, 200);

        // Slide down
        this.scene.tweens.add({
            targets: this,
            y: bottomY,
            duration: slideDuration,
            ease: 'Linear',
            onComplete: () => {
                // Hop off to the right
                this.setFlipX(false);
                this.play(this.playerKey + '_jump', true);
                this.body.setAllowGravity(true);
                this.body.checkCollision.none = false;
                this.setVelocity(60, -150);

                // After landing, walk right towards castle
                this.scene.time.delayedCall(400, () => {
                    this.play(this.playerKey + '_walk', true);
                    this.setVelocityX(PLAYER.SPEED / 2);
                    // Stop after walking a bit
                    this.scene.time.delayedCall(1500, () => {
                        this.setVelocity(0, 0);
                        this.play(this.playerKey + '_idle', true);
                        if (onComplete) onComplete();
                    });
                });
            }
        });
    }
}
