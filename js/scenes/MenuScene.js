export class MenuScene extends Phaser.Scene {

    constructor() {

        super('menu');
    }

    create() {

        this.starting = false;

        // FONDO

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

        this.instructions = this.add.text(
            0,
            0,
            'Presioná ESPACIO o ENTER para jugar',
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

        // EVENTOS DEL BOTON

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

        // CONTROLES DE TECLADO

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

        // DISTRIBUCION RESPONSIVA

        this.layout();

        this.scale.on(
            'resize',
            this.layout,
            this
        );

        // ANIMACION DEL TEXTO

        this.tweens.add({

            targets: this.instructions,

            alpha: 0.4,

            duration: 900,

            yoyo: true,

            repeat: -1,

            ease: 'Sine.easeInOut'
        });

        // TRANSICION DE ENTRADA

        this.cameras.main.fadeIn(500);

        // LIMPIEZA AL SALIR

        this.events.once(
            'shutdown',
            this.shutdownMenu,
            this
        );
    }

    // ==========================================
    // DIBUJAR FONDO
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

        // CUADRICULA DECORATIVA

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

                const column = Math.floor(
                    x / tileSize
                );

                const row = Math.floor(
                    y / tileSize
                );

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
    // ADAPTAR AL TAMAÑO DE PANTALLA
    // ==========================================

    layout() {

        const width = this.scale.width;

        const height = this.scale.height;

        const centerX = width / 2;

        this.drawBackground(width, height);

        // TAMAÑO DEL LOGO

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

        // POSICION DEL BOTON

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

        this.instructions.setPosition(
            centerX,
            height * 0.85
        );

        this.versionText.setPosition(
            centerX,
            height - 22
        );
    }

    // ==========================================
    // INICIAR CARRERA
    // ==========================================

    startGame() {

        if (this.starting) {

            return;
        }

        this.starting = true;

        this.playButton.disableInteractive();

        this.cameras.main.once(

            'camerafadeoutcomplete',

            () => {

                this.scene.start('race');
            }
        );

        this.cameras.main.fadeOut(350);
    }

    // ==========================================
    // LIMPIAR EVENTOS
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