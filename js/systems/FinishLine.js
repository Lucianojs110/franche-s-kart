export class FinishLine {

    constructor(scene, track) {

        this.scene = scene;
        this.track = track;

        this.objects = [];

        this.position = track.getFinish();

        this.x = this.position.x;
        this.y = this.position.y;

        this.roadWidth = track.roadWidth;

        this.flagGirl = null;
        this.flagTween = null;
    }

    // ==========================================
    // CARGAR RECURSOS
    // ==========================================

    static preload(scene) {

        const objects = [
            'finish_gate',
            'flag_girl',
            'tire_red',
            'tire_white'
        ];

        for (const object of objects) {

            scene.load.image(
                `race-object-${object}`,
                `assets/objects/race/${object}.png`
            );
        }
    }

    // ==========================================
    // CREAR META
    // ==========================================

    create() {

        this.createGroundLine();

        this.createGateShadow();

        this.createGate();

        this.createFlagGirl();

        this.createTires();

        console.log('Meta creada', {

            x: this.x,
            y: this.y,
            roadWidth: this.roadWidth
        });

        return this;
    }

    // ==========================================
    // LINEA A CUADROS SOBRE EL SUELO
    // ==========================================

    createGroundLine() {

        const graphics = this.scene.add.graphics();

        const columns = 3;

        const rows = Math.ceil(
            this.roadWidth / 12
        );

        const cellWidth = 10;

        const cellHeight =
            this.roadWidth / rows;

        const startX =
            this.x - columns * cellWidth / 2;

        const startY =
            this.y - this.roadWidth / 2;

        for (let row = 0; row < rows; row++) {

            for (let col = 0; col < columns; col++) {

                const white =
                    (row + col) % 2 === 0;

                graphics.fillStyle(
                    white ? 0xffffff : 0x181818,
                    1
                );

                graphics.fillRect(

                    startX + col * cellWidth,

                    startY + row * cellHeight,

                    cellWidth,

                    cellHeight
                );
            }
        }

        graphics.setDepth(-9997);

        this.objects.push(graphics);
    }

    // ==========================================
    // SOMBRA DEL ARCO
    // ==========================================

    createGateShadow() {

        const shadow = this.scene.add.rectangle(

            this.x + 12,

            this.y,

            24,

            this.roadWidth,

            0x000000,

            0.18
        );

        shadow.setDepth(-9996);

        this.objects.push(shadow);
    }

    // ==========================================
    // ARCO ELEVADO DE META
    // ==========================================

    createGate() {

        const gate = this.scene.add.image(

            this.x,

            this.y - 15,

            'race-object-finish_gate'
        );

        gate.setOrigin(0.5, 0.5);

        gate.setDisplaySize(

            this.roadWidth + 45,

            this.roadWidth + 20
        );

        gate.setRotation(Math.PI / 2);

        // POR ENCIMA DE LOS VEHICULOS

        gate.setDepth(50000);

        this.objects.push(gate);

        this.gate = gate;
    }

    // ==========================================
    // CHICA CON BANDERA
    // ==========================================

    createFlagGirl() {

        const x = this.x - 65;

        const y =
            this.y - this.roadWidth / 2 - 12;

        const shadow = this.scene.add.ellipse(

            x,

            y,

            30,

            9,

            0x000000,

            0.25
        );

        shadow.setDepth(y - 0.1);

        this.objects.push(shadow);

        this.flagGirl = this.scene.add.image(

            x,

            y,

            'race-object-flag_girl'
        );

        const size = 65;

        const scale = size / Math.max(

            this.flagGirl.width,

            this.flagGirl.height
        );

        this.flagGirl

            .setOrigin(0.5, 1)

            .setScale(scale)

            .setDepth(y);

        this.objects.push(this.flagGirl);
    }

    // ==========================================
    // NEUMATICOS DECORATIVOS
    // ==========================================

    createTires() {

        const y =
            this.y - this.roadWidth / 2 - 10;

        this.addTire(

            'tire_red',

            this.x - 25,

            y,

            24
        );

        this.addTire(

            'tire_white',

            this.x + 5,

            y,

            24
        );
    }

    addTire(type, x, y, size) {

        const sprite = this.scene.add.image(

            x,

            y,

            `race-object-${type}`
        );

        const scale = size / Math.max(

            sprite.width,

            sprite.height
        );

        sprite

            .setScale(scale)

            .setOrigin(0.5, 1)

            .setDepth(y);

        this.objects.push(sprite);

        return sprite;
    }

    // ==========================================
    // CELEBRACION AL CRUZAR LA META
    // ==========================================

    celebrate() {

        if (!this.flagGirl || this.flagTween) {

            return;
        }

        this.flagTween = this.scene.tweens.add({

            targets: this.flagGirl,

            angle: {

                from: -6,

                to: 6
            },

            duration: 180,

            yoyo: true,

            repeat: -1,

            ease: 'Sine.easeInOut'
        });
    }

    // ==========================================
    // ELIMINAR RECURSOS
    // ==========================================

    destroy() {

        if (this.flagTween) {

            this.flagTween.stop();

            this.flagTween = null;
        }

        for (const object of this.objects) {

            object.destroy();
        }

        this.objects = [];

        this.flagGirl = null;

        this.gate = null;
    }
}