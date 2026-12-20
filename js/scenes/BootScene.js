class BootScene extends Phaser.Scene {
    constructor() {
        super('BootScene');
    }

    create() {
        const generator = new SpriteGenerator(this);
        generator.generateAll();

        // Wait for local pixel font before showing menu; never hang if it fails.
        let started = false;
        const startMenu = () => {
            if (started) return;
            started = true;
            this.scene.start('MenuScene');
        };
        document.fonts.load('12px "Press Start 2P"').then(startMenu).catch(startMenu);
        this.time.delayedCall(1500, startMenu);
    }
}
