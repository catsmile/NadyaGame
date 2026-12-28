class Goomba extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'goomba_0');
        this.alive = true;
        this.activated = false;
        this.startDir = Math.random() < 0.5 ? -1 : 1;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setSize(14, 14);
        this.setOffset(1, 2);
        this.setDepth(5);

        this.play('goomba_walk');
    }

    update() {
        if (!this.alive || !this.body) return;

        const cam = this.scene.cameras.main;
        const viewLeft = cam.worldView.x;
        const viewRight = viewLeft + cam.worldView.width;

        // Fell off the level: gone for good.
        if (this.y > LEVEL_ROWS * TILE + 32) {
            this.destroy();
            return;
        }

        // Park enemies far outside the camera (no physics/anim/render work for the horde).
        if (this.x < viewLeft - TILE * 5 || this.x > viewRight + TILE * 5) {
            if (this.body.enable) {
                this.body.enable = false;
                this.setVelocity(0, 0);
                this.anims.pause();
                this.setVisible(false);
            }
            this.activated = false;
            return;
        }

        // Wake up when the camera gets close.
        if (!this.body.enable) {
            this.body.enable = true;
            this.body.reset(this.x, this.y);
            this.anims.resume();
            this.setVisible(true);
        }

        // Activate when entering camera view
        const speed = ENEMY.GOOMBA_SPEED * (this.scene && this.scene.difficultySpeed ? this.scene.difficultySpeed() : 1);
        if (!this.activated) {
            this.activated = true;
            this.setVelocityX(this.startDir * speed);
            return;
        }

        // Reverse direction on wall hit
        if (this.body.blocked.left) {
            this.setVelocityX(speed);
        } else if (this.body.blocked.right) {
            this.setVelocityX(-speed);
        }
    }

    stomped() {
        this.alive = false;
        this.setTexture('goomba_2');
        this.setVelocity(0, 0);
        this.body.setAllowGravity(false);
        this.body.checkCollision.none = true;
        this.setSize(16, 8);
        this.setOffset(0, 8);

        this.scene.time.delayedCall(500, () => {
            this.destroy();
        });
    }
}
