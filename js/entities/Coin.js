// Floating pickup: coins are replaced by fire mushrooms (red power-ups).
class Coin extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'mushroom_red');

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setAllowGravity(false);
        this.setSize(14, 14);
        this.setImmovable(true);
        this.setDepth(5);
        this.setScale(1.25);

        scene.tweens.add({
            targets: this,
            scaleX: { from: 1.1, to: 1.4 },
            duration: 450,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    collect() {
        this.disableBody(true, true);

        // Pop-up effect
        const pop = this.scene.add.image(this.x, this.y, 'mushroom_red').setDepth(15).setScale(1.25);
        this.scene.tweens.add({
            targets: pop,
            y: pop.y - 24,
            alpha: 0,
            scale: 1.8,
            duration: 300,
            onComplete: () => pop.destroy()
        });
    }
}
