class Invader extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, opts = {}) {
        super(scene, x, y, 'invader_0');
        this.alive = true;
        this.activated = false;
        this.startDir = opts.dir !== undefined ? opts.dir : (Math.random() < 0.5 ? -1 : 1);
        this.bombTimer = null;

        // Swarm tuning (defaults match the classic hand-placed invaders).
        this.homeX = x;
        this.baseY = y;
        this.speed = opts.speed || INVADER.SPEED;
        this.patrolHalf = opts.patrolHalf !== undefined ? opts.patrolHalf : null;
        this.bobAmp = opts.bobAmp || 0;
        this.bobSpeed = opts.bobSpeed || 0.002;
        this.bobPhase = opts.bobPhase || 0;
        this.bobT = 0;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setAllowGravity(false);
        this.setSize(14, 12);
        this.setOffset(1, 2);
        this.setDepth(5);
        if (opts.scale) this.setScale(opts.scale);
        if (opts.tint !== undefined) this.setTint(opts.tint);

        this.play('invader_fly');
    }

    update() {
        if (!this.alive || !this.body) return;

        const cam = this.scene.cameras.main;
        const viewLeft = cam.worldView.x;
        const viewRight = viewLeft + cam.worldView.width;

        // Activate when entering (or re-entering) the camera view.
        if (!this.activated) {
            if (this.x < viewRight + TILE * 3 && this.x > viewLeft - TILE * 3) {
                this.activated = true;
                this.setVelocityX(this.startDir * this.speed);
                this.startBombing();
            }
            return;
        }

        // Park far-away aliens so huge swarms stay cheap and local.
        if (this.x < viewLeft - TILE * 6 || this.x > viewRight + TILE * 6) {
            this.deactivate();
            return;
        }

        // Hover bobbing for swarm invaders.
        if (this.bobAmp > 0) {
            const dt = this.scene.game.loop.delta || 16.67;
            this.bobT += dt;
            this.y = this.baseY + Math.sin(this.bobT * this.bobSpeed + this.bobPhase) * this.bobAmp;
        }

        if (this.patrolHalf !== null) {
            // Patrol around the spawn column.
            if (this.x <= this.homeX - this.patrolHalf) this.setVelocityX(this.speed);
            else if (this.x >= this.homeX + this.patrolHalf) this.setVelocityX(-this.speed);
        } else {
            // Classic invaders: reverse at screen edges.
            if (this.body.blocked.left || this.x < viewLeft - TILE) {
                this.setVelocityX(INVADER.SPEED);
            } else if (this.body.blocked.right || this.x > viewLeft + VIEW_WIDTH + TILE) {
                this.setVelocityX(-INVADER.SPEED);
            }
        }

        // Destroy if fell way off screen
        if (this.y > LEVEL_ROWS * TILE + 32) {
            this.die();
        }
    }

    deactivate() {
        this.activated = false;
        this.setVelocity(0, 0);
        this.y = this.baseY;
        this.bobT = 0;
        if (this.bombTimer) {
            this.bombTimer.remove(false);
            this.bombTimer = null;
        }
    }

    startBombing() {
        const delay = Phaser.Math.Between(INVADER.BOMB_DELAY_MIN, INVADER.BOMB_DELAY_MAX);
        this.bombTimer = this.scene.time.addEvent({
            delay: delay,
            callback: () => {
                this.dropBomb();
                // Schedule next bomb with new random delay
                if (this.alive && this.active) {
                    this.startBombing();
                }
            },
            callbackScope: this
        });
    }

    dropBomb() {
        if (!this.alive || !this.active) return;
        if (!this.scene || !this.scene.spawnInvaderBomb) return;
        // Huge swarms would otherwise turn the sky into a solid wall of bombs.
        const maxBombs = this.scene.maxInvaderBombs ? this.scene.maxInvaderBombs() : 4;
        if (this.scene.invaderBombs && this.scene.invaderBombs.getLength() >= maxBombs) return;
        this.scene.spawnInvaderBomb(this.x, this.y + 8);
    }

    die() {
        if (!this.alive) return;
        this.alive = false;
        const scene = this.scene;
        const dropX = this.x;
        const dropY = this.y;
        // Killed invaders drop food (big ones drop two pieces).
        const foodPieces = this.scaleX > 1.2 ? 2 : 1;
        const canDropFood = dropY <= LEVEL_ROWS * TILE && dropY > 0;

        if (this.bombTimer) {
            this.bombTimer.remove(false);
            this.bombTimer = null;
        }

        // Explosion effect: 4 green particles
        for (let i = 0; i < 4; i++) {
            const px = this.x + (i % 2 === 0 ? -4 : 4);
            const py = this.y + (i < 2 ? -4 : 4);
            const piece = this.scene.add.rectangle(px, py, 4, 4, 0x00e800).setDepth(15);
            this.scene.tweens.add({
                targets: piece,
                x: piece.x + (i % 2 === 0 ? -16 : 16),
                y: piece.y + (i < 2 ? -20 : 10),
                alpha: 0,
                duration: 400,
                onComplete: () => piece.destroy()
            });
        }

        this.destroy();

        if (canDropFood && scene && scene.spawnInvaderFood) {
            for (let i = 0; i < foodPieces; i++) {
                scene.spawnInvaderFood(dropX + (i === 0 ? 0 : (i % 2 ? 6 : -6)), dropY);
            }
        }
    }
}
