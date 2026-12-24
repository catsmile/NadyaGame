// Persistent best score. localStorage may be unavailable (private mode / file:// quirks),
// so every access is guarded and simply falls back to 0.
const Storage = {
    BEST_KEY: 'nadyaMarkBestScore',
    FLIP_UNLOCKED_KEY: 'nadyaMarkFlipUnlocked',
    FLIP_WORLD_KEY: 'nadyaMarkFlipWorld',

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
    }
};
