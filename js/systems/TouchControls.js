// On-screen touch controls for tablets/phones (player 1).
// DOM buttons feed a small state object that InputManager merges with the keyboard.
const TouchControls = (() => {
    const ACTIONS = ['left', 'right', 'jump', 'shoot', 'down', 'place', 'remove'];
    const state = { left: false, right: false, jump: false, shoot: false, down: false, place: false, remove: false };
    // Edge-triggered actions: consumed once per press by InputManager.
    const pressed = { jump: false, shoot: false, down: false, place: false, remove: false };
    let enabled = false;
    let initialized = false;

    function detectTouch() {
        const urlForced = /(?:\?|&)touch=1(?:&|$)/.test(window.location.search);
        if (urlForced) return true;
        if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true;
        return ('ontouchstart' in window) && navigator.maxTouchPoints > 0;
    }

    function releaseAll() {
        ACTIONS.forEach(action => { state[action] = false; });
        Object.keys(pressed).forEach(action => { pressed[action] = false; });
        document.querySelectorAll('.touch-btn.active').forEach(el => el.classList.remove('active'));
    }

    function press(action, el) {
        if (!(action in state)) return;
        if (action in pressed && !state[action]) pressed[action] = true;
        state[action] = true;
        if (el) el.classList.add('active');
    }

    function release(action, el) {
        if (!(action in state)) return;
        state[action] = false;
        if (el) el.classList.remove('active');
    }

    function init() {
        if (initialized) return;
        initialized = true;
        enabled = detectTouch();
        if (enabled) document.body.classList.add('touch');

        document.querySelectorAll('.touch-btn').forEach(btn => {
            const action = btn.dataset.action;
            btn.addEventListener('pointerdown', event => {
                event.preventDefault();
                try {
                    btn.setPointerCapture(event.pointerId);
                } catch (e) {
                    // pointer capture is best-effort
                }
                press(action, btn);
            });
            const up = () => release(action, btn);
            btn.addEventListener('pointerup', up);
            btn.addEventListener('pointercancel', up);
            btn.addEventListener('lostpointercapture', up);
            btn.addEventListener('contextmenu', event => event.preventDefault());
        });

        window.addEventListener('blur', releaseAll);
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) releaseAll();
        });
    }

    function consumePress(action) {
        if (pressed[action]) {
            pressed[action] = false;
            return true;
        }
        return false;
    }

    return {
        init,
        isTouchDevice() { return enabled; },
        isDown(action) { return !!state[action]; },
        consumePress,
        releaseAll
    };
})();

TouchControls.init();
