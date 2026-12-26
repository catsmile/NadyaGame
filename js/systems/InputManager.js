class InputManager {
    constructor(scene) {
        this.scene = scene;

        // Player 1 - Nadya (WASD + Space, E=place, Q=remove)
        this.p1 = {
            left: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
            right: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
            up: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
            down: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
            jump: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
            place: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
            remove: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q)
        };

        // Player 2 - Mark (Arrows + Numpad0/Enter, Numpad1=place, Numpad3=remove)
        this.p2 = {
            left: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
            right: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
            up: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
            down: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
            jump: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.NUMPAD_ZERO),
            jumpAlt: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
            place: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.NUMPAD_ONE),
            remove: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.NUMPAD_THREE)
        };
    }

    getP1() {
        // Keyboard edges first, then touch edges (each touch press fires once).
        const kJumpDown = Phaser.Input.Keyboard.JustDown(this.p1.jump);
        // W is both "shoot" and "climb out of pipe", so read the edge once.
        const kUpDown = Phaser.Input.Keyboard.JustDown(this.p1.up);
        const kDownDown = Phaser.Input.Keyboard.JustDown(this.p1.down);
        const kPlaceDown = Phaser.Input.Keyboard.JustDown(this.p1.place);
        const kRemoveDown = Phaser.Input.Keyboard.JustDown(this.p1.remove);
        const tJumpDown = TouchControls.consumePress('jump');
        const tShootDown = TouchControls.consumePress('shoot');
        const tDownDown = TouchControls.consumePress('down');
        const tPlaceDown = TouchControls.consumePress('place');
        const tRemoveDown = TouchControls.consumePress('remove');

        return {
            left: this.p1.left.isDown || TouchControls.isDown('left'),
            right: this.p1.right.isDown || TouchControls.isDown('right'),
            jump: this.p1.jump.isDown || TouchControls.isDown('jump'),
            jumpJustDown: kJumpDown || tJumpDown,
            shootJustDown: kUpDown || tShootDown,
            upJustDown: kUpDown || tShootDown,
            downJustDown: kDownDown || tDownDown,
            placeJustDown: kPlaceDown || tPlaceDown,
            removeJustDown: kRemoveDown || tRemoveDown
        };
    }

    getP2() {
        const kUpDown = Phaser.Input.Keyboard.JustDown(this.p2.up);
        return {
            left: this.p2.left.isDown,
            right: this.p2.right.isDown,
            jump: this.p2.jump.isDown || this.p2.jumpAlt.isDown,
            jumpJustDown: Phaser.Input.Keyboard.JustDown(this.p2.jump) || Phaser.Input.Keyboard.JustDown(this.p2.jumpAlt),
            shootJustDown: kUpDown,
            upJustDown: kUpDown,
            downJustDown: Phaser.Input.Keyboard.JustDown(this.p2.down),
            placeJustDown: Phaser.Input.Keyboard.JustDown(this.p2.place),
            removeJustDown: Phaser.Input.Keyboard.JustDown(this.p2.remove)
        };
    }
}
