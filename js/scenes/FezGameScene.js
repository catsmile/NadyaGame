// Main game on the FEZ engine: 10 voxel rooms with orthographic 90° world
// rotation, perspective collision, ladders, cubes and doors. Extends FezScene
// (which provides rendering, physics, rotation, local 2P and online co-op).
class FezGameScene extends FezScene {
    constructor() {
        super('FezGameScene');
    }

    init(data) {
        super.init(data);
        this.ROOM_COUNT = 10;
    }

    create() {
        super.create();
        this.titleText.setText('FEZ ADVENTURE');
        this.updateHud();
    }

    updateHud() {
        this.roomText.setText('WORLD 1-' + (this.roomIndex + 1));
        this.cubeText.setText('CUBES ' + this.collectedCubes.size + '/' + this.totalCubes());
        if (this.zoneText) {
            let label = this.room.name || '';
            if (this.room.exit && this.room.exit.needCubes) {
                label += '  -  DOOR NEEDS ' + this.room.exit.needCubes + ' CUBES';
            }
            this.zoneText.setText(label);
        }
    }

    buildRoom(index) {
        if (index < 6) return super.buildRoom(index);

        const X = this.ROOM_X, Y = this.ROOM_Y, Z = this.ROOM_Z;
        const blocks = new Map();
        const ladders = [];
        const add = (x, y, z, type, collide = true) => {
            if (x < 0 || x >= X || y < 0 || y >= Y || z < 0 || z >= Z) return;
            blocks.set(`${x},${y},${z}`, { x, y, z, type, collide });
        };
        const floor = (x0, x1, z0, z1, yTop, thick = 1) => {
            for (let x = x0; x <= x1; x++) {
                for (let z = z0; z <= z1; z++) {
                    add(x, yTop, z, 'grass');
                    for (let dy = 1; dy < thick; dy++) add(x, yTop + dy, z, 'dirt');
                }
            }
        };
        const door = (x, z, yBase) => {
            add(x, yBase - 1, z, 'exit', false);
            add(x, yBase - 2, z, 'exit', false);
        };
        const ladder = (x, z, y0, y1) => {
            for (let y = y0; y <= y1; y++) ladders.push({ x, y, z });
        };

        if (index === 6) {
            // Sky Bridge: a depth staircase of narrow ledges.
            floor(1, 3, 9, 10, 9, 2);
            floor(1, 3, 6, 7, 8, 1);
            floor(1, 3, 3, 4, 7, 1);
            floor(1, 3, 0, 1, 6, 1);
            door(2, 0, 6);
            return {
                name: 'SKY BRIDGE', blocks, ladders,
                start: { x: 2.5, y: 9, z: 9.5 },
                exit: { x: 2.5, z: 0.5, y: 6, axis: 'z' },
                cubes: [
                    { x: 2.5, y: 6.6, z: 6.5 },
                    { x: 2.5, y: 4.6, z: 0.5 }
                ]
            };
        }

        if (index === 7) {
            // Spiral Well: climb, cross in depth, climb again.
            floor(1, 4, 8, 10, 10, 1);
            ladder(2, 9, 4, 9);
            floor(3, 6, 8, 10, 4, 1);
            floor(3, 6, 4, 6, 4, 1);
            door(5, 4, 4);
            return {
                name: 'SPIRAL WELL', blocks, ladders,
                start: { x: 2.5, y: 10, z: 9.5 },
                exit: { x: 5.5, z: 4.5, y: 4, axis: 'x' },
                cubes: [
                    { x: 4.5, y: 2.6, z: 9.0 },
                    { x: 4.5, y: 2.6, z: 5.0 }
                ]
            };
        }

        if (index === 8) {
            // Perspective Gauntlet: rotate to drop, climb, cross the high bridge.
            floor(2, 4, 8, 10, 9, 2);
            floor(2, 4, 2, 7, 10, 1);
            ladder(4, 4, 2, 9);
            floor(5, 8, 2, 5, 3, 1);
            door(7, 3, 3);
            return {
                name: 'PERSPECTIVE GAUNTLET', blocks, ladders,
                start: { x: 3.0, y: 9, z: 9.5 },
                exit: { x: 7.5, z: 3.5, y: 3, axis: 'x' },
                cubes: [
                    { x: 0.0, y: 7.4, z: 8.8 },
                    { x: 6.0, y: 8.3, z: 4.5 },
                    { x: 6.5, y: 1.6, z: 3.2 }
                ]
            };
        }

        // index 9 — Nightmare: tiny ledges and a tall ladder. Almost impossible.
        floor(1, 2, 9, 10, 10, 1);
        ladder(2, 9, 1, 9);
        floor(3, 3, 8, 8, 7, 1);
        floor(4, 4, 6, 6, 5, 1);
        floor(5, 5, 4, 4, 3, 1);
        floor(6, 6, 2, 2, 1, 1);
        door(6, 2, 1);
        return {
            name: 'NIGHTMARE', blocks, ladders,
            start: { x: 1.5, y: 10, z: 9.5 },
            exit: { x: 6.5, z: 2.5, y: 1, axis: 'x', needCubes: 10 },
            cubes: [
                { x: 3.5, y: 5.6, z: 8.5 },
                { x: 5.5, y: 1.6, z: 4.5 }
            ]
        };
    }
}
