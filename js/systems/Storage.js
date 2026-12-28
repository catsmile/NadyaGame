// Persistent best score, progress save and difficulty. localStorage may be unavailable
// (private mode / file:// quirks), so every access is guarded and falls back safely.
const Storage = {
    BEST_KEY: 'nadyaMarkBestScore',
    FLIP_UNLOCKED_KEY: 'nadyaMarkFlipUnlocked',
    FLIP_WORLD_KEY: 'nadyaMarkFlipWorld',
    SAVE_KEY: 'nadyaMarkSaveV1',
    DIFFICULTY_KEY: 'nadyaMarkDifficulty',

    bestScore() {
        try {
            const raw = window.localStorage.getItem(Storage.BEST_KEY);
            const value = parseInt(raw, 10);
            return Number.isFinite(value) && value > 0 ? value : 0;
        } catch (e) {
            return 0;
        }
    },

    setBestScore(score) {
        try {
            window.localStorage.setItem(Storage.BEST_KEY, String(score));
        } catch (e) {
            // ignore storage errors
        }
    },

    _getBool(key) {
        try {
            return window.localStorage.getItem(key) === '1';
        } catch (e) {
            return false;
        }
    },

    _setBool(key, value) {
        try {
            window.localStorage.setItem(key, value ? '1' : '0');
        } catch (e) {
            // ignore storage errors
        }
    },

    flipUnlocked() {
        return Storage._getBool(Storage.FLIP_UNLOCKED_KEY);
    },

    setFlipUnlocked(value) {
        Storage._setBool(Storage.FLIP_UNLOCKED_KEY, value);
    },

    flipWorld() {
        return Storage._getBool(Storage.FLIP_WORLD_KEY);
    },

    setFlipWorld(value) {
        Storage._setBool(Storage.FLIP_WORLD_KEY, value);
    },

    // --- 2D progress save (auto-saved at level start and every checkpoint) ---
    getSave() {
        try {
            const raw = window.localStorage.getItem(Storage.SAVE_KEY);
            if (!raw) return null;
            const s = JSON.parse(raw);
            if (!s || typeof s !== 'object') return null;
            const level = parseInt(s.level, 10);
            if (!Number.isFinite(level) || level < 1 || level > 10) return null;
            return {
                level,
                playerCount: s.playerCount === 2 ? 2 : 1,
                noHunger: !!s.noHunger,
                difficulty: (s.difficulty === 'easy' || s.difficulty === 'hard') ? s.difficulty : 'normal',
                score: Math.max(0, parseInt(s.score, 10) || 0),
                coins: Math.max(0, parseInt(s.coins, 10) || 0),
                checkpointCol: (s.checkpointCol === null || s.checkpointCol === undefined)
                    ? null
                    : (Number.isFinite(parseInt(s.checkpointCol, 10)) ? parseInt(s.checkpointCol, 10) : null)
            };
        } catch (e) {
            return null;
        }
    },

    setSave(data) {
        try {
            window.localStorage.setItem(Storage.SAVE_KEY, JSON.stringify(data));
        } catch (e) {
            // ignore storage errors
        }
    },

    clearSave() {
        try {
            window.localStorage.removeItem(Storage.SAVE_KEY);
        } catch (e) {
            // ignore storage errors
        }
    },

    // --- Difficulty: 'easy' | 'normal' | 'hard' ---
    difficulty() {
        try {
            const d = window.localStorage.getItem(Storage.DIFFICULTY_KEY);
            return (d === 'easy' || d === 'hard') ? d : 'normal';
        } catch (e) {
            return 'normal';
        }
    },

    setDifficulty(value) {
        try {
            const d = (value === 'easy' || value === 'hard') ? value : 'normal';
            window.localStorage.setItem(Storage.DIFFICULTY_KEY, d);
        } catch (e) {
            // ignore storage errors
        }
    }
};
