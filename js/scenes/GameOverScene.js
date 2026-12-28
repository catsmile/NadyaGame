class GameOverScene extends Phaser.Scene {
    constructor() {
        super('GameOverScene');
    }

    init(data) {
        this.win = (data && data.win) || false;
        this.finalScore = (data && data.score) || 0;
        this.finalCoins = (data && data.coins) || 0;
        // Preserve the mode on restart (previously restart silently switched to 2P).
        this.playerCount = (data && data.playerCount) || 2;
        this.noHunger = !!(data && data.noHunger);
        this.level = (data && data.level) || 1;
        this.flipWorld = !!(data && data.flipWorld);
        const diff = data && data.difficulty;
        this.difficulty = (diff === 'easy' || diff === 'hard' || diff === 'normal')
            ? diff
            : Storage.difficulty();
    }

    create() {
        const cx = GAME_WIDTH / 2;
        const cy = GAME_HEIGHT / 2;
        const touchDevice = TouchControls.isTouchDevice();

        if (this.win) {
            const winTitle = this.level >= TOTAL_LEVELS ? 'ALL LEVELS\nCOMPLETE!' : 'LEVEL\nCOMPLETE!';
            this.add.text(cx, cy - 120, winTitle, {
                fontSize: '28px',
                fontFamily: FONT, padding: FONT_PAD,
                color: '#50d848',
                align: 'center',
                lineSpacing: 8
            }).setOrigin(0.5);

            this.add.text(cx, cy - 30, 'CONGRATULATIONS!', {
                fontSize: '14px',
                fontFamily: FONT, padding: FONT_PAD,
                color: '#f8b800'
            }).setOrigin(0.5);
        } else {
            this.add.text(cx, cy - 100, 'GAME OVER', {
                fontSize: '30px',
                fontFamily: FONT, padding: FONT_PAD,
                color: '#f83800'
            }).setOrigin(0.5);
        }

        this.add.text(cx, cy + 30, 'SCORE ' + String(this.finalScore).padStart(6, '0'), {
            fontSize: '14px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#fcfcfc'
        }).setOrigin(0.5);

        this.add.text(cx, cy + 65, 'COINS ' + this.finalCoins, {
            fontSize: '14px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#f8b800'
        }).setOrigin(0.5);

        const previousBest = Storage.bestScore();
        const isNewBest = this.finalScore > previousBest;
        if (isNewBest) Storage.setBestScore(this.finalScore);
        const best = Math.max(previousBest, this.finalScore);
        this.add.text(cx, cy + 96, 'BEST ' + String(best).padStart(6, '0') + (isNewBest ? '  NEW!' : ''), {
            fontSize: '9px',
            fontFamily: FONT, padding: FONT_PAD,
            color: isNewBest ? '#50d848' : '#acecfc'
        }).setOrigin(0.5);

        const restartText = this.add.text(cx, cy + 140, touchDevice ? 'TAP OR ENTER TO RESTART' : 'PRESS ENTER TO RESTART', {
            fontSize: '10px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#fcfcfc'
        }).setOrigin(0.5);

        this.tweens.add({
            targets: restartText,
            alpha: 0,
            duration: 500,
            yoyo: true,
            repeat: -1
        });

        const menuText = this.add.text(cx, cy + 175, touchDevice ? 'TAP OR ESC FOR MENU' : 'ESC FOR MENU', {
            fontSize: '8px',
            fontFamily: FONT, padding: FONT_PAD,
            color: '#acecfc'
        }).setOrigin(0.5);

        const restart = () => this.scene.start('GameScene', {
            playerCount: this.playerCount,
            noHunger: this.noHunger,
            difficulty: this.difficulty,
            flipWorld: this.flipWorld
        });
        const toMenu = () => this.scene.start('MenuScene');

        // Keyboard
        this.input.keyboard.on('keydown-ENTER', restart);
        this.input.keyboard.on('keydown-SPACE', restart);
        this.input.keyboard.on('keydown-ESC', toMenu);

        // Touch / mouse: generous hit zones around both prompts.
        this.add.zone(cx, cy + 140, 520, 44).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', restart);
        this.add.zone(cx, cy + 175, 360, 34).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', toMenu);
        restartText.setInteractive({ useHandCursor: true }).on('pointerdown', restart);
        menuText.setInteractive({ useHandCursor: true }).on('pointerdown', toMenu);
    }
}
