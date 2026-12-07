export class StartGrid {

    constructor(scene, track, options = {}) {

        this.scene = scene;
        this.track = track;

        this.centerY = track.height / 2;

        this.roadWidth = track.roadWidth;

        this.startX = options.startX ?? 220;

        this.lightState = 0;

        this.objects = [];
        this.lights = [];

        // POSICIONES DE LOS CORREDORES

        this.positions = [

            { x: 165, y: this.centerY - 43 },

            { x: 165, y: this.centerY + 43 },

            { x: 105, y: this.centerY - 43 },

            { x: 105, y: this.centerY + 43 },

            { x: 45, y: this.centerY }
        ];
    }

    // ==========================================
    // CREAR ZONA DE LARGADA
    // ==========================================

    create() {

        this.createStartLine();

        this.createGridPositions();

        this.createTrafficLight();

        this.createFlags();

        this.createStartText();

        return this;
    }

    // ==========================================
    // LINEA DE LARGADA A CUADROS
    // ==========================================

    createStartLine() {

        const graphics = this.scene.add.graphics();

        const tileSize = 10;

        const columns = 3;

        const rows = Math.floor(
            this.roadWidth / tileSize
        );

        const startY =
            this.centerY -
            rows * tileSize / 2;

        for (let row = 0; row < rows; row++) {

            for (
                let column = 0;
                column < columns;
                column++
            ) {

                const color =
                    (row + column) % 2 === 0
                        ? 0xffffff
                        : 0x222222;

                graphics.fillStyle(
                    color,
                    0.95
                );

                graphics.fillRect(

                    this.startX +
                    column * tileSize,

                    startY +
                    row * tileSize,

                    tileSize,

                    tileSize
                );
            }
        }

        graphics.setDepth(-9997);

        this.objects.push(graphics);
    }

    // ==========================================
    // POSICIONES DE SALIDA
    // ==========================================

    createGridPositions() {

        const graphics = this.scene.add.graphics();

        graphics.lineStyle(
            2,
            0xffffff,
            0.75
        );

        const width = 48;
        const height = 38;

        for (const position of this.positions) {

            const x = position.x - width / 2;

            const y = position.y - height / 2;

            graphics.beginPath();

            graphics.moveTo(
                x,
                y
            );

            graphics.lineTo(
                x + width,
                y
            );

            graphics.lineTo(
                x + width,
                y + height
            );

            graphics.lineTo(
                x,
                y + height
            );

            graphics.strokePath();
        }

        graphics.setDepth(-9997);

        this.objects.push(graphics);
    }

    // ==========================================
    // SEMAFORO DE LARGADA
    // ==========================================

    createTrafficLight() {

        const x = this.startX + 15;

        const y =
            this.centerY -
            this.roadWidth / 2 -
            36;

        // POSTE

        const pole = this.scene.add.rectangle(

            x,

            y + 22,

            6,

            42,

            0x55505d
        );

        pole.setDepth(y + 43);

        this.objects.push(pole);

        // SOMBRA

        const shadow = this.scene.add.rectangle(

            x + 3,

            y + 3,

            76,

            28,

            0x000000,

            0.4
        );

        shadow.setDepth(9990);

        this.objects.push(shadow);

        // CARCASA

        const housing = this.scene.add.rectangle(

            x,

            y,

            76,

            28,

            0x25212c
        );

        housing.setStrokeStyle(
            2,
            0x88818f
        );

        housing.setDepth(9991);

        this.objects.push(housing);

        // LUCES

        for (let index = 0; index < 3; index++) {

            const lightX =
                x - 23 + index * 23;

            const glow = this.scene.add.circle(

                lightX,

                y,

                12,

                0xff3333,

                0
            );

            glow.setDepth(9992);

            const light = this.scene.add.circle(

                lightX,

                y,

                8,

                0x443333
            );

            light.setStrokeStyle(
                1,
                0x111111
            );

            light.setDepth(9993);

            this.lights.push({

                light,

                glow
            });

            this.objects.push(glow);

            this.objects.push(light);
        }
    }

    // ==========================================
    // BANDERAS A CUADROS
    // ==========================================

    createFlags() {

        const positions = [

            this.centerY -
            this.roadWidth / 2 - 8,

            this.centerY +
            this.roadWidth / 2 + 8
        ];

        for (const y of positions) {

            const graphics =
                this.scene.add.graphics();

            const x = this.startX + 15;

            // POSTE

            graphics.fillStyle(
                0x777777,
                1
            );

            graphics.fillRect(

                x - 2,

                y - 28,

                4,

                28
            );

            // BANDERA

            const tile = 5;

            for (let row = 0; row < 3; row++) {

                for (
                    let column = 0;
                    column < 5;
                    column++
                ) {

                    const color =
                        (row + column) % 2 === 0
                            ? 0xffffff
                            : 0x222222;

                    graphics.fillStyle(
                        color,
                        1
                    );

                    graphics.fillRect(

                        x + column * tile,

                        y - 28 + row * tile,

                        tile,

                        tile
                    );
                }
            }

            graphics.setDepth(y);

            this.objects.push(graphics);
        }
    }

    // ==========================================
    // TEXTO DE LARGADA
    // ==========================================

    createStartText() {

        const text = this.scene.add.text(

            this.startX + 53,

            this.centerY,

            'START',

            {

                fontFamily: 'Arial Black, Arial',

                fontSize: '18px',

                fontStyle: 'bold',

                color: '#ffffff',

                stroke: '#78522d',

                strokeThickness: 2
            }
        );

        text.setOrigin(0.5);

        text.setRotation(Math.PI / 2);

        text.setAlpha(0.8);

        text.setDepth(-9997);

        this.objects.push(text);
    }

    // ==========================================
    // CONTROLAR SEMAFORO
    // ==========================================

    setLights(state) {

        this.lightState = state;

        for (
            let index = 0;
            index < this.lights.length;
            index++
        ) {

            const { light, glow } =
                this.lights[index];

            if (state === 'go') {

                light.setFillStyle(0x39ff65);

                glow.setFillStyle(
                    0x39ff65,
                    0.25
                );

            } else if (index < state) {

                light.setFillStyle(0xff3333);

                glow.setFillStyle(
                    0xff3333,
                    0.25
                );

            } else {

                light.setFillStyle(0x443333);

                glow.setAlpha(0);

                continue;
            }

            glow.setAlpha(1);
        }
    }

    // ==========================================
    // OBTENER POSICION DE UN CORREDOR
    // ==========================================

    getPosition(index) {

        return this.positions[index] ?? null;
    }

    // ==========================================
    // OBTENER TODAS LAS POSICIONES
    // ==========================================

    getPositions() {

        return this.positions.map(position => ({

            x: position.x,

            y: position.y
        }));
    }

    // ==========================================
    // ELIMINAR RECURSOS
    // ==========================================

    destroy() {

        for (const object of this.objects) {

            object.destroy();
        }

        this.objects = [];

        this.lights = [];
    }
}