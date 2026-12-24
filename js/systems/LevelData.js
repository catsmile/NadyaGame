class LevelData {
    static getLevel(level = 1) {
        if (level === 2) return this.getLevel2();
        if (level === 3) return this.getLevel3();
        if (level === 4) return this.getLevel4();
        return this.getLevel1();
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
}
