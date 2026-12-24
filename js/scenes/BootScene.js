class BootScene extends Phaser.Scene {
    constructor() {
        super('BootScene');
    }

    create() {
        const generator = new SpriteGenerator(this);
        generator.generateAll();

        // Wait for local pixel font before showing menu; never hang if it fails.
        // A `?fez=<peerId>` link jumps straight into the FEZ WORLD online guest.
        let started = false;
        const startMenu = () => {
            if (started) return;
            started = true;
            let hostId = null;
            try {
                hostId = new URLSearchParams(window.location.search).get('fez');
            } catch (e) {
                hostId = null;
            }
            if (hostId) {
                this.scene.start('FezScene', {
                    playerCount: 2,
                    online: { role: 'guest', hostId }
                });
            } else {
                this.scene.start('MenuScene');
            }
        };
        document.fonts.load('12px "Press Start 2P"').then(startMenu).catch(startMenu);
        this.time.delayedCall(1500, startMenu);
    }
}
