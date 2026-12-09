import { AudioManager } from '../systems/AudioManager.js';

export class MenuScene extends Phaser.Scene {

    constructor() {

        super('menu');
    }

    // ==========================================
    // CREAR MENU PRINCIPAL
    // ==========================================

    create() {

        this.starting = false;

        this.selectedIndex = 0;

        this.audioManager = AudioManager.getInstance();

        this.cameras.main.setBackgroundColor('#21132f');

        this.background = this.add.graphics();

        // CIRCUITOS DISPONIBLES

        this.tracks = [

            {
                id: 'village',
                name: 'Villa',
                description: 'Curvas y caminos rurales',
                icon: '🏡',
                color: 0x438c45,
                preview: 'track-preview-village'
            },

            {
                id: 'beach',
                name: 'Costa Tropical',
                description: 'Palmeras, playa y mar',
                icon: '🌴',
                color: 0x168fa9,
                preview: 'track-preview-beach'
            }
        ];

        // LOGO

        this.logo = this.add.image(

            0,
            0,
            'game-logo'

        ).setOrigin(0.5);

        // TITULO DEL SELECTOR

        this.title = this.add.text(

            0,
            0,
            'ELEGÍ TU CIRCUITO',

            {
                fontFamily: 'Arial Black, Arial',
                fontSize: '26px',
                fontStyle: 'bold',
                color: '#ffdf44',
                stroke: '#21132f',
                strokeThickness: 5
            }

        ).setOrigin(0.5);

        // TARJETAS DE CIRCUITOS

        this.trackCards = [];

        for (let i = 0; i < this.tracks.length; i++) {

            this.createTrackCard(
                this.tracks[i],
                i
            );
        }

        // INSTRUCCIONES

        const isTouchDevice =

            navigator.maxTouchPoints > 0 ||

            window.matchMedia('(pointer: coarse)').matches;

        this.instructions = this.add.text(

            0,
            0,

            isTouchDevice
                ? 'Tocá un circuito para jugar'
                : 'Flechas para elegir · ENTER para jugar',

            {
                fontFamily: 'Arial',
                fontSize: '14px',
                color: '#e0c9ef'
            }

        ).setOrigin(0.5);

        // VERSION

        this.versionText = this.add.text(

            0,
            0,

            "FRANCHE'S KART",

            {
                fontFamily: 'Arial',
                fontSize: '12px',
                color: '#9879b3',
                fontStyle: 'bold'
            }

        ).setOrigin(0.5);

        // AUDIO

        this.createAudioButton();

        // CONTROLES DE TECLADO

        this.input.keyboard.on(

            'keydown-LEFT',

            this.previousTrack,

            this
        );

        this.input.keyboard.on(

            'keydown-RIGHT',

            this.nextTrack,

            this
        );

        this.input.keyboard.on(

            'keydown-UP',

            this.previousTrack,

            this
        );

        this.input.keyboard.on(

            'keydown-DOWN',

            this.nextTrack,

            this
        );

        this.input.keyboard.on(

            'keydown-ENTER',

            this.startSelectedTrack,

            this
        );

        this.input.keyboard.on(

            'keydown-SPACE',

            this.startSelectedTrack,

            this
        );

        // DISTRIBUCION RESPONSIVE

        this.layout();

        this.updateSelection();

        this.scale.on(

            'resize',

            this.layout,

            this
        );

        // ANIMACION DE INSTRUCCIONES

        this.tweens.add({

            targets: this.instructions,

            alpha: 0.5,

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
    // CREAR TARJETA DE CIRCUITO
    // ==========================================

    createTrackCard(track, index) {

        const width = 280;
        const height = 235;

        const container = this.add.container(
            0,
            0
        );

        // SOMBRA

        const shadow = this.add.rectangle(

            0,
            7,

            width,
            height,

            0x100719,
            0.8
        );

        // FONDO

        const background = this.add.rectangle(

            0,
            0,

            width,
            height,

            0x38264c
        );

        background.setStrokeStyle(
            3,
            0x795694
        );

        // FONDO DE PRESENTACION

        const previewBackground = this.add.rectangle(

            0,
            -48,

            width - 16,
            120,

            track.color
        );

        // IMAGEN O ICONO DEL CIRCUITO

        let preview;

        if (this.textures.exists(track.preview)) {

            preview = this.add.image(

                0,
                -48,

                track.preview
            );

            const scale = Math.min(

                (width - 16) / preview.width,

                120 / preview.height
            );

            preview.setScale(scale);

        } else {

            preview = this.add.text(

                0,
                -48,

                track.icon,

                {
                    fontFamily: 'Arial',
                    fontSize: '72px'
                }

            ).setOrigin(0.5);
        }

        // NOMBRE DEL CIRCUITO

        const name = this.add.text(

            0,
            31,

            track.name,

            {
                fontFamily: 'Arial Black, Arial',
                fontSize: '23px',
                fontStyle: 'bold',
                color: '#ffffff',
                stroke: '#21132f',
                strokeThickness: 3
            }

        ).setOrigin(0.5);

        // DESCRIPCION

        const description = this.add.text(

            0,
            57,

            track.description,

            {
                fontFamily: 'Arial',
                fontSize: '13px',
                color: '#d8c2e9'
            }

        ).setOrigin(0.5);

        // BOTON JUGAR

        const button = this.add.rectangle(

            0,
            91,

            width - 28,
            36,

            0xe83291
        );

        button.setStrokeStyle(
            2,
            0xffa4db
        );

        const buttonText = this.add.text(

            0,
            91,

            'JUGAR',

            {
                fontFamily: 'Arial Black, Arial',
                fontSize: '18px',
                fontStyle: 'bold',
                color: '#ffffff',
                stroke: '#8b1859',
                strokeThickness: 3
            }

        ).setOrigin(0.5);

        // AGREGAR ELEMENTOS

        container.add([

            shadow,

            background,

            previewBackground,

            preview,

            name,

            description,

            button,

            buttonText
        ]);

        container.setSize(
            width,
            height
        );

        container.setInteractive({

            useHandCursor: true
        });

        // EVENTOS

        container.on('pointerover', () => {

            if (this.starting) {

                return;
            }

            this.selectedIndex = index;

            this.updateSelection();
        });

        container.on('pointerdown', () => {

            this.selectedIndex = index;

            this.updateSelection();

            this.startSelectedTrack();
        });

        // REGISTRAR TARJETA

        this.trackCards.push({

            track,

            container,

            background,

            button,

            buttonText,

            width,

            height
        });
    }

    // ==========================================
    // ACTUALIZAR SELECCION
    // ==========================================

    updateSelection() {

        for (
            let i = 0;
            i < this.trackCards.length;
            i++
        ) {

            const card = this.trackCards[i];

            const selected =
                i === this.selectedIndex;

            if (selected) {

                card.background.setStrokeStyle(

                    4,

                    0xffdf44
                );

                card.background.setFillStyle(
                    0x503365
                );

                card.button.setFillStyle(
                    0xff55b0
                );

            } else {

                card.background.setStrokeStyle(

                    3,

                    0x795694
                );

                card.background.setFillStyle(
                    0x38264c
                );

                card.button.setFillStyle(
                    0xe83291
                );
            }
        }
    }

    // ==========================================
    // SELECCION ANTERIOR
    // ==========================================

    previousTrack() {

        if (this.starting) {

            return;
        }

        this.selectedIndex = (

            this.selectedIndex -

            1 +

            this.tracks.length

        ) % this.tracks.length;

        this.updateSelection();

        if (this.audioManager.enabled) {

            this.audioManager.playClick();
        }
    }

    // ==========================================
    // SELECCION SIGUIENTE
    // ==========================================

    nextTrack() {

        if (this.starting) {

            return;
        }

        this.selectedIndex = (

            this.selectedIndex + 1

        ) % this.tracks.length;

        this.updateSelection();

        if (this.audioManager.enabled) {

            this.audioManager.playClick();
        }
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

            this.audioButton.setFillStyle(
                0x62417b
            );
        });

        this.audioButton.on('pointerout', () => {

            this.audioButton.setFillStyle(
                0x342044
            );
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

        const enabled =
            this.audioManager.toggle();

        this.updateAudioButton();

        if (enabled) {

            const ready =
                await this.audioManager.init();

            if (

                ready &&

                this.scene.isActive() &&

                !this.starting
            ) {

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

            this.audioManager.enabled

                ? '🔊'

                : '🔇'
        );

        this.audioButton.setAlpha(

            this.audioManager.enabled

                ? 1

                : 0.65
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

        for (

            let y = 0;

            y < height;

            y += tileSize
        ) {

            for (

                let x = 0;

                x < width;

                x += tileSize
            ) {

                const column =
                    Math.floor(x / tileSize);

                const row =
                    Math.floor(y / tileSize);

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

        const vertical = width < 600 && height > width;

        this.drawBackground(width, height);

        // ======================================
        // LOGO
        // ======================================

        const logoScale = Math.min(

            width * 0.80 / this.logo.width,

            height * (vertical ? 0.18 : 0.28)
            / this.logo.height,

            1
        );

        const logoY = height * (
            vertical ? 0.12 : 0.18
        );

        if (this.logoTween) {

            this.logoTween.stop();
        }

        this.logo

            .setScale(logoScale)

            .setPosition(
                centerX,
                logoY
            );

        this.logoTween = this.tweens.add({

            targets: this.logo,

            y: logoY - 5,

            duration: 1800,

            yoyo: true,

            repeat: -1,

            ease: 'Sine.easeInOut'
        });

        // ======================================
        // TITULO
        // ======================================

        this.title.setFontSize(

            vertical ? '20px' : '26px'
        );

        this.title.setPosition(

            centerX,

            height * (
                vertical ? 0.25 : 0.37
            )
        );

        // ======================================
        // TARJETAS
        // ======================================

        const cardWidth = 280;

        const cardHeight = 235;

        const gap = 16;

        if (vertical) {

            const availableHeight =
                height * 0.58;

            const scale = Math.min(

                (width - 32) / cardWidth,

                (availableHeight - gap) /
                (cardHeight * 2),

                1
            );

            const scaledHeight =
                cardHeight * scale;

            const totalHeight =
                scaledHeight * 2 + gap;

            const startY =
                height * 0.29 +
                (availableHeight - totalHeight) / 2;

            for (
                let i = 0;
                i < this.trackCards.length;
                i++
            ) {

                const card =
                    this.trackCards[i];

                card.container

                    .setScale(scale)

                    .setPosition(

                        centerX,

                        startY +

                        scaledHeight / 2 +

                        i * (
                            scaledHeight + gap
                        )
                    );
            }

        } else {

            const scale = Math.min(

                (width - 48 - gap) /
                (cardWidth * 2),

                height * 0.42 /
                cardHeight,

                1
            );

            const scaledWidth =
                cardWidth * scale;

            const distance =
                scaledWidth + gap;

            const cardsY =
                height * 0.64;

            for (
                let i = 0;
                i < this.trackCards.length;
                i++
            ) {

                const card =
                    this.trackCards[i];

                card.container

                    .setScale(scale)

                    .setPosition(

                        centerX +

                        (
                            i -
                            (this.trackCards.length - 1) / 2
                        ) * distance,

                        cardsY
                    );
            }
        }

        // ======================================
        // INSTRUCCIONES
        // ======================================

        this.instructions.setFontSize(

            width < 500 ? '12px' : '14px'
        );

        this.instructions.setPosition(

            centerX,

            height * 0.91
        );

        // VERSION

        this.versionText.setPosition(

            centerX,

            height - 15
        );

        // AUDIO

        this.audioButton.setPosition(

            width - 36,

            36
        );

        this.audioIcon.setPosition(

            width - 36,

            36
        );
    }

    // ==========================================
    // INICIAR CIRCUITO SELECCIONADO
    // ==========================================

    startSelectedTrack() {

        if (this.starting) {

            return;
        }

        const track =
            this.tracks[this.selectedIndex];

        if (!track) {

            return;
        }

        this.startGame(track.id);
    }

    // ==========================================
    // INICIAR JUEGO
    // ==========================================

    startGame(trackId = 'village') {

        if (this.starting) {

            return;
        }

        this.starting = true;

        if (this.audioManager.enabled) {

            this.audioManager.playClick();
        }

        // DESACTIVAR TARJETAS

        for (const card of this.trackCards) {

            card.container.disableInteractive();
        }

        this.audioButton.disableInteractive();

        console.log(

            'Iniciando circuito:',

            trackId
        );

        // TRANSICION A LA CARRERA

        this.cameras.main.once(

            'camerafadeoutcomplete',

            () => {

                this.scene.start('race', {

                    track: trackId
                });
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

            'keydown-LEFT',

            this.previousTrack,

            this
        );

        this.input.keyboard.off(

            'keydown-RIGHT',

            this.nextTrack,

            this
        );

        this.input.keyboard.off(

            'keydown-UP',

            this.previousTrack,

            this
        );

        this.input.keyboard.off(

            'keydown-DOWN',

            this.nextTrack,

            this
        );

        this.input.keyboard.off(

            'keydown-ENTER',

            this.startSelectedTrack,

            this
        );

        this.input.keyboard.off(

            'keydown-SPACE',

            this.startSelectedTrack,

            this
        );

        if (this.logoTween) {

            this.logoTween.stop();

            this.logoTween = null;
        }

        this.trackCards = [];
    }
}