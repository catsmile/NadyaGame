class LevelData {
    static getLevel(level = 1) {
        if (level === 2) return this.getLevel2();
        if (level === 3) return this.getLevel3();
        if (level === 4) return this.getLevel4();
        if (level === 5) return this.getLevel5();
        if (level === 6) return this.getLevel6();
        if (level === 7) return this.getLevel7();
        if (level === 8) return this.getLevel8();
        if (level === 9) return this.getLevel9();
        if (level === 10) return this.getLevel10();
        return this.getLevel1();
    }

    // Compact builder used by levels 5-10.
    static makeBuilder() {
        const E = TILES.EMPTY;
        const G = TILES.GROUND;
        const T = TILES.GROUND_TOP;
        const B = TILES.BRICK;
        const Q = TILES.QUESTION;
        const PT = TILES.PIPE_TL;
        const PR = TILES.PIPE_TR;
        const PB = TILES.PIPE_BL;
        const PD = TILES.PIPE_BR;

        const data = [];
        for (let r = 0; r < LEVEL_ROWS; r++) data[r] = new Array(LEVEL_COLS).fill(E);

        return {
            data,
            ground(startCol, endCol) {
                for (let c = startCol; c <= endCol; c++) {
                    data[12][c] = T;
                    data[13][c] = G;
                }
            },
            pipe(col, height) {
                const topRow = 12 - height;
                data[topRow][col] = PT;
                data[topRow][col + 1] = PR;
                for (let r = topRow + 1; r < 12; r++) {
                    data[r][col] = PB;
                    data[r][col + 1] = PD;
                }
            },
            brickRow(row, startCol, endCol) {
                for (let c = startCol; c <= endCol; c++) data[row][c] = B;
            },
            brick(row, col) {
                data[row][col] = B;
            },
            question(row, col) {
                data[row][col] = Q;
            },
            // Ascending staircase pyramid: h steps, first column col, going dir.
            pyramid(col, h, dir = 1) {
                for (let i = 0; i < h; i++) {
                    for (let j = 0; j <= i; j++) {
                        const c = col + dir * i;
                        if (c >= 0 && c < LEVEL_COLS) data[11 - j][c] = B;
                    }
                }
            }
        };
    }

    static getLevel1() {
        const E = TILES.EMPTY;
        const G = TILES.GROUND;
        const T = TILES.GROUND_TOP;
        const B = TILES.BRICK;
        const Q = TILES.QUESTION;
        const PT = TILES.PIPE_TL;
        const PR = TILES.PIPE_TR;
        const PB = TILES.PIPE_BL;
        const PD = TILES.PIPE_BR;

        // 14 rows x 210 cols
        const data = [];
        for (let r = 0; r < LEVEL_ROWS; r++) {
            data[r] = new Array(LEVEL_COLS).fill(E);
        }

        // Helper: fill ground from row 12-13 (bottom two rows)
        function ground(startCol, endCol) {
            for (let c = startCol; c <= endCol; c++) {
                data[12][c] = T;
                data[13][c] = G;
            }
        }

        // Helper: place a pipe (2 tiles wide, height tiles tall, bottom at row 11)
        function pipe(col, height) {
            const topRow = 12 - height;
            data[topRow][col] = PT;
            data[topRow][col + 1] = PR;
            for (let r = topRow + 1; r < 12; r++) {
                data[r][col] = PB;
                data[r][col + 1] = PD;
            }
        }

        // Helper: horizontal brick row
        function brickRow(row, startCol, endCol) {
            for (let c = startCol; c <= endCol; c++) {
                data[row][c] = B;
            }
        }

        // Helper: question block
        function question(row, col) {
            data[row][col] = Q;
        }

        // ===== SECTION 0-15: Flat ground, intro =====
        ground(0, 15);

        // ===== SECTION 16-25: First ?-blocks and bricks, Goomba =====
        ground(16, 25);
        question(8, 16);
        brickRow(8, 18, 19);
        question(8, 20);
        brickRow(8, 21, 22);
        question(8, 23);

        // ===== SECTION 26-35: Pipes, steps =====
        ground(26, 48);
        pipe(28, 2);
        pipe(32, 3);
        pipe(36, 4);

        // Steps
        data[11][40] = B;
        data[10][41] = B;
        data[11][41] = B;

        // ===== SECTION 36-48: Multiple Goomba, first pit =====
        // Clear pit at 43-44 (was filled by ground(26,48) above)
        for (let c = 43; c <= 44; c++) {
            data[12][c] = E;
            data[13][c] = E;
        }

        // ===== SECTION 49-70: Platform with coins on top, Koopa =====
        ground(45, 70);
        // Floating platform with coins area
        brickRow(6, 52, 58);
        question(6, 54);
        question(6, 56);
        // Lower blocks
        question(9, 50);
        brickRow(9, 60, 63);
        question(9, 61);

        // ===== SECTION 71-90: Series of small platforms over pit =====
        ground(71, 73);
        // Big gap 74-80
        brickRow(9, 75, 76);
        brickRow(9, 78, 79);
        brickRow(8, 81, 82);
        ground(83, 90);
        // Some blocks in this section
        question(6, 84);
        brickRow(6, 85, 87);
        question(6, 88);

        // ===== SECTION 91-120: Pyramid of blocks, ?-blocks =====
        ground(91, 120);

        // Pyramid (step structure)
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j <= i; j++) {
                data[11 - j][95 + i] = B;
            }
        }
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j <= i; j++) {
                data[11 - j][102 - i] = B;
            }
        }

        // ? blocks between pyramids
        question(7, 98);
        question(7, 99);

        // More blocks
        brickRow(8, 105, 110);
        question(8, 106);
        question(8, 108);

        // Pipes
        pipe(113, 2);
        pipe(117, 3);

        // ===== SECTION 121-150: More enemies, coin arch =====
        ground(121, 150);

        // Coin arch (? blocks in arch shape)
        question(9, 125);
        question(8, 126);
        question(7, 127);
        question(7, 128);
        question(7, 129);
        question(8, 130);
        question(9, 131);

        // Bricks
        brickRow(8, 135, 140);
        question(8, 137);

        // Steps
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j <= i; j++) {
                data[11 - j][145 + i] = B;
            }
        }

        // ===== SECTION 151-180: Final challenge: platforms + Goomba =====
        ground(151, 155);
        // Gap
        ground(158, 162);
        brickRow(9, 156, 157);
        // More ground
        ground(163, 180);

        // Elevated platforms
        brickRow(6, 165, 170);
        question(6, 167);
        question(6, 169);

        // Pipe
        pipe(175, 3);

        brickRow(9, 172, 173);

        // ===== SECTION 181-210: Staircase to flag, castle =====
        ground(181, 210);

        // Grand staircase
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j <= i; j++) {
                data[11 - j][190 + i] = B;
            }
        }

        // Flag at column 200, castle starts at 203
        // (Flag placed programmatically in GameScene)

        // Extra question blocks for fire mushroom power-ups (boss fight prep)
        question(8, 30);
        question(9, 35);
        question(7, 45);
        question(8, 48);
        question(9, 58);
        question(7, 64);
        question(8, 69);
        question(9, 72);
        question(7, 85);
        question(8, 90);
        question(9, 94);
        question(8, 100);
        question(7, 104);
        question(9, 108);
        question(8, 115);
        question(9, 120);
        question(7, 133);
        question(8, 145);
        question(9, 155);
        question(8, 163);

        return data;
    }

    static getEnemies(level = 1) {
        if (level === 2) return this.getEnemies2();
        if (level === 3) return this.getEnemies3();
        if (level === 4) return this.getEnemies4();
        if (level === 5) return this.getEnemies5();
        if (level === 6) return this.getEnemies6();
        if (level === 7) return this.getEnemies7();
        if (level === 8) return this.getEnemies8();
        if (level === 9) return this.getEnemies9();
        if (level === 10) return this.getEnemies10();
        return [
            // Section 16-25: intro goombas
            { type: 'goomba', col: 20, row: 11 },
            { type: 'goomba', col: 23, row: 11 },

            // Section 36-48
            { type: 'goomba', col: 38, row: 11 },
            { type: 'goomba', col: 40, row: 11 },
            { type: 'goomba', col: 42, row: 11 },

            // Section 49-70
            { type: 'koopa', col: 55, row: 11 },
            { type: 'goomba', col: 65, row: 11 },
            { type: 'goomba', col: 67, row: 11 },

            // Section 91-120
            { type: 'goomba', col: 93, row: 11 },
            { type: 'koopa', col: 103, row: 11 },
            { type: 'goomba', col: 110, row: 11 },
            { type: 'goomba', col: 112, row: 11 },

            // Section 121-150
            { type: 'goomba', col: 123, row: 11 },
            { type: 'goomba', col: 133, row: 11 },
            { type: 'koopa', col: 142, row: 11 },
            { type: 'goomba', col: 148, row: 11 },

            // Section 151-180
            { type: 'goomba', col: 153, row: 11 },
            { type: 'goomba', col: 160, row: 11 },
            { type: 'koopa', col: 168, row: 5 },
            { type: 'goomba', col: 177, row: 11 },
            { type: 'goomba', col: 179, row: 11 },

            // Section 181-210
            { type: 'goomba', col: 185, row: 11 },
            { type: 'goomba', col: 187, row: 11 }
        ];
    }

    static getCoins(level = 1) {
        if (level === 2) return this.getCoins2();
        if (level === 3) return this.getCoins3();
        if (level === 4) return this.getCoins4();
        if (level === 5) return this.getCoins5();
        if (level === 6) return this.getCoins6();
        if (level === 7) return this.getCoins7();
        if (level === 8) return this.getCoins8();
        if (level === 9) return this.getCoins9();
        if (level === 10) return this.getCoins10();
        return [
            // Section 16-25: above ? blocks
            { col: 19, row: 7 },

            // Section 49-70: coin row on platform
            { col: 53, row: 5 },
            { col: 54, row: 5 },
            { col: 55, row: 5 },
            { col: 56, row: 5 },
            { col: 57, row: 5 },

            // Section 71-90: reward for platforming
            { col: 75, row: 8 },
            { col: 76, row: 8 },
            { col: 78, row: 8 },
            { col: 79, row: 8 },
            { col: 81, row: 7 },
            { col: 82, row: 7 },

            // Section 91-120: between pyramids
            { col: 98, row: 6 },
            { col: 99, row: 6 },
            { col: 107, row: 7 },

            // Section 121-150: scattered
            { col: 136, row: 7 },
            { col: 137, row: 7 },
            { col: 138, row: 7 },
            { col: 139, row: 7 },

            // Section 151-180
            { col: 166, row: 5 },
            { col: 167, row: 5 },
            { col: 168, row: 5 },
            { col: 169, row: 5 },
            { col: 170, row: 5 },

            // Section 181-210: approach
            { col: 183, row: 11 },
            { col: 184, row: 11 },
            { col: 185, row: 10 },
            { col: 186, row: 10 }
        ];
    }

    static getPiranhaPlants(level = 1) {
        if (level === 2) return this.getPiranhaPlants2();
        if (level === 3) return this.getPiranhaPlants3();
        if (level === 4) return this.getPiranhaPlants4();
        if (level === 5) return this.getPiranhaPlants5();
        if (level === 6) return this.getPiranhaPlants6();
        if (level === 7) return this.getPiranhaPlants7();
        if (level === 8) return this.getPiranhaPlants8();
        if (level === 9) return this.getPiranhaPlants9();
        if (level === 10) return this.getPiranhaPlants10();
        // col = left column of pipe, topRow = row of the pipe top
        // Pipes: pipe(28,2)→top=10, pipe(32,3)→top=9, pipe(36,4)→top=8
        // pipe(113,2)→top=10, pipe(117,3)→top=9, pipe(175,3)→top=9
        return [
            { col: 32, topRow: 9 },
            { col: 36, topRow: 8 },
            { col: 113, topRow: 10 },
            { col: 117, topRow: 9 },
            { col: 175, topRow: 9 }
        ];
    }

    static getInvaders(level = 1) {
        if (level === 2) return this.getInvaders2();
        if (level === 3) return this.getInvaders3();
        if (level === 4) return this.getInvaders4();
        if (level === 5) return this.getInvaders5();
        if (level === 6) return this.getInvaders6();
        if (level === 7) return this.getInvaders7();
        if (level === 8) return this.getInvaders8();
        if (level === 9) return this.getInvaders9();
        if (level === 10) return this.getInvaders10();
        return [
            { col: 40, row: 2 },
            { col: 80, row: 3 },
            { col: 130, row: 2 },
            { col: 170, row: 3 }
        ];
    }

    static getDecorations(level = 1) {
        if (level === 2) return this.getDecorations2();
        if (level === 3) return this.getDecorations3();
        if (level === 4) return this.getDecorations4();
        if (level === 5) return this.getDecorations5();
        if (level === 6) return this.getDecorations6();
        if (level === 7) return this.getDecorations7();
        if (level === 8) return this.getDecorations8();
        if (level === 9) return this.getDecorations9();
        if (level === 10) return this.getDecorations10();
        return [
            { type: 'cloud', col: 8, row: 2 },
            { type: 'cloud', col: 28, row: 1 },
            { type: 'cloud', col: 55, row: 2 },
            { type: 'cloud', col: 80, row: 1 },
            { type: 'cloud', col: 105, row: 2 },
            { type: 'cloud', col: 130, row: 1 },
            { type: 'cloud', col: 160, row: 2 },
            { type: 'cloud', col: 190, row: 1 },

            { type: 'bush', col: 5, row: 11 },
            { type: 'bush', col: 48, row: 11 },
            { type: 'bush', col: 100, row: 11 },
            { type: 'bush', col: 155, row: 11 },

            { type: 'hill', col: 0, row: 10 },
            { type: 'hill', col: 60, row: 10 },
            { type: 'hill', col: 120, row: 10 },
            { type: 'hill', col: 180, row: 10 }
        ];
    }

    // =====================================================================
    // LEVEL 2 — "Pipes & Platforms"
    // =====================================================================
    static getLevel2() {
        const E = TILES.EMPTY;
        const G = TILES.GROUND;
        const T = TILES.GROUND_TOP;
        const B = TILES.BRICK;
        const Q = TILES.QUESTION;
        const PT = TILES.PIPE_TL;
        const PR = TILES.PIPE_TR;
        const PB = TILES.PIPE_BL;
        const PD = TILES.PIPE_BR;

        const data = [];
        for (let r = 0; r < LEVEL_ROWS; r++) {
            data[r] = new Array(LEVEL_COLS).fill(E);
        }

        function ground(startCol, endCol) {
            for (let c = startCol; c <= endCol; c++) {
                data[12][c] = T;
                data[13][c] = G;
            }
        }

        function pipe(col, height) {
            const topRow = 12 - height;
            data[topRow][col] = PT;
            data[topRow][col + 1] = PR;
            for (let r = topRow + 1; r < 12; r++) {
                data[r][col] = PB;
                data[r][col + 1] = PD;
            }
        }

        function brickRow(row, startCol, endCol) {
            for (let c = startCol; c <= endCol; c++) {
                data[row][c] = B;
            }
        }

        function question(row, col) {
            data[row][col] = Q;
        }

        // Ground with gaps at 21-23, 46-48, 73-75, 101-103, 136-138, 179-180
        ground(0, 20);
        ground(24, 45);
        ground(49, 72);
        ground(76, 100);
        ground(104, 135);
        ground(139, 178);
        ground(181, 209);

        // Section A 0-20: intro ? blocks
        question(8, 8);
        brickRow(8, 9, 11);
        question(8, 12);
        question(6, 10);

        // Section B 24-45: pipes
        pipe(26, 2);
        pipe(30, 4);
        brickRow(8, 34, 38);
        question(8, 36);
        pipe(41, 3);

        // Section C 49-72: high and low platforms
        brickRow(6, 52, 58);
        question(6, 54);
        question(6, 56);
        brickRow(9, 62, 66);
        question(9, 64);
        pipe(69, 2);

        // Section D 76-100: mini pyramid, blocks, pipes
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j <= i; j++) {
                data[11 - j][79 + i] = B;
            }
        }
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j <= i; j++) {
                data[11 - j][84 - i] = B;
            }
        }
        question(7, 86);
        question(7, 87);
        brickRow(8, 88, 91);
        question(8, 89);
        question(8, 91);
        pipe(92, 4);
        pipe(97, 2);

        // Section E 104-135: floating platforms and pipes
        brickRow(8, 108, 112);
        question(8, 110);
        brickRow(7, 116, 120);
        question(7, 118);
        pipe(126, 3);
        pipe(130, 2);

        // Section F 139-178: sky platforms
        brickRow(6, 142, 146);
        question(6, 144);
        brickRow(6, 150, 154);
        question(6, 152);
        brickRow(6, 158, 162);
        question(6, 160);
        brickRow(8, 166, 169);
        question(8, 167);
        pipe(170, 3);

        // Section G 181-210: staircase to flag
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j <= i; j++) {
                data[11 - j][190 + i] = B;
            }
        }

        return data;
    }

    static getEnemies2() {
        return [
            { type: 'goomba', col: 33, row: 11 },
            { type: 'goomba', col: 39, row: 11 },
            { type: 'koopa', col: 44, row: 11 },

            { type: 'goomba', col: 60, row: 11 },
            { type: 'koopa', col: 66, row: 11 },
            { type: 'goomba', col: 71, row: 11 },

            { type: 'goomba', col: 77, row: 11 },
            { type: 'goomba', col: 87, row: 11 },
            { type: 'koopa', col: 95, row: 11 },
            { type: 'goomba', col: 99, row: 11 },

            { type: 'goomba', col: 106, row: 11 },
            { type: 'goomba', col: 115, row: 11 },
            { type: 'koopa', col: 123, row: 11 },
            { type: 'goomba', col: 129, row: 11 },
            { type: 'goomba', col: 133, row: 11 },

            { type: 'goomba', col: 141, row: 11 },
            { type: 'goomba', col: 148, row: 11 },
            { type: 'koopa', col: 156, row: 11 },
            { type: 'goomba', col: 164, row: 11 },
            { type: 'goomba', col: 175, row: 11 },
            { type: 'goomba', col: 177, row: 11 },

            { type: 'goomba', col: 184, row: 11 },
            { type: 'koopa', col: 186, row: 11 },
            { type: 'goomba', col: 189, row: 11 }
        ];
    }

    static getCoins2() {
        return [
            { col: 9, row: 7 },
            { col: 11, row: 7 },
            { col: 14, row: 10 },
            { col: 16, row: 10 },

            { col: 28, row: 9 },
            { col: 32, row: 7 },
            { col: 35, row: 7 },
            { col: 37, row: 7 },
            { col: 43, row: 7 },

            { col: 53, row: 5 },
            { col: 54, row: 5 },
            { col: 55, row: 5 },
            { col: 56, row: 5 },
            { col: 57, row: 5 },
            { col: 63, row: 8 },
            { col: 64, row: 8 },
            { col: 65, row: 8 },

            { col: 80, row: 9 },
            { col: 81, row: 8 },
            { col: 82, row: 8 },
            { col: 83, row: 9 },
            { col: 89, row: 7 },
            { col: 90, row: 7 },
            { col: 94, row: 7 },
            { col: 100, row: 9 },

            { col: 109, row: 7 },
            { col: 111, row: 7 },
            { col: 117, row: 6 },
            { col: 118, row: 6 },
            { col: 119, row: 6 },
            { col: 124, row: 7 },
            { col: 128, row: 8 },
            { col: 132, row: 9 },

            { col: 140, row: 10 },
            { col: 141, row: 10 },
            { col: 143, row: 5 },
            { col: 144, row: 5 },
            { col: 145, row: 5 },
            { col: 151, row: 5 },
            { col: 152, row: 5 },
            { col: 153, row: 5 },
            { col: 159, row: 5 },
            { col: 160, row: 5 },
            { col: 161, row: 5 },
            { col: 167, row: 7 },
            { col: 168, row: 7 },

            { col: 183, row: 10 },
            { col: 184, row: 10 },
            { col: 185, row: 10 }
        ];
    }

    static getPiranhaPlants2() {
        return [
            { col: 30, topRow: 8 },
            { col: 41, topRow: 9 },
            { col: 92, topRow: 8 },
            { col: 97, topRow: 10 },
            { col: 126, topRow: 9 },
            { col: 170, topRow: 9 }
        ];
    }

    static getInvaders2() {
        return [
            { col: 35, row: 2 },
            { col: 70, row: 3 },
            { col: 110, row: 2 },
            { col: 145, row: 3 },
            { col: 175, row: 2 }
        ];
    }

    static getDecorations2() {
        return [
            { type: 'cloud', col: 6, row: 2 },
            { type: 'cloud', col: 34, row: 1 },
            { type: 'cloud', col: 62, row: 2 },
            { type: 'cloud', col: 92, row: 1 },
            { type: 'cloud', col: 122, row: 2 },
            { type: 'cloud', col: 152, row: 1 },
            { type: 'cloud', col: 184, row: 2 },

            { type: 'bush', col: 4, row: 11 },
            { type: 'bush', col: 52, row: 11 },
            { type: 'bush', col: 105, row: 11 },
            { type: 'bush', col: 158, row: 11 },

            { type: 'hill', col: 0, row: 10 },
            { type: 'hill', col: 58, row: 10 },
            { type: 'hill', col: 118, row: 10 },
            { type: 'hill', col: 178, row: 10 }
        ];
    }

    // =====================================================================
    // LEVEL 3 — "The Gauntlet"
    // =====================================================================
    static getLevel3() {
        const E = TILES.EMPTY;
        const G = TILES.GROUND;
        const T = TILES.GROUND_TOP;
        const B = TILES.BRICK;
        const Q = TILES.QUESTION;
        const PT = TILES.PIPE_TL;
        const PR = TILES.PIPE_TR;
        const PB = TILES.PIPE_BL;
        const PD = TILES.PIPE_BR;

        const data = [];
        for (let r = 0; r < LEVEL_ROWS; r++) {
            data[r] = new Array(LEVEL_COLS).fill(E);
        }

        function ground(startCol, endCol) {
            for (let c = startCol; c <= endCol; c++) {
                data[12][c] = T;
                data[13][c] = G;
            }
        }

        function pipe(col, height) {
            const topRow = 12 - height;
            data[topRow][col] = PT;
            data[topRow][col + 1] = PR;
            for (let r = topRow + 1; r < 12; r++) {
                data[r][col] = PB;
                data[r][col + 1] = PD;
            }
        }

        function brickRow(row, startCol, endCol) {
            for (let c = startCol; c <= endCol; c++) {
                data[row][c] = B;
            }
        }

        function question(row, col) {
            data[row][col] = Q;
        }

        // Ground with gaps at 19-22, 47-51, 79-83, 109-113, 141-145, 177-180
        ground(0, 18);
        ground(23, 46);
        ground(52, 78);
        ground(84, 108);
        ground(114, 140);
        ground(146, 176);
        ground(181, 209);

        // Stepping bricks over the gaps
        brickRow(10, 20, 22);
        brickRow(10, 48, 50);
        brickRow(10, 80, 82);
        brickRow(10, 110, 112);
        brickRow(10, 142, 144);
        brickRow(10, 178, 180);

        // Section A 0-18: intro
        question(8, 7);
        brickRow(8, 8, 11);
        question(8, 9);
        question(6, 10);

        // Section B 23-46: pipe corridor
        pipe(25, 3);
        brickRow(7, 28, 30);
        question(7, 29);
        pipe(33, 4);
        pipe(40, 2);

        // Section C 52-78: twin pyramids
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j <= i; j++) {
                data[11 - j][54 + i] = B;
            }
        }
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j <= i; j++) {
                data[11 - j][64 - i] = B;
            }
        }
        question(8, 58);
        question(8, 59);
        question(8, 60);
        brickRow(8, 67, 72);
        question(8, 69);
        question(8, 71);
        pipe(74, 2);

        // Section D 84-108: platforms and pipes
        brickRow(6, 88, 94);
        question(6, 90);
        question(6, 92);
        brickRow(8, 96, 99);
        question(8, 97);
        pipe(101, 2);
        pipe(105, 3);

        // Section E 114-140: triple pipes and platform
        pipe(116, 4);
        pipe(121, 3);
        pipe(126, 2);
        brickRow(6, 130, 135);
        question(6, 132);
        question(6, 134);

        // Section F 146-176: sky platforms and pipe
        brickRow(6, 148, 152);
        question(6, 150);
        brickRow(6, 156, 160);
        question(6, 158);
        brickRow(7, 164, 168);
        question(7, 166);
        pipe(170, 3);

        // Section G 181-210: staircase to flag
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j <= i; j++) {
                data[11 - j][190 + i] = B;
            }
        }

        return data;
    }

    static getEnemies3() {
        return [
            { type: 'goomba', col: 14, row: 11 },
            { type: 'goomba', col: 16, row: 11 },

            { type: 'goomba', col: 29, row: 11 },
            { type: 'goomba', col: 38, row: 11 },
            { type: 'koopa', col: 44, row: 11 },

            { type: 'goomba', col: 53, row: 11 },
            { type: 'goomba', col: 66, row: 11 },
            { type: 'koopa', col: 73, row: 11 },
            { type: 'goomba', col: 77, row: 11 },

            { type: 'goomba', col: 85, row: 11 },
            { type: 'goomba', col: 95, row: 11 },
            { type: 'goomba', col: 100, row: 11 },
            { type: 'koopa', col: 107, row: 11 },

            { type: 'goomba', col: 119, row: 11 },
            { type: 'goomba', col: 124, row: 11 },
            { type: 'koopa', col: 129, row: 11 },
            { type: 'goomba', col: 137, row: 11 },

            { type: 'goomba', col: 147, row: 11 },
            { type: 'goomba', col: 154, row: 11 },
            { type: 'koopa', col: 162, row: 11 },
            { type: 'goomba', col: 165, row: 11 },
            { type: 'goomba', col: 173, row: 11 },
            { type: 'goomba', col: 175, row: 11 },

            { type: 'goomba', col: 183, row: 11 },
            { type: 'koopa', col: 185, row: 11 },
            { type: 'goomba', col: 187, row: 11 },
            { type: 'goomba', col: 189, row: 11 }
        ];
    }

    static getCoins3() {
        return [
            { col: 10, row: 5 },

            { col: 28, row: 8 },
            { col: 30, row: 8 },
            { col: 36, row: 7 },
            { col: 38, row: 7 },
            { col: 43, row: 9 },

            { col: 54, row: 10 },
            { col: 55, row: 9 },
            { col: 56, row: 8 },
            { col: 57, row: 7 },
            { col: 61, row: 7 },
            { col: 62, row: 8 },
            { col: 63, row: 9 },
            { col: 64, row: 10 },
            { col: 68, row: 7 },
            { col: 69, row: 7 },
            { col: 70, row: 7 },
            { col: 72, row: 7 },
            { col: 76, row: 9 },

            { col: 89, row: 5 },
            { col: 90, row: 5 },
            { col: 91, row: 5 },
            { col: 92, row: 5 },
            { col: 93, row: 5 },
            { col: 98, row: 7 },
            { col: 103, row: 9 },
            { col: 108, row: 9 },

            { col: 119, row: 7 },
            { col: 124, row: 8 },
            { col: 128, row: 9 },
            { col: 131, row: 5 },
            { col: 133, row: 5 },
            { col: 135, row: 5 },

            { col: 149, row: 5 },
            { col: 150, row: 5 },
            { col: 151, row: 5 },
            { col: 157, row: 5 },
            { col: 158, row: 5 },
            { col: 159, row: 5 },
            { col: 165, row: 6 },
            { col: 166, row: 6 },
            { col: 167, row: 6 },
            { col: 173, row: 8 },

            { col: 183, row: 10 },
            { col: 184, row: 10 },
            { col: 185, row: 10 }
        ];
    }

    static getPiranhaPlants3() {
        return [
            { col: 25, topRow: 9 },
            { col: 33, topRow: 8 },
            { col: 74, topRow: 10 },
            { col: 105, topRow: 9 },
            { col: 116, topRow: 8 },
            { col: 121, topRow: 9 },
            { col: 126, topRow: 10 },
            { col: 170, topRow: 9 }
        ];
    }

    static getInvaders3() {
        return [
            { col: 30, row: 2 },
            { col: 60, row: 3 },
            { col: 95, row: 2 },
            { col: 125, row: 3 },
            { col: 160, row: 2 },
            { col: 185, row: 3 }
        ];
    }

    static getDecorations3() {
        return [
            { type: 'cloud', col: 8, row: 1 },
            { type: 'cloud', col: 36, row: 2 },
            { type: 'cloud', col: 66, row: 1 },
            { type: 'cloud', col: 96, row: 2 },
            { type: 'cloud', col: 126, row: 1 },
            { type: 'cloud', col: 156, row: 2 },
            { type: 'cloud', col: 188, row: 1 },

            { type: 'bush', col: 6, row: 11 },
            { type: 'bush', col: 60, row: 11 },
            { type: 'bush', col: 120, row: 11 },
            { type: 'bush', col: 182, row: 11 },

            { type: 'hill', col: 2, row: 10 },
            { type: 'hill', col: 68, row: 10 },
            { type: 'hill', col: 134, row: 10 },
            { type: 'hill', col: 170, row: 10 }
        ];
    }

    // =====================================================================
    // LEVEL 4 — "Final Castle"
    // =====================================================================
    static getLevel4() {
        const E = TILES.EMPTY;
        const G = TILES.GROUND;
        const T = TILES.GROUND_TOP;
        const B = TILES.BRICK;
        const Q = TILES.QUESTION;
        const PT = TILES.PIPE_TL;
        const PR = TILES.PIPE_TR;
        const PB = TILES.PIPE_BL;
        const PD = TILES.PIPE_BR;

        const data = [];
        for (let r = 0; r < LEVEL_ROWS; r++) {
            data[r] = new Array(LEVEL_COLS).fill(E);
        }

        function ground(startCol, endCol) {
            for (let c = startCol; c <= endCol; c++) {
                data[12][c] = T;
                data[13][c] = G;
            }
        }

        function pipe(col, height) {
            const topRow = 12 - height;
            data[topRow][col] = PT;
            data[topRow][col + 1] = PR;
            for (let r = topRow + 1; r < 12; r++) {
                data[r][col] = PB;
                data[r][col + 1] = PD;
            }
        }

        function brickRow(row, startCol, endCol) {
            for (let c = startCol; c <= endCol; c++) {
                data[row][c] = B;
            }
        }

        function question(row, col) {
            data[row][col] = Q;
        }

        // Ground with gaps at 17-21, 45-50, 76-82, 107-113, 137-143, 173-177
        ground(0, 16);
        ground(22, 44);
        ground(51, 75);
        ground(83, 106);
        ground(114, 136);
        ground(144, 172);
        ground(178, 209);

        // Stepping bricks over the gaps
        brickRow(10, 18, 20);
        brickRow(10, 46, 49);
        brickRow(10, 77, 80);
        brickRow(10, 108, 111);
        brickRow(10, 138, 141);
        brickRow(10, 174, 176);

        // Section A 0-16: intro
        question(8, 6);
        brickRow(8, 7, 10);
        question(8, 8);
        question(6, 9);

        // Section B 22-44: pipe wall
        pipe(24, 3);
        pipe(29, 4);
        pipe(34, 2);
        brickRow(6, 37, 42);
        question(6, 39);
        question(6, 41);

        // Section C 51-75: blocks, steps, pipes
        brickRow(8, 53, 58);
        question(8, 55);
        question(8, 57);
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j <= i; j++) {
                data[11 - j][61 + i] = B;
            }
        }
        pipe(67, 3);
        pipe(71, 2);

        // Section D 83-106: high platforms and pipe
        brickRow(6, 86, 91);
        question(6, 88);
        question(6, 90);
        brickRow(6, 95, 100);
        question(6, 97);
        question(6, 99);
        pipe(103, 3);

        // Section E 114-136: triple pipes and platform
        pipe(115, 4);
        pipe(120, 3);
        pipe(125, 2);
        brickRow(8, 128, 133);
        question(8, 130);
        question(8, 132);

        // Section F 144-172: sky platforms and pipe
        brickRow(6, 146, 151);
        question(6, 148);
        question(6, 150);
        brickRow(6, 155, 160);
        question(6, 157);
        question(6, 159);
        pipe(163, 3);
        brickRow(8, 166, 171);
        question(8, 168);
        question(8, 170);

        // Section G 178-210: staircase to flag
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j <= i; j++) {
                data[11 - j][190 + i] = B;
            }
        }

        return data;
    }

    static getEnemies4() {
        return [
            { type: 'goomba', col: 13, row: 11 },
            { type: 'goomba', col: 15, row: 11 },

            { type: 'goomba', col: 27, row: 11 },
            { type: 'goomba', col: 32, row: 11 },
            { type: 'koopa', col: 36, row: 11 },
            { type: 'goomba', col: 43, row: 11 },

            { type: 'goomba', col: 52, row: 11 },
            { type: 'koopa', col: 59, row: 11 },
            { type: 'goomba', col: 60, row: 11 },
            { type: 'goomba', col: 66, row: 11 },
            { type: 'koopa', col: 74, row: 11 },

            { type: 'goomba', col: 84, row: 11 },
            { type: 'goomba', col: 93, row: 11 },
            { type: 'koopa', col: 102, row: 11 },
            { type: 'goomba', col: 105, row: 11 },

            { type: 'goomba', col: 118, row: 11 },
            { type: 'goomba', col: 123, row: 11 },
            { type: 'koopa', col: 127, row: 11 },
            { type: 'goomba', col: 135, row: 11 },

            { type: 'goomba', col: 145, row: 11 },
            { type: 'goomba', col: 153, row: 11 },
            { type: 'koopa', col: 162, row: 11 },
            { type: 'goomba', col: 166, row: 11 },
            { type: 'koopa', col: 172, row: 11 },

            { type: 'goomba', col: 179, row: 11 },
            { type: 'koopa', col: 181, row: 11 },
            { type: 'goomba', col: 183, row: 11 },
            { type: 'goomba', col: 185, row: 11 },
            { type: 'koopa', col: 187, row: 11 },
            { type: 'goomba', col: 189, row: 11 }
        ];
    }

    static getCoins4() {
        return [
            { col: 7, row: 10 },
            { col: 9, row: 10 },
            { col: 10, row: 7 },
            { col: 11, row: 10 },

            { col: 27, row: 8 },
            { col: 32, row: 7 },
            { col: 38, row: 5 },
            { col: 39, row: 5 },
            { col: 40, row: 5 },
            { col: 41, row: 5 },

            { col: 54, row: 7 },
            { col: 56, row: 7 },
            { col: 58, row: 7 },
            { col: 61, row: 10 },
            { col: 62, row: 9 },
            { col: 63, row: 8 },
            { col: 64, row: 7 },
            { col: 69, row: 8 },
            { col: 73, row: 9 },

            { col: 87, row: 5 },
            { col: 89, row: 5 },
            { col: 91, row: 5 },
            { col: 96, row: 5 },
            { col: 98, row: 5 },
            { col: 100, row: 5 },
            { col: 105, row: 8 },

            { col: 118, row: 7 },
            { col: 123, row: 8 },
            { col: 127, row: 9 },
            { col: 129, row: 7 },
            { col: 131, row: 7 },
            { col: 133, row: 7 },

            { col: 147, row: 5 },
            { col: 149, row: 5 },
            { col: 151, row: 5 },
            { col: 154, row: 9 },
            { col: 156, row: 5 },
            { col: 158, row: 5 },
            { col: 160, row: 5 },
            { col: 165, row: 8 },
            { col: 167, row: 7 },
            { col: 169, row: 7 },
            { col: 171, row: 7 },

            { col: 180, row: 10 },
            { col: 182, row: 10 },
            { col: 184, row: 10 }
        ];
    }

    static getPiranhaPlants4() {
        return [
            { col: 24, topRow: 9 },
            { col: 29, topRow: 8 },
            { col: 34, topRow: 10 },
            { col: 67, topRow: 9 },
            { col: 103, topRow: 9 },
            { col: 115, topRow: 8 },
            { col: 120, topRow: 9 },
            { col: 125, topRow: 10 },
            { col: 163, topRow: 9 }
        ];
    }

    static getInvaders4() {
        return [
            { col: 30, row: 2 },
            { col: 55, row: 3 },
            { col: 90, row: 2 },
            { col: 130, row: 3 },
            { col: 160, row: 2 },
            { col: 185, row: 3 }
        ];
    }

    static getDecorations4() {
        return [
            { type: 'cloud', col: 5, row: 2 },
            { type: 'cloud', col: 32, row: 1 },
            { type: 'cloud', col: 60, row: 2 },
            { type: 'cloud', col: 90, row: 1 },
            { type: 'cloud', col: 120, row: 2 },
            { type: 'cloud', col: 150, row: 1 },
            { type: 'cloud', col: 186, row: 2 },

            { type: 'bush', col: 3, row: 11 },
            { type: 'bush', col: 54, row: 11 },
            { type: 'bush', col: 116, row: 11 },
            { type: 'bush', col: 180, row: 11 },

            { type: 'hill', col: 0, row: 10 },
            { type: 'hill', col: 62, row: 10 },
            { type: 'hill', col: 124, row: 10 },
            { type: 'hill', col: 176, row: 10 }
        ];
    }

    // =====================================================================
    // LEVEL 5 — "Sky Bridges"
    // =====================================================================
    static getLevel5() {
        const b = this.makeBuilder();
        b.ground(0, 18);
        b.ground(24, 44);
        b.ground(50, 72);
        b.ground(80, 104);
        b.ground(110, 134);
        b.ground(141, 178);
        b.ground(181, 209);

        b.brickRow(10, 20, 22);
        b.brickRow(9, 46, 47);
        b.brickRow(9, 74, 76);
        b.brickRow(9, 106, 107);
        b.brickRow(9, 136, 138);

        b.question(8, 7);
        b.brickRow(8, 8, 10);
        b.question(8, 9);
        b.question(6, 10);

        b.pipe(26, 3);
        b.pipe(31, 4);
        b.pipe(36, 2);
        b.brickRow(7, 39, 43);
        b.question(7, 41);

        b.brickRow(6, 52, 57);
        b.question(6, 54);
        b.question(6, 56);
        b.brickRow(9, 60, 64);
        b.question(9, 62);
        b.pipe(68, 3);

        b.pyramid(82, 3, 1);
        b.brickRow(8, 88, 93);
        b.question(8, 90);
        b.question(8, 92);
        b.pipe(96, 4);
        b.pipe(100, 2);

        b.brickRow(6, 112, 118);
        b.question(6, 114);
        b.question(6, 116);
        b.brickRow(6, 122, 128);
        b.question(6, 124);
        b.question(6, 126);
        b.pipe(131, 3);

        b.pipe(143, 2);
        b.brickRow(9, 147, 151);
        b.question(9, 149);
        b.brickRow(9, 155, 159);
        b.question(9, 157);
        b.pipe(163, 4);
        b.brickRow(6, 168, 173);
        b.question(6, 170);
        b.question(6, 172);

        b.pyramid(190, 8, 1);
        return b.data;
    }

    static getEnemies5() {
        return [
            { type: 'goomba', col: 29, row: 11 }, { type: 'goomba', col: 34, row: 11 },
            { type: 'koopa', col: 38, row: 11 }, { type: 'goomba', col: 44, row: 11 },
            { type: 'goomba', col: 59, row: 11 }, { type: 'koopa', col: 65, row: 11 },
            { type: 'goomba', col: 66, row: 11 }, { type: 'goomba', col: 71, row: 11 },
            { type: 'goomba', col: 81, row: 11 }, { type: 'goomba', col: 87, row: 11 },
            { type: 'koopa', col: 95, row: 11 }, { type: 'goomba', col: 99, row: 11 },
            { type: 'koopa', col: 103, row: 11 },
            { type: 'goomba', col: 111, row: 11 }, { type: 'goomba', col: 120, row: 11 },
            { type: 'koopa', col: 129, row: 11 }, { type: 'goomba', col: 133, row: 11 },
            { type: 'goomba', col: 145, row: 11 }, { type: 'goomba', col: 153, row: 11 },
            { type: 'goomba', col: 161, row: 11 }, { type: 'goomba', col: 166, row: 11 },
            { type: 'goomba', col: 175, row: 11 }, { type: 'koopa', col: 177, row: 11 },
            { type: 'goomba', col: 183, row: 11 }, { type: 'koopa', col: 185, row: 11 },
            { type: 'goomba', col: 187, row: 11 }, { type: 'goomba', col: 189, row: 11 }
        ];
    }

    static getCoins5() {
        return [
            { col: 8, row: 10 }, { col: 10, row: 10 }, { col: 12, row: 10 },
            { col: 40, row: 6 }, { col: 41, row: 6 }, { col: 42, row: 6 },
            { col: 53, row: 5 }, { col: 55, row: 5 }, { col: 57, row: 5 },
            { col: 61, row: 8 }, { col: 63, row: 8 }, { col: 66, row: 10 }, { col: 71, row: 10 },
            { col: 82, row: 10 }, { col: 83, row: 9 }, { col: 84, row: 8 },
            { col: 89, row: 7 }, { col: 91, row: 7 }, { col: 94, row: 7 },
            { col: 113, row: 5 }, { col: 115, row: 5 }, { col: 117, row: 5 },
            { col: 123, row: 5 }, { col: 125, row: 5 }, { col: 127, row: 5 },
            { col: 148, row: 8 }, { col: 150, row: 8 }, { col: 156, row: 8 }, { col: 158, row: 8 },
            { col: 169, row: 5 }, { col: 171, row: 5 }, { col: 173, row: 5 },
            { col: 183, row: 10 }, { col: 185, row: 10 }, { col: 187, row: 10 }
        ];
    }

    static getPiranhaPlants5() {
        return [
            { col: 26, topRow: 9 }, { col: 31, topRow: 8 }, { col: 36, topRow: 10 },
            { col: 68, topRow: 9 }, { col: 96, topRow: 8 }, { col: 100, topRow: 10 },
            { col: 131, topRow: 9 }, { col: 143, topRow: 10 }, { col: 163, topRow: 8 }
        ];
    }

    static getInvaders5() {
        return [
            { col: 30, row: 2 }, { col: 55, row: 3 }, { col: 85, row: 2 },
            { col: 115, row: 3 }, { col: 150, row: 2 }, { col: 180, row: 3 }
        ];
    }

    static getDecorations5() {
        return [
            { type: 'cloud', col: 8, row: 2 }, { type: 'cloud', col: 35, row: 1 },
            { type: 'cloud', col: 65, row: 2 }, { type: 'cloud', col: 95, row: 1 },
            { type: 'cloud', col: 125, row: 2 }, { type: 'cloud', col: 160, row: 1 },
            { type: 'cloud', col: 190, row: 2 },
            { type: 'bush', col: 5, row: 11 }, { type: 'bush', col: 58, row: 11 },
            { type: 'bush', col: 118, row: 11 }, { type: 'bush', col: 166, row: 11 },
            { type: 'hill', col: 0, row: 10 }, { type: 'hill', col: 62, row: 10 },
            { type: 'hill', col: 128, row: 10 }, { type: 'hill', col: 182, row: 10 }
        ];
    }

    // =====================================================================
    // LEVEL 6 — "Pipe Maze"
    // =====================================================================
    static getLevel6() {
        const b = this.makeBuilder();
        b.ground(0, 16);
        b.ground(22, 40);
        b.ground(47, 68);
        b.ground(76, 98);
        b.ground(106, 128);
        b.ground(135, 160);
        b.ground(168, 209);

        b.brickRow(10, 18, 20);
        b.brickRow(9, 42, 44);
        b.brickRow(9, 70, 72);
        b.brickRow(9, 100, 102);
        b.brickRow(10, 130, 132);
        b.brickRow(9, 162, 164);

        b.question(8, 6);
        b.brickRow(8, 7, 10);
        b.question(8, 8);

        b.pipe(24, 3); b.pipe(28, 4); b.pipe(33, 2); b.pipe(36, 3);

        b.pipe(49, 4);
        b.brickRow(7, 53, 58);
        b.question(7, 55); b.question(7, 57);
        b.pipe(60, 3); b.pipe(64, 2);

        b.brickRow(6, 78, 84);
        b.question(6, 80); b.question(6, 82);
        b.pyramid(87, 3, 1);
        b.pipe(93, 3); b.pipe(96, 2);

        b.pipe(108, 3); b.pipe(112, 2);
        b.brickRow(9, 115, 120);
        b.question(9, 117); b.question(9, 119);
        b.pipe(122, 4); b.pipe(126, 2);

        b.pipe(137, 4); b.pipe(142, 3); b.pipe(147, 2);
        b.brickRow(6, 151, 157);
        b.question(6, 153); b.question(6, 155);
        b.pipe(159, 4);

        b.pyramid(190, 8, 1);
        return b.data;
    }

    static getEnemies6() {
        return [
            { type: 'goomba', col: 12, row: 11 }, { type: 'goomba', col: 14, row: 11 },
            { type: 'goomba', col: 31, row: 11 }, { type: 'goomba', col: 39, row: 11 },
            { type: 'goomba', col: 52, row: 11 }, { type: 'koopa', col: 59, row: 11 },
            { type: 'goomba', col: 63, row: 11 }, { type: 'goomba', col: 67, row: 11 },
            { type: 'goomba', col: 77, row: 11 }, { type: 'goomba', col: 85, row: 11 },
            { type: 'koopa', col: 91, row: 11 }, { type: 'goomba', col: 92, row: 11 },
            { type: 'goomba', col: 95, row: 11 },
            { type: 'goomba', col: 111, row: 11 }, { type: 'goomba', col: 121, row: 11 },
            { type: 'goomba', col: 125, row: 11 }, { type: 'koopa', col: 128, row: 11 },
            { type: 'goomba', col: 140, row: 11 }, { type: 'goomba', col: 145, row: 11 },
            { type: 'koopa', col: 150, row: 11 }, { type: 'goomba', col: 158, row: 11 },
            { type: 'goomba', col: 170, row: 11 }, { type: 'koopa', col: 173, row: 11 },
            { type: 'goomba', col: 176, row: 11 }, { type: 'goomba', col: 178, row: 11 },
            { type: 'koopa', col: 181, row: 11 }, { type: 'goomba', col: 184, row: 11 },
            { type: 'goomba', col: 187, row: 11 }, { type: 'koopa', col: 189, row: 11 }
        ];
    }

    static getCoins6() {
        return [
            { col: 7, row: 10 }, { col: 9, row: 10 }, { col: 11, row: 10 },
            { col: 26, row: 8 }, { col: 31, row: 7 }, { col: 34, row: 9 }, { col: 38, row: 8 },
            { col: 51, row: 7 }, { col: 54, row: 6 }, { col: 56, row: 6 }, { col: 58, row: 6 },
            { col: 62, row: 8 }, { col: 66, row: 9 },
            { col: 79, row: 5 }, { col: 81, row: 5 }, { col: 83, row: 5 },
            { col: 87, row: 10 }, { col: 88, row: 9 }, { col: 89, row: 8 }, { col: 91, row: 8 },
            { col: 110, row: 8 }, { col: 114, row: 9 }, { col: 116, row: 8 }, { col: 118, row: 8 },
            { col: 124, row: 7 }, { col: 127, row: 9 },
            { col: 139, row: 7 }, { col: 144, row: 8 }, { col: 149, row: 9 },
            { col: 152, row: 5 }, { col: 154, row: 5 }, { col: 156, row: 5 }
        ];
    }

    static getPiranhaPlants6() {
        return [
            { col: 24, topRow: 9 }, { col: 28, topRow: 8 }, { col: 33, topRow: 10 }, { col: 36, topRow: 9 },
            { col: 49, topRow: 8 }, { col: 60, topRow: 9 }, { col: 64, topRow: 10 },
            { col: 93, topRow: 9 }, { col: 96, topRow: 10 },
            { col: 108, topRow: 9 }, { col: 112, topRow: 10 }, { col: 122, topRow: 8 }, { col: 126, topRow: 10 },
            { col: 137, topRow: 8 }, { col: 142, topRow: 9 }, { col: 147, topRow: 10 }, { col: 159, topRow: 8 }
        ];
    }

    static getInvaders6() {
        return [
            { col: 25, row: 2 }, { col: 45, row: 3 }, { col: 70, row: 2 },
            { col: 100, row: 3 }, { col: 145, row: 2 }, { col: 175, row: 3 }
        ];
    }

    static getDecorations6() {
        return [
            { type: 'cloud', col: 6, row: 2 }, { type: 'cloud', col: 30, row: 1 },
            { type: 'cloud', col: 58, row: 2 }, { type: 'cloud', col: 88, row: 1 },
            { type: 'cloud', col: 118, row: 2 }, { type: 'cloud', col: 148, row: 1 },
            { type: 'cloud', col: 186, row: 2 },
            { type: 'bush', col: 4, row: 11 }, { type: 'bush', col: 56, row: 11 },
            { type: 'bush', col: 112, row: 11 }, { type: 'bush', col: 172, row: 11 },
            { type: 'hill', col: 0, row: 10 }, { type: 'hill', col: 72, row: 10 },
            { type: 'hill', col: 136, row: 10 }, { type: 'hill', col: 180, row: 10 }
        ];
    }

    // =====================================================================
    // LEVEL 7 — "The Ascent"
    // =====================================================================
    static getLevel7() {
        const b = this.makeBuilder();
        b.ground(0, 16);
        b.ground(21, 42);
        b.ground(48, 70);
        b.ground(77, 100);
        b.ground(107, 130);
        b.ground(137, 162);
        b.ground(168, 209);

        b.brickRow(10, 18, 19);
        b.brickRow(8, 44, 45);
        b.brickRow(8, 72, 74);
        b.brickRow(9, 102, 104);
        b.brickRow(8, 132, 134);
        b.brickRow(9, 164, 166);

        b.question(8, 7);
        b.brickRow(8, 8, 9);
        b.question(8, 10);
        b.question(6, 9);

        b.pyramid(24, 4, 1);
        b.pyramid(35, 4, -1);
        b.question(8, 28); b.question(8, 29); b.question(8, 30);
        b.pipe(38, 3);

        b.brickRow(6, 50, 56);
        b.question(6, 52); b.question(6, 54);
        b.brickRow(9, 60, 64);
        b.question(9, 62);
        b.pipe(67, 3);

        b.pyramid(80, 4, 1);
        b.brickRow(7, 86, 91);
        b.question(7, 88); b.question(7, 90);
        b.pipe(94, 4); b.pipe(98, 2);

        b.brickRow(6, 109, 114);
        b.question(6, 111); b.question(6, 113);
        b.pyramid(117, 3, 1);
        b.brickRow(8, 122, 126);
        b.question(8, 124);
        b.pipe(128, 3);

        b.pipe(139, 2);
        b.brickRow(6, 142, 148);
        b.question(6, 144); b.question(6, 146);
        b.pyramid(151, 4, 1);
        b.pipe(158, 4);

        b.pyramid(190, 8, 1);
        return b.data;
    }

    static getEnemies7() {
        return [
            { type: 'goomba', col: 13, row: 11 }, { type: 'goomba', col: 15, row: 11 },
            { type: 'goomba', col: 23, row: 11 }, { type: 'goomba', col: 31, row: 11 },
            { type: 'koopa', col: 36, row: 11 }, { type: 'goomba', col: 41, row: 11 },
            { type: 'goomba', col: 49, row: 11 }, { type: 'goomba', col: 58, row: 11 },
            { type: 'koopa', col: 65, row: 11 }, { type: 'goomba', col: 69, row: 11 },
            { type: 'goomba', col: 78, row: 11 }, { type: 'goomba', col: 85, row: 11 },
            { type: 'goomba', col: 92, row: 11 }, { type: 'goomba', col: 97, row: 11 },
            { type: 'goomba', col: 108, row: 11 }, { type: 'goomba', col: 116, row: 11 },
            { type: 'koopa', col: 121, row: 11 }, { type: 'goomba', col: 127, row: 11 },
            { type: 'goomba', col: 141, row: 11 }, { type: 'goomba', col: 150, row: 11 },
            { type: 'koopa', col: 156, row: 11 }, { type: 'goomba', col: 161, row: 11 },
            { type: 'goomba', col: 170, row: 11 }, { type: 'koopa', col: 172, row: 11 },
            { type: 'goomba', col: 174, row: 11 }, { type: 'goomba', col: 176, row: 11 },
            { type: 'koopa', col: 179, row: 11 }, { type: 'goomba', col: 182, row: 11 },
            { type: 'goomba', col: 185, row: 11 }, { type: 'koopa', col: 188, row: 11 },
            { type: 'goomba', col: 189, row: 11 }
        ];
    }

    static getCoins7() {
        return [
            { col: 8, row: 10 }, { col: 10, row: 10 },
            { col: 24, row: 10 }, { col: 25, row: 9 }, { col: 26, row: 8 }, { col: 27, row: 7 },
            { col: 28, row: 7 }, { col: 30, row: 7 },
            { col: 32, row: 7 }, { col: 33, row: 8 }, { col: 34, row: 9 }, { col: 35, row: 10 },
            { col: 51, row: 5 }, { col: 53, row: 5 }, { col: 55, row: 5 },
            { col: 58, row: 8 }, { col: 61, row: 8 }, { col: 63, row: 8 },
            { col: 80, row: 10 }, { col: 81, row: 9 }, { col: 82, row: 8 }, { col: 83, row: 7 },
            { col: 87, row: 6 }, { col: 89, row: 6 }, { col: 91, row: 6 }, { col: 96, row: 7 },
            { col: 110, row: 5 }, { col: 112, row: 5 }, { col: 114, row: 5 },
            { col: 117, row: 10 }, { col: 118, row: 9 }, { col: 119, row: 8 },
            { col: 123, row: 7 }, { col: 125, row: 7 },
            { col: 143, row: 5 }, { col: 145, row: 5 }, { col: 147, row: 5 },
            { col: 151, row: 10 }, { col: 152, row: 9 }, { col: 153, row: 8 }, { col: 154, row: 7 },
            { col: 156, row: 8 }
        ];
    }

    static getPiranhaPlants7() {
        return [
            { col: 38, topRow: 9 }, { col: 67, topRow: 9 },
            { col: 94, topRow: 8 }, { col: 98, topRow: 10 },
            { col: 128, topRow: 9 }, { col: 139, topRow: 10 }, { col: 158, topRow: 8 }
        ];
    }

    static getInvaders7() {
        return [
            { col: 28, row: 2 }, { col: 55, row: 3 }, { col: 85, row: 2 },
            { col: 120, row: 3 }, { col: 150, row: 2 }, { col: 180, row: 3 }
        ];
    }

    static getDecorations7() {
        return [
            { type: 'cloud', col: 8, row: 1 }, { type: 'cloud', col: 36, row: 2 },
            { type: 'cloud', col: 66, row: 1 }, { type: 'cloud', col: 96, row: 2 },
            { type: 'cloud', col: 126, row: 1 }, { type: 'cloud', col: 156, row: 2 },
            { type: 'cloud', col: 188, row: 1 },
            { type: 'bush', col: 6, row: 11 }, { type: 'bush', col: 60, row: 11 },
            { type: 'bush', col: 120, row: 11 }, { type: 'bush', col: 182, row: 11 },
            { type: 'hill', col: 2, row: 10 }, { type: 'hill', col: 68, row: 10 },
            { type: 'hill', col: 134, row: 10 }, { type: 'hill', col: 170, row: 10 }
        ];
    }

    // =====================================================================
    // LEVEL 8 — "Castle Approach"
    // =====================================================================
    static getLevel8() {
        const b = this.makeBuilder();
        b.ground(0, 14);
        b.ground(20, 38);
        b.ground(45, 64);
        b.ground(72, 92);
        b.ground(100, 118);
        b.ground(126, 144);
        b.ground(152, 174);
        b.ground(180, 209);

        b.brickRow(10, 16, 18);
        b.brickRow(9, 40, 42);
        b.brickRow(9, 66, 68);
        b.brickRow(8, 94, 96);
        b.brickRow(9, 120, 122);
        b.brickRow(8, 146, 148);
        b.brickRow(10, 176, 178);

        b.question(8, 6);
        b.brickRow(8, 7, 10);
        b.question(8, 8);

        b.pipe(22, 3);
        b.brickRow(7, 26, 31);
        b.question(7, 28); b.question(7, 30);
        b.pipe(34, 4);

        b.brickRow(6, 47, 52);
        b.question(6, 49); b.question(6, 51);
        b.pipe(55, 2); b.pipe(58, 3); b.pipe(61, 2);

        b.brickRow(9, 74, 78);
        b.question(9, 76);
        b.brickRow(6, 81, 86);
        b.question(6, 83); b.question(6, 85);
        b.pipe(89, 3);

        b.pipe(102, 4); b.pipe(106, 3);
        b.brickRow(7, 109, 113);
        b.question(7, 111);
        b.pipe(116, 2);

        b.brickRow(6, 128, 133);
        b.question(6, 130); b.question(6, 132);
        b.brickRow(8, 136, 140);
        b.question(8, 138);
        b.pipe(142, 3);

        b.pipe(154, 3);
        b.brickRow(7, 158, 163);
        b.question(7, 160); b.question(7, 162);
        b.pipe(166, 4); b.pipe(170, 2);

        b.pyramid(190, 8, 1);
        return b.data;
    }

    static getEnemies8() {
        return [
            { type: 'goomba', col: 11, row: 11 }, { type: 'goomba', col: 13, row: 11 },
            { type: 'goomba', col: 21, row: 11 }, { type: 'goomba', col: 24, row: 11 },
            { type: 'koopa', col: 33, row: 11 }, { type: 'goomba', col: 37, row: 11 },
            { type: 'goomba', col: 46, row: 11 }, { type: 'goomba', col: 54, row: 11 },
            { type: 'goomba', col: 57, row: 11 }, { type: 'koopa', col: 63, row: 11 },
            { type: 'goomba', col: 73, row: 11 }, { type: 'goomba', col: 79, row: 11 },
            { type: 'koopa', col: 80, row: 11 }, { type: 'goomba', col: 87, row: 11 },
            { type: 'goomba', col: 91, row: 11 },
            { type: 'goomba', col: 101, row: 11 }, { type: 'koopa', col: 105, row: 11 },
            { type: 'goomba', col: 108, row: 11 }, { type: 'goomba', col: 115, row: 11 },
            { type: 'goomba', col: 127, row: 11 }, { type: 'koopa', col: 134, row: 11 },
            { type: 'goomba', col: 135, row: 11 }, { type: 'goomba', col: 141, row: 11 },
            { type: 'koopa', col: 144, row: 11 },
            { type: 'goomba', col: 153, row: 11 }, { type: 'goomba', col: 156, row: 11 },
            { type: 'goomba', col: 164, row: 11 }, { type: 'koopa', col: 168, row: 11 },
            { type: 'goomba', col: 173, row: 11 },
            { type: 'goomba', col: 182, row: 11 }, { type: 'koopa', col: 184, row: 11 },
            { type: 'goomba', col: 186, row: 11 }, { type: 'koopa', col: 188, row: 11 },
            { type: 'goomba', col: 189, row: 11 }
        ];
    }

    static getCoins8() {
        return [
            { col: 7, row: 10 }, { col: 9, row: 10 },
            { col: 24, row: 8 }, { col: 27, row: 6 }, { col: 29, row: 6 }, { col: 31, row: 6 },
            { col: 32, row: 7 }, { col: 36, row: 7 },
            { col: 48, row: 5 }, { col: 50, row: 5 }, { col: 52, row: 5 },
            { col: 53, row: 8 }, { col: 56, row: 9 }, { col: 59, row: 8 }, { col: 62, row: 9 },
            { col: 75, row: 8 }, { col: 77, row: 8 },
            { col: 82, row: 5 }, { col: 84, row: 5 }, { col: 86, row: 5 }, { col: 88, row: 7 },
            { col: 104, row: 7 }, { col: 108, row: 8 }, { col: 110, row: 6 }, { col: 112, row: 6 },
            { col: 114, row: 7 },
            { col: 129, row: 5 }, { col: 131, row: 5 }, { col: 133, row: 5 },
            { col: 137, row: 7 }, { col: 139, row: 7 },
            { col: 156, row: 8 }, { col: 159, row: 6 }, { col: 161, row: 6 }, { col: 163, row: 6 },
            { col: 164, row: 7 }, { col: 168, row: 7 }, { col: 172, row: 9 }
        ];
    }

    static getPiranhaPlants8() {
        return [
            { col: 22, topRow: 9 }, { col: 34, topRow: 8 },
            { col: 55, topRow: 10 }, { col: 58, topRow: 9 }, { col: 61, topRow: 10 },
            { col: 89, topRow: 9 }, { col: 102, topRow: 8 }, { col: 106, topRow: 9 }, { col: 116, topRow: 10 },
            { col: 142, topRow: 9 }, { col: 154, topRow: 9 }, { col: 166, topRow: 8 }, { col: 170, topRow: 10 }
        ];
    }

    static getInvaders8() {
        return [
            { col: 20, row: 2 }, { col: 50, row: 3 }, { col: 75, row: 2 }, { col: 105, row: 3 },
            { col: 135, row: 2 }, { col: 160, row: 3 }, { col: 185, row: 2 }
        ];
    }

    static getDecorations8() {
        return [
            { type: 'cloud', col: 6, row: 2 }, { type: 'cloud', col: 30, row: 1 },
            { type: 'cloud', col: 56, row: 2 }, { type: 'cloud', col: 82, row: 1 },
            { type: 'cloud', col: 108, row: 2 }, { type: 'cloud', col: 136, row: 1 },
            { type: 'cloud', col: 164, row: 2 }, { type: 'cloud', col: 192, row: 1 },
            { type: 'bush', col: 5, row: 11 }, { type: 'bush', col: 50, row: 11 },
            { type: 'bush', col: 104, row: 11 }, { type: 'bush', col: 160, row: 11 },
            { type: 'hill', col: 0, row: 10 }, { type: 'hill', col: 64, row: 10 },
            { type: 'hill', col: 128, row: 10 }, { type: 'hill', col: 176, row: 10 }
        ];
    }

    // =====================================================================
    // LEVEL 9 — "Lava Run"
    // =====================================================================
    static getLevel9() {
        const b = this.makeBuilder();
        b.ground(0, 12);
        b.ground(19, 36);
        b.ground(44, 60);
        b.ground(69, 88);
        b.ground(97, 116);
        b.ground(125, 144);
        b.ground(153, 174);
        b.ground(181, 209);

        b.brickRow(10, 14, 16);
        b.brickRow(9, 38, 40);
        b.brickRow(9, 62, 64);
        b.brickRow(8, 66, 67);
        b.brickRow(9, 90, 92);
        b.brickRow(7, 94, 95);
        b.brickRow(8, 118, 120);
        b.brickRow(9, 122, 123);
        b.brickRow(9, 146, 148);
        b.brickRow(7, 150, 151);
        b.brickRow(10, 176, 178);

        b.question(8, 6);
        b.brickRow(8, 7, 9);
        b.question(8, 8);

        b.pipe(21, 3); b.pipe(25, 4);
        b.brickRow(6, 29, 34);
        b.question(6, 31); b.question(6, 33);
        b.pipe(35, 2);

        b.pipe(46, 3);
        b.brickRow(9, 50, 54);
        b.question(9, 52);
        b.pipe(57, 4);

        b.pipe(71, 2); b.pipe(74, 3);
        b.brickRow(6, 78, 83);
        b.question(6, 80); b.question(6, 82);
        b.pipe(86, 4);

        b.brickRow(6, 99, 104);
        b.question(6, 101); b.question(6, 103);
        b.pipe(106, 3); b.pipe(110, 4);
        b.brickRow(8, 113, 115);
        b.question(8, 114);

        b.pipe(127, 4); b.pipe(132, 3); b.pipe(137, 2);
        b.brickRow(7, 140, 143);
        b.question(7, 141);

        b.pipe(155, 3);
        b.brickRow(6, 159, 164);
        b.question(6, 161); b.question(6, 163);
        b.pipe(167, 4); b.pipe(171, 2);

        b.pyramid(190, 8, 1);
        return b.data;
    }

    static getEnemies9() {
        return [
            { type: 'goomba', col: 10, row: 11 }, { type: 'goomba', col: 12, row: 11 },
            { type: 'goomba', col: 20, row: 11 }, { type: 'goomba', col: 24, row: 11 },
            { type: 'goomba', col: 28, row: 11 },
            { type: 'goomba', col: 45, row: 11 }, { type: 'goomba', col: 49, row: 11 },
            { type: 'koopa', col: 56, row: 11 }, { type: 'goomba', col: 60, row: 11 },
            { type: 'goomba', col: 70, row: 11 }, { type: 'goomba', col: 77, row: 11 },
            { type: 'koopa', col: 85, row: 11 }, { type: 'koopa', col: 88, row: 11 },
            { type: 'goomba', col: 98, row: 11 }, { type: 'goomba', col: 105, row: 11 },
            { type: 'goomba', col: 109, row: 11 }, { type: 'koopa', col: 112, row: 11 },
            { type: 'goomba', col: 116, row: 11 },
            { type: 'goomba', col: 126, row: 11 }, { type: 'goomba', col: 130, row: 11 },
            { type: 'goomba', col: 135, row: 11 }, { type: 'koopa', col: 139, row: 11 },
            { type: 'goomba', col: 144, row: 11 },
            { type: 'goomba', col: 154, row: 11 }, { type: 'goomba', col: 158, row: 11 },
            { type: 'koopa', col: 166, row: 11 }, { type: 'goomba', col: 169, row: 11 },
            { type: 'koopa', col: 173, row: 11 },
            { type: 'goomba', col: 182, row: 11 }, { type: 'koopa', col: 184, row: 11 },
            { type: 'goomba', col: 186, row: 11 }, { type: 'goomba', col: 188, row: 11 },
            { type: 'koopa', col: 189, row: 11 }
        ];
    }

    static getCoins9() {
        return [
            { col: 7, row: 10 }, { col: 9, row: 10 },
            { col: 23, row: 8 }, { col: 27, row: 7 },
            { col: 30, row: 5 }, { col: 32, row: 5 }, { col: 34, row: 5 },
            { col: 48, row: 8 }, { col: 51, row: 8 }, { col: 53, row: 8 },
            { col: 55, row: 7 }, { col: 59, row: 7 },
            { col: 72, row: 9 }, { col: 76, row: 8 },
            { col: 79, row: 5 }, { col: 81, row: 5 }, { col: 83, row: 5 },
            { col: 84, row: 7 }, { col: 88, row: 7 },
            { col: 100, row: 5 }, { col: 102, row: 5 }, { col: 104, row: 5 },
            { col: 108, row: 8 }, { col: 112, row: 7 },
            { col: 113, row: 7 }, { col: 115, row: 7 },
            { col: 129, row: 7 }, { col: 134, row: 8 }, { col: 139, row: 9 },
            { col: 140, row: 6 }, { col: 142, row: 6 },
            { col: 157, row: 8 },
            { col: 160, row: 5 }, { col: 162, row: 5 }, { col: 164, row: 5 },
            { col: 165, row: 7 }, { col: 169, row: 7 }, { col: 173, row: 9 }
        ];
    }

    static getPiranhaPlants9() {
        return [
            { col: 21, topRow: 9 }, { col: 25, topRow: 8 }, { col: 35, topRow: 10 },
            { col: 46, topRow: 9 }, { col: 57, topRow: 8 },
            { col: 71, topRow: 10 }, { col: 74, topRow: 9 }, { col: 86, topRow: 8 },
            { col: 106, topRow: 9 }, { col: 110, topRow: 8 },
            { col: 127, topRow: 8 }, { col: 132, topRow: 9 }, { col: 137, topRow: 10 },
            { col: 155, topRow: 9 }, { col: 167, topRow: 8 }, { col: 171, topRow: 10 }
        ];
    }

    static getInvaders9() {
        return [
            { col: 25, row: 2 }, { col: 55, row: 3 }, { col: 80, row: 2 }, { col: 105, row: 3 },
            { col: 135, row: 2 }, { col: 160, row: 3 }, { col: 185, row: 2 }
        ];
    }

    static getDecorations9() {
        return [
            { type: 'cloud', col: 6, row: 2 }, { type: 'cloud', col: 30, row: 1 },
            { type: 'cloud', col: 56, row: 2 }, { type: 'cloud', col: 82, row: 1 },
            { type: 'cloud', col: 108, row: 2 }, { type: 'cloud', col: 134, row: 1 },
            { type: 'cloud', col: 160, row: 2 }, { type: 'cloud', col: 190, row: 1 },
            { type: 'bush', col: 4, row: 11 }, { type: 'bush', col: 52, row: 11 },
            { type: 'bush', col: 102, row: 11 }, { type: 'bush', col: 156, row: 11 },
            { type: 'hill', col: 0, row: 10 }, { type: 'hill', col: 60, row: 10 },
            { type: 'hill', col: 124, row: 10 }, { type: 'hill', col: 184, row: 10 }
        ];
    }

    // =====================================================================
    // LEVEL 10 — "NIGHTMARE" (almost impossible)
    // =====================================================================
    static getLevel10() {
        const b = this.makeBuilder();

        // Tiny islands separated by brutal 1-2 tile platform chains.
        b.ground(0, 8);
        b.ground(15, 22);
        b.ground(33, 37);
        b.ground(52, 56);
        b.ground(70, 74);
        b.ground(89, 93);
        b.ground(108, 112);
        b.ground(127, 131);
        b.ground(146, 150);
        b.ground(165, 169);
        b.ground(187, 209);

        // 9-14
        b.brickRow(10, 10, 12);
        // 23-32
        b.brickRow(9, 24, 25);
        b.brickRow(8, 28, 29);
        // 38-51
        b.brickRow(9, 39, 40);
        b.brickRow(8, 43, 44);
        b.brickRow(9, 47, 48);
        // 57-69
        b.brickRow(8, 58, 59);
        b.brickRow(7, 62, 62);
        b.brickRow(8, 65, 66);
        // 75-88
        b.brickRow(9, 76, 77);
        b.brickRow(8, 80, 81);
        b.brickRow(7, 84, 85);
        // 94-107
        b.brickRow(8, 95, 96);
        b.brickRow(7, 99, 99);
        b.brickRow(8, 102, 103);
        b.brickRow(9, 105, 106);
        // 113-126
        b.brickRow(9, 114, 115);
        b.brickRow(8, 118, 119);
        b.brickRow(7, 122, 123);
        // 132-145
        b.brickRow(8, 133, 134);
        b.brickRow(7, 137, 137);
        b.brickRow(8, 140, 141);
        b.brickRow(9, 143, 144);
        // 151-164
        b.brickRow(9, 152, 153);
        b.brickRow(8, 156, 157);
        b.brickRow(7, 160, 161);
        // 170-186
        b.brickRow(8, 171, 172);
        b.brickRow(7, 175, 175);
        b.brickRow(8, 178, 179);
        b.brickRow(9, 182, 183);
        b.brickRow(10, 185, 186);

        // Start blocks
        b.question(8, 4);
        b.question(8, 5);
        b.question(8, 6);
        b.brickRow(8, 7, 8);

        // Pipes on tiny islands
        b.pipe(17, 3);
        b.pipe(21, 2);
        b.pipe(35, 3);
        b.pipe(54, 4);
        b.pipe(72, 3);
        b.pipe(91, 2);
        b.pipe(110, 3);
        b.pipe(129, 4);
        b.pipe(148, 2);
        b.pipe(167, 3);

        // Final staircase
        b.pyramid(190, 8, 1);
        return b.data;
    }

    static getEnemies10() {
        return [
            { type: 'goomba', col: 19, row: 11 },
            { type: 'goomba', col: 33, row: 11 },
            { type: 'koopa', col: 52, row: 11 },
            { type: 'goomba', col: 70, row: 11 },
            { type: 'koopa', col: 90, row: 11 },
            { type: 'goomba', col: 109, row: 11 },
            { type: 'koopa', col: 127, row: 11 },
            { type: 'goomba', col: 131, row: 11 },
            { type: 'goomba', col: 147, row: 11 },
            { type: 'koopa', col: 150, row: 11 },
            { type: 'goomba', col: 166, row: 11 },
            { type: 'goomba', col: 188, row: 11 }
        ];
    }

    static getCoins10() {
        return [
            { col: 4, row: 10 }, { col: 5, row: 10 }, { col: 7, row: 7 },
            { col: 10, row: 9 }, { col: 11, row: 9 }, { col: 12, row: 9 },
            { col: 16, row: 10 }, { col: 19, row: 9 },
            { col: 24, row: 8 }, { col: 25, row: 8 }, { col: 28, row: 7 }, { col: 29, row: 7 },
            { col: 33, row: 10 }, { col: 34, row: 9 }, { col: 37, row: 10 },
            { col: 39, row: 8 }, { col: 40, row: 8 }, { col: 43, row: 7 }, { col: 44, row: 7 },
            { col: 47, row: 8 }, { col: 48, row: 8 },
            { col: 52, row: 10 }, { col: 53, row: 9 }, { col: 56, row: 10 },
            { col: 58, row: 7 }, { col: 59, row: 7 }, { col: 62, row: 6 },
            { col: 65, row: 7 }, { col: 66, row: 7 },
            { col: 70, row: 10 }, { col: 71, row: 9 }, { col: 74, row: 10 },
            { col: 76, row: 8 }, { col: 77, row: 8 }, { col: 80, row: 7 }, { col: 81, row: 7 },
            { col: 84, row: 6 }, { col: 85, row: 6 },
            { col: 89, row: 10 }, { col: 90, row: 9 }, { col: 93, row: 10 },
            { col: 95, row: 7 }, { col: 96, row: 7 }, { col: 99, row: 6 },
            { col: 102, row: 7 }, { col: 103, row: 7 }, { col: 105, row: 8 }, { col: 106, row: 8 },
            { col: 108, row: 10 }, { col: 109, row: 9 }, { col: 112, row: 10 },
            { col: 114, row: 8 }, { col: 115, row: 8 }, { col: 118, row: 7 }, { col: 119, row: 7 },
            { col: 122, row: 6 }, { col: 123, row: 6 },
            { col: 127, row: 10 }, { col: 128, row: 9 }, { col: 131, row: 10 },
            { col: 133, row: 7 }, { col: 134, row: 7 }, { col: 137, row: 6 },
            { col: 140, row: 7 }, { col: 141, row: 7 }, { col: 143, row: 8 }, { col: 144, row: 8 },
            { col: 146, row: 10 }, { col: 147, row: 9 }, { col: 150, row: 10 },
            { col: 152, row: 8 }, { col: 153, row: 8 }, { col: 156, row: 7 }, { col: 157, row: 7 },
            { col: 160, row: 6 }, { col: 161, row: 6 },
            { col: 165, row: 10 }, { col: 166, row: 9 }, { col: 169, row: 10 },
            { col: 171, row: 7 }, { col: 172, row: 7 }, { col: 175, row: 6 },
            { col: 178, row: 7 }, { col: 179, row: 7 }, { col: 182, row: 8 }, { col: 183, row: 8 },
            { col: 185, row: 9 }, { col: 186, row: 9 },
            { col: 188, row: 10 }, { col: 189, row: 10 }
        ];
    }

    static getPiranhaPlants10() {
        return [
            { col: 17, topRow: 9 }, { col: 21, topRow: 10 },
            { col: 35, topRow: 9 }, { col: 54, topRow: 8 },
            { col: 72, topRow: 9 }, { col: 91, topRow: 10 },
            { col: 110, topRow: 9 }, { col: 129, topRow: 8 },
            { col: 148, topRow: 10 }, { col: 167, topRow: 9 }
        ];
    }

    static getInvaders10() {
        return [
            { col: 15, row: 2 }, { col: 25, row: 3 }, { col: 40, row: 2 }, { col: 60, row: 3 },
            { col: 80, row: 2 }, { col: 100, row: 3 }, { col: 120, row: 2 }, { col: 140, row: 3 },
            { col: 160, row: 2 }, { col: 175, row: 3 }, { col: 185, row: 2 }
        ];
    }

    static getDecorations10() {
        return [
            { type: 'cloud', col: 4, row: 2 }, { type: 'cloud', col: 28, row: 1 },
            { type: 'cloud', col: 52, row: 2 }, { type: 'cloud', col: 76, row: 1 },
            { type: 'cloud', col: 100, row: 2 }, { type: 'cloud', col: 124, row: 1 },
            { type: 'cloud', col: 148, row: 2 }, { type: 'cloud', col: 172, row: 1 },
            { type: 'bush', col: 3, row: 11 }, { type: 'bush', col: 190, row: 11 },
            { type: 'hill', col: 0, row: 10 }, { type: 'hill', col: 182, row: 10 }
        ];
    }
}
