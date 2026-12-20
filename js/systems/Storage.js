// Persistent best score. localStorage may be unavailable (private mode / file:// quirks),
// so every access is guarded and simply falls back to 0.
const Storage = {
    BEST_KEY: 'nadyaMarkBestScore',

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
    }
};
