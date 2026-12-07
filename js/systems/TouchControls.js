export class TouchControls {

    constructor(scene, options = {}) {

        this.scene = scene;

        this.forceVisible = options.forceVisible ?? false;

        this.enabled = false;

        this.container = null;
        this.style = null;

        this.buttons = {};
        this.activePointers = new Map();

        this.state = {

            up: false,
            down: false,
            left: false,
            right: false
        };

        this.onBlur = () => this.reset();

        this.onVisibilityChange = () => {

            if (document.hidden) {

                this.reset();
            }
        };
    }

    // ==========================================
    // DETECTAR DISPOSITIVO TACTIL
    // ==========================================

    isTouchDevice() {

        return (

            navigator.maxTouchPoints > 0 ||

            window.matchMedia('(pointer: coarse)').matches
        );
    }

    // ==========================================
    // CREAR CONTROLES
    // ==========================================

    create() {

        if (!this.forceVisible && !this.isTouchDevice()) {

            return this;
        }

        if (this.container) {

            return this;
        }

        this.enabled = true;

        this.createStyles();

        this.container = document.createElement('div');

        this.container.className = 'kart-touch-controls';

        // CONTROLES IZQUIERDOS

        const steering = document.createElement('div');

        steering.className = 'kart-touch-steering';

        steering.appendChild(

            this.createButton(

                'left',

                '◀',

                '',

                'direction',

                'Girar a la izquierda'
            )
        );

        steering.appendChild(

            this.createButton(

                'right',

                '▶',

                '',

                'direction',

                'Girar a la derecha'
            )
        );

        // CONTROLES DERECHOS

        const pedals = document.createElement('div');

        pedals.className = 'kart-touch-pedals';

        pedals.appendChild(

            this.createButton(

                'down',

                '■',

                'FRENO',

                'brake',

                'Frenar o retroceder'
            )
        );

        pedals.appendChild(

            this.createButton(

                'up',

                '▲',

                'ACELERAR',

                'accelerator',

                'Acelerar'
            )
        );

        this.container.appendChild(steering);

        this.container.appendChild(pedals);

        document.body.appendChild(this.container);

        // EVITAR CONTROLES TRABADOS

        window.addEventListener(

            'blur',

            this.onBlur
        );

        document.addEventListener(

            'visibilitychange',

            this.onVisibilityChange
        );

        return this;
    }

    // ==========================================
    // CREAR BOTON
    // ==========================================

    createButton(action, symbol, label, type, ariaLabel) {

        const button = document.createElement('button');

        button.type = 'button';

        button.className =

            `kart-touch-button kart-touch-${type}`;

        button.setAttribute(

            'aria-label',

            ariaLabel
        );

        const icon = document.createElement('span');

        icon.className = 'kart-touch-icon';

        icon.textContent = symbol;

        button.appendChild(icon);

        if (label) {

            const text = document.createElement('span');

            text.className = 'kart-touch-label';

            text.textContent = label;

            button.appendChild(text);
        }

        // PRESIONAR

        button.addEventListener('pointerdown', event => {

            event.preventDefault();

            event.stopPropagation();

            if (!this.enabled) {

                return;
            }

            this.activePointers.set(

                event.pointerId,

                action
            );

            button.setPointerCapture(

                event.pointerId
            );

            this.updateState();
        });

        // SOLTAR

        const release = event => {

            event.preventDefault();

            event.stopPropagation();

            this.activePointers.delete(

                event.pointerId
            );

            this.updateState();
        };

        button.addEventListener(

            'pointerup',

            release
        );

        button.addEventListener(

            'pointercancel',

            release
        );

        button.addEventListener(

            'lostpointercapture',

            release
        );

        // EVITAR MENU CONTEXTUAL

        button.addEventListener(

            'contextmenu',

            event => event.preventDefault()
        );

        this.buttons[action] = button;

        return button;
    }

    // ==========================================
    // ACTUALIZAR ESTADO MULTITOUCH
    // ==========================================

    updateState() {

        const actions = Array.from(

            this.activePointers.values()
        );

        for (const action of Object.keys(this.state)) {

            const pressed =

                this.enabled && actions.includes(action);

            this.state[action] = pressed;

            const button = this.buttons[action];

            if (button) {

                button.classList.toggle(

                    'is-pressed',

                    pressed
                );
            }
        }
    }

    // ==========================================
    // OBTENER CONTROLES
    // ==========================================

    getInput() {

        return {

            up: this.state.up,

            down: this.state.down,

            left: this.state.left,

            right: this.state.right
        };
    }

    // ==========================================
    // HABILITAR CONTROLES
    // ==========================================

    enable() {

        this.enabled = true;

        if (this.container) {

            this.container.style.display = '';
        }
    }

    // ==========================================
    // DESHABILITAR CONTROLES
    // ==========================================

    disable() {

        this.enabled = false;

        this.reset();

        if (this.container) {

            this.container.style.display = 'none';
        }
    }

    // ==========================================
    // REINICIAR CONTROLES
    // ==========================================

    reset() {

        this.activePointers.clear();

        this.updateState();
    }

    // ==========================================
    // ESTILOS VISUALES
    // ==========================================

    createStyles() {

        this.style = document.createElement('style');

        this.style.textContent = `

            .kart-touch-controls {

                position: fixed;

                inset: 0;

                z-index: 9999;

                pointer-events: none;

                user-select: none;

                -webkit-user-select: none;

                -webkit-touch-callout: none;
            }

            .kart-touch-steering {

                position: absolute;

                left: max(20px, env(safe-area-inset-left));

                bottom: calc(24px + env(safe-area-inset-bottom));

                display: flex;

                align-items: center;

                gap: 14px;

                pointer-events: none;
            }

            .kart-touch-pedals {

                position: absolute;

                right: max(20px, env(safe-area-inset-right));

                bottom: calc(24px + env(safe-area-inset-bottom));

                display: flex;

                align-items: flex-end;

                gap: 14px;

                pointer-events: none;
            }

            .kart-touch-button {

                width: 76px;

                height: 76px;

                padding: 0;

                border: 2px solid rgba(255, 255, 255, 0.65);

                border-radius: 50%;

                background: rgba(20, 20, 35, 0.60);

                color: white;

                display: flex;

                flex-direction: column;

                align-items: center;

                justify-content: center;

                gap: 4px;

                font-family: Arial, sans-serif;

                font-weight: bold;

                pointer-events: auto;

                touch-action: none;

                user-select: none;

                -webkit-user-select: none;

                -webkit-tap-highlight-color: transparent;

                box-shadow: 0 4px 0 rgba(0, 0, 0, 0.30);

                transition:

                    transform 80ms,

                    background 80ms,

                    opacity 80ms;

                opacity: 0.85;

                outline: none;
            }

            .kart-touch-icon {

                font-size: 28px;

                line-height: 1;

                pointer-events: none;
            }

            .kart-touch-label {

                font-size: 9px;

                font-weight: 900;

                letter-spacing: 0.3px;

                pointer-events: none;
            }

            .kart-touch-direction {

                background: rgba(25, 25, 40, 0.65);
            }

            .kart-touch-brake {

                width: 68px;

                height: 68px;

                background: rgba(190, 45, 65, 0.75);

                border-color: rgba(255, 160, 170, 0.9);
            }

            .kart-touch-accelerator {

                width: 90px;

                height: 90px;

                background: rgba(30, 160, 75, 0.75);

                border-color: rgba(160, 255, 180, 0.9);
            }

            .kart-touch-button.is-pressed {

                transform: scale(0.90);

                opacity: 1;

                box-shadow: 0 0 16px rgba(255, 255, 255, 0.35);
            }

            .kart-touch-direction.is-pressed {

                background: rgba(100, 100, 140, 0.95);
            }

            .kart-touch-brake.is-pressed {

                background: rgba(245, 55, 75, 0.95);
            }

            .kart-touch-accelerator.is-pressed {

                background: rgba(40, 220, 95, 0.95);
            }

            @media (orientation: portrait) {

                .kart-touch-steering {

                    left: max(12px, env(safe-area-inset-left));

                    gap: 8px;
                }

                .kart-touch-pedals {

                    right: max(12px, env(safe-area-inset-right));

                    gap: 8px;
                }

                .kart-touch-button {

                    width: 60px;

                    height: 60px;
                }

                .kart-touch-brake {

                    width: 54px;

                    height: 54px;
                }

                .kart-touch-accelerator {

                    width: 72px;

                    height: 72px;
                }

                .kart-touch-icon {

                    font-size: 23px;
                }

                .kart-touch-label {

                    font-size: 8px;
                }
            }

            @media (orientation: landscape) and (max-height: 400px) {

                .kart-touch-steering,

                .kart-touch-pedals {

                    bottom: calc(12px + env(safe-area-inset-bottom));
                }
            }
        `;

        document.head.appendChild(this.style);
    }

    // ==========================================
    // ELIMINAR CONTROLES
    // ==========================================

    destroy() {

        this.disable();

        window.removeEventListener(

            'blur',

            this.onBlur
        );

        document.removeEventListener(

            'visibilitychange',

            this.onVisibilityChange
        );

        if (this.container) {

            this.container.remove();

            this.container = null;
        }

        if (this.style) {

            this.style.remove();

            this.style = null;
        }

        this.buttons = {};

        this.activePointers.clear();
    }
}