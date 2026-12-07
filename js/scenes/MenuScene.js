import { AudioManager } from '../systems/AudioManager.js';

export class MenuScene extends Phaser.Scene {

    constructor() {

        super('menu');
    }

    create() {

        this.starting = false;

        // SISTEMA DE AUDIO

        this.audioManager = AudioManager.getInstance();

        this.cameras.main.setBackgroundColor('#21132f');

        this.background = this.add.graphics();

        // LOGO

        this.logo = this.add.image(

            0,
            0,
            'game-logo'

        ).setOrigin(0.5);

        // SOMBRA DEL BOTON

        this.buttonShadow = this.add.rectangle(

            0,
            0,
            250,
            66,
            0x160b22,
            0.8
        );

        // BOTON JUGAR

        this.playButton = this.add.rectangle(

            0,
            0,
            250,
            66,
            0xe83291

        )
            .setStrokeStyle(3, 0xffa4db)
            .setInteractive({

                useHandCursor: true
            });

        this.playText = this.add.text(

            0,
            0,
            'JUGAR',

            {
                fontFamily: 'Arial Black, Arial',
                fontSize: '30px',
                fontStyle: 'bold',
                color: '#ffffff',
                stroke: '#8b1859',
                strokeThickness: 5
            }

        ).setOrigin(0.5);

        // INSTRUCCIONES

        const isTouchDevice =

            navigator.maxTouchPoints > 0 ||

            window.matchMedia('(pointer: coarse)').matches;

        this.instructions = this.add.text(

            0,
            0,

            isTouchDevice
                ? 'Tocá JUGAR para comenzar'
                : 'Presioná ESPACIO o ENTER para jugar',

            {
                fontFamily: 'Arial',
                fontSize: '15px',
                color: '#e0c9ef'
            }

        ).setOrigin(0.5);

        // VERSION

        this.versionText = this.add.text(

            0,
            0,

            "FRANCHE'S KART  •  VILLAGE",

            {
                fontFamily: 'Arial',
                fontSize: '12px',
                color: '#9879b3',
                fontStyle: 'bold'
            }

        ).setOrigin(0.5);

        // ==========================================
        // BOTON DE AUDIO
        // ==========================================

        this.createAudioButton();

        // ==========================================
        // EVENTOS DEL BOTON JUGAR
        // ==========================================

        this.playButton.on('pointerover', () => {

            this.playButton.setFillStyle(0xff55b0);

            this.playText.setScale(1.08);
        });

        this.playButton.on('pointerout', () => {

            this.playButton.setFillStyle(0xe83291);

            this.playText.setScale(1);
        });

        this.playButton.on('pointerdown', () => {

            this.startGame();
        });

        // TECLADO

        this.input.keyboard.on(

            'keydown-SPACE',

            this.startGame,

            this
        );

        this.input.keyboard.on(

            'keydown-ENTER',

            this.startGame,

            this
        );

        // DISTRIBUCION RESPONSIVE

        this.layout();

        this.scale.on(

            'resize',

            this.layout,

            this
        );

        // ANIMACION DE INSTRUCCIONES

        this.tweens.add({

            targets: this.instructions,

            alpha: 0.4,

            duration: 900,

            yoyo: true,

            repeat: -1,

            ease: 'Sine.easeInOut'
        });

        // ENTRADA DEL MENU

        this.cameras.main.fadeIn(500);

        // LIMPIEZA

        this.events.once(

            'shutdown',

            this.shutdownMenu,

            this
        );
    }

    // ==========================================
    // CREAR BOTON DE AUDIO
    // ==========================================

    createAudioButton() {

        this.audioButton = this.add.circle(

            0,
            0,
            25,

            0x342044,

            0.9
        )
            .setStrokeStyle(2, 0xa57cc5)
            .setDepth(100)
            .setInteractive({

                useHandCursor: true
            });

        this.audioIcon = this.add.text(

            0,
            0,
            '',

            {
                fontFamily: 'Arial',
                fontSize: '24px',
                color: '#ffffff'
            }

        )
            .setOrigin(0.5)
            .setDepth(101);

        this.updateAudioButton();

        this.audioButton.on('pointerover', () => {

            this.audioButton.setFillStyle(0x62417b);
        });

        this.audioButton.on('pointerout', () => {

            this.audioButton.setFillStyle(0x342044);
        });

        this.audioButton.on('pointerdown', () => {

            this.toggleAudio();
        });
    }

    // ==========================================
    // ACTIVAR / DESACTIVAR AUDIO
    // ==========================================

    async toggleAudio() {

        if (this.starting) {

            return;
        }

        const enabled = this.audioManager.toggle();

        this.updateAudioButton();

        if (enabled) {

            const ready = await this.audioManager.init();

            if (ready && this.scene.isActive() && !this.starting) {

                this.audioManager.playClick();
            }
        }
    }

    // ==========================================
    // ACTUALIZAR ICONO DE AUDIO
    // ==========================================

    updateAudioButton() {

        if (!this.audioIcon) {

            return;
        }

        this.audioIcon.setText(

            this.audioManager.enabled ? '🔊' : '🔇'
        );

        this.audioButton.setAlpha(

            this.audioManager.enabled ? 1 : 0.65
        );
    }

    // ==========================================
    // FONDO DEL MENU
    // ==========================================

    drawBackground(width, height) {

        this.background.clear();

        this.background.fillGradientStyle(

            0x160d25,

            0x160d25,

            0x49205e,

            0x49205e,

            1
        );

        this.background.fillRect(

            0,
            0,
            width,
            height
        );

        const tileSize = 64;

        for (let y = 0; y < height; y += tileSize) {

            for (let x = 0; x < width; x += tileSize) {

                const column = Math.floor(x / tileSize);

                const row = Math.floor(y / tileSize);

                if ((column + row) % 2 === 0) {

                    this.background.fillStyle(

                        0xffffff,

                        0.025
                    );

                    this.background.fillRect(

                        x,
                        y,
                        tileSize,
                        tileSize
                    );
                }
            }
        }
    }

    // ==========================================
    // DISTRIBUCION RESPONSIVE
    // ==========================================

    layout() {

        const width = this.scale.width;

        const height = this.scale.height;

        const centerX = width / 2;

        this.drawBackground(width, height);

        // ESCALA DEL LOGO

        const logoScale = Math.min(

            width * 0.85 / this.logo.width,

            height * 0.56 / this.logo.height,

            1
        );

        this.logo
            .setScale(logoScale)
            .setPosition(

                centerX,

                height * 0.35
            );

        // ANIMACION FLOTANTE DEL LOGO

        if (this.logoTween) {

            this.logoTween.stop();
        }

        this.logoTween = this.tweens.add({

            targets: this.logo,

            y: height * 0.35 - 8,

            duration: 1800,

            yoyo: true,

            repeat: -1,

            ease: 'Sine.easeInOut'
        });

        // BOTON JUGAR

        const buttonY = height * 0.73;

        this.buttonShadow.setPosition(

            centerX,

            buttonY + 6
        );

        this.playButton.setPosition(

            centerX,

            buttonY
        );

        this.playText.setPosition(

            centerX,

            buttonY
        );

        // INSTRUCCIONES

        this.instructions.setPosition(

            centerX,

            height * 0.85
        );

        this.versionText.setPosition(

            centerX,

            height - 22
        );

        // BOTON DE AUDIO

        this.audioButton.setPosition(

            width - 40,

            40
        );

        this.audioIcon.setPosition(

            width - 40,

            40
        );
    }

    // ==========================================
    // INICIAR JUEGO
    // ==========================================

    async startGame() {

        if (this.starting) {

            return;
        }

        this.starting = true;

        // INICIALIZAR AUDIO ANTES DE CAMBIAR DE ESCENA

        try {

            const ready = await this.audioManager.init();

            if (ready) {

                this.audioManager.updateMasterVolume();

                this.audioManager.playClick();
            }

            console.log('Estado del audio:', {

                ready: ready,

                enabled: this.audioManager.enabled,

                context: this.audioManager.context?.state,

                volume: this.audioManager.volume
            });

        } catch (error) {

            console.warn('Error iniciando audio:', error);
        }

        this.playButton.disableInteractive();

        this.audioButton.disableInteractive();

        this.cameras.main.once(

            'camerafadeoutcomplete',

            () => {

                this.scene.start('race');
            }
        );

        this.cameras.main.fadeOut(350);
    }

    // ==========================================
    // LIMPIAR MENU
    // ==========================================

    shutdownMenu() {

        this.scale.off(

            'resize',

            this.layout,

            this
        );

        this.input.keyboard.off(

            'keydown-SPACE',

            this.startGame,

            this
        );

        this.input.keyboard.off(

            'keydown-ENTER',

            this.startGame,

            this
        );
    }
}