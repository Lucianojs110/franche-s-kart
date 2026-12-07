export class VillageGenerator {

    constructor(scene, options = {}) {

        this.scene = scene;

        // CONFIGURACION GENERAL

        this.width = options.width ?? 4096;
        this.height = options.height ?? 1536;

        this.roadWidth = options.roadWidth ?? 180;

        this.seed = options.seed ?? Date.now();

        this.edgeLength = 256;

        this.centerY = this.height / 2;

        this.points = [];
        this.roadSamples = [];
        this.objects = [];

        // GENERADOR ALEATORIO REPRODUCIBLE

        this.rng = new Phaser.Math.RandomDataGenerator([
            String(this.seed)
        ]);

        // TAMAÑOS DE LOS OBJETOS

        this.objectSizes = {

            tree: 95,
            flower_tree: 90,
            pine: 100,

            house_red: 150,
            house_blue: 140,

            market: 90,

            crate: 18,
            barrel: 24,

            fence: 55,
            flowers: 14,
            rocks: 28,
            bush: 35
        };
    }

    // RECURSOS GRAFICOS

    static preload(scene) {

        const tiles = [
            'grass',
            'grass_dark',
            'dirt',
            'stone'
        ];

        for (const tile of tiles) {

            scene.load.image(
                `village-tile-${tile}`,
                `assets/tiles/${tile}.png`
            );
        }

        const objects = [
            'tree',
            'flower_tree',
            'pine',
            'house_red',
            'house_blue',
            'market',
            'crate',
            'barrel',
            'fence',
            'flowers',
            'rocks',
            'bush'
        ];

        for (const object of objects) {

            scene.load.image(
                `village-object-${object}`,
                `assets/objects/village/${object}.png`
            );
        }
    }

    // GENERAR ESCENARIO COMPLETO

    generate() {

        this.generateRoad();

        this.createTerrain();

        this.createRoad();

        this.createCollision();

        this.createDecoration();

        console.log('Village generado', {

            seed: this.seed,
            width: this.width,
            height: this.height,
            objects: this.objects.length

        });

        return this;
    }

    // GENERAR RECORRIDO CON CURVAS CIRCULARES

    generateRoad() {

        this.points = [];
        this.roadSamples = [];

        const radius = 170;
        const step = 3;

        let x = 0;
        let y = this.centerY;
        let angle = 0;

        const addPoint = () => {

            this.roadSamples.push({
                x,
                y
            });
        };

        // GENERAR TRAMO RECTO

        const straight = (length) => {

            if (length <= 0) {
                return;
            }

            const steps = Math.ceil(length / step);

            const distance = length / steps;

            for (let i = 0; i < steps; i++) {

                x += Math.cos(angle) * distance;

                y += Math.sin(angle) * distance;

                addPoint();
            }
        };

        // GENERAR CURVA CIRCULAR

        const arc = (degrees, r = radius) => {

            const radians = degrees * Math.PI / 180;

            const sign = Math.sign(radians);

            const length = Math.abs(radians) * r;

            const steps = Math.ceil(length / step);

            const increment = radians / steps;

            for (let i = 0; i < steps; i++) {

                const nextAngle = angle + increment;

                x += sign * r * (
                    Math.sin(nextAngle) -
                    Math.sin(angle)
                );

                y += sign * r * (
                    Math.cos(angle) -
                    Math.cos(nextAngle)
                );

                angle = nextAngle;

                addPoint();
            }
        };

        // GENERAR DESPLAZAMIENTO LATERAL

        const shift = (direction, length) => {

            arc(90 * direction);

            straight(length);

            arc(-90 * direction);
        };

        // POSICION INICIAL

        addPoint();

        // ENTRADA RECTA DEL SECTOR

        straight(this.edgeLength);

        // DIRECCION INICIAL ALEATORIA

        const direction = this.rng.pick([-1, 1]);

        // LIMITES VERTICALES

        const availableHeight = Math.min(
            this.centerY,
            this.height - this.centerY
        );

        const maxOffset = Math.min(
            520,
            availableHeight - this.roadWidth / 2 - 30
        );

        const maxStraight = Math.max(
            0,
            maxOffset - radius * 2
        );

        const offsetA = this.rng.between(
            0,
            Math.floor(maxStraight)
        );

        const offsetB = this.rng.between(
            0,
            Math.floor(maxStraight)
        );

        const offsetC = this.rng.between(
            0,
            Math.floor(maxStraight)
        );

        // PRIMER GRUPO DE CURVAS

        shift(direction, offsetA);

        straight(120);

        shift(-direction, offsetA);

        // RECTA DE ACELERACION

        straight(
            this.rng.between(140, 240)
        );

        // SEGUNDO GRUPO DE CURVAS

        shift(-direction, offsetB);

        straight(140);

        shift(direction, offsetB);

        // RECTA INTERMEDIA

        straight(
            this.rng.between(100, 180)
        );

        // TERCER GRUPO DE CURVAS

        shift(direction, offsetC);

        straight(100);

        shift(-direction, offsetC);

        // NORMALIZAR DIRECCION Y ALTURA

        angle = 0;

        y = this.centerY;

        // SALIDA RECTA DEL SECTOR

        straight(this.width - x);

        // GARANTIZAR POSICION FINAL EXACTA

        const lastPoint = this.roadSamples[
            this.roadSamples.length - 1
        ];

        lastPoint.x = this.width;
        lastPoint.y = this.centerY;

        console.log('Recorrido generado', {

            seed: this.seed,
            points: this.roadSamples.length,
            radius: radius

        });
    }

    // CREAR TERRENO

    createTerrain() {

        this.terrain = this.scene.add.tileSprite(
            0,
            0,
            this.width,
            this.height,
            'village-tile-grass'
        );

        this.terrain
            .setOrigin(0)
            .setTileScale(0.5)
            .setDepth(-10000);
    }

    // DIBUJAR GEOMETRIA DEL CAMINO

    drawRoadPath(ctx) {

        ctx.beginPath();

        this.roadSamples.forEach((point, index) => {

            if (index === 0) {

                ctx.moveTo(
                    point.x,
                    point.y
                );

            } else {

                ctx.lineTo(
                    point.x,
                    point.y
                );
            }
        });
    }

    // CREAR CAMINO CON TEXTURA

    createRoad() {

        const key = `village-road-${this.seed}`;

        if (this.scene.textures.exists(key)) {

            this.scene.textures.remove(key);
        }

        const texture = this.scene.textures.createCanvas(
            key,
            this.width,
            this.height
        );

        const ctx = texture.context;

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // BORDE EXTERIOR

        this.drawRoadPath(ctx);

        ctx.lineWidth = this.roadWidth + 12;

        ctx.strokeStyle = '#79502b';

        ctx.stroke();

        // BORDE INTERIOR

        this.drawRoadPath(ctx);

        ctx.lineWidth = this.roadWidth + 5;

        ctx.strokeStyle = '#b47a38';

        ctx.stroke();

        // TEXTURA PRINCIPAL

        const dirt = this.scene.textures
            .get('village-tile-dirt')
            .getSourceImage();

        const tile = document.createElement('canvas');

        tile.width = 64;
        tile.height = 64;

        const tileCtx = tile.getContext('2d');

        tileCtx.imageSmoothingEnabled = false;

        tileCtx.drawImage(
            dirt,
            0,
            0,
            tile.width,
            tile.height
        );

        const pattern = ctx.createPattern(
            tile,
            'repeat'
        );

        this.drawRoadPath(ctx);

        ctx.lineWidth = this.roadWidth;

        ctx.strokeStyle = pattern;

        ctx.stroke();

        texture.refresh();

        this.road = this.scene.add.image(
            0,
            0,
            key
        );

        this.road
            .setOrigin(0)
            .setDepth(-9999);
    }

    // GENERAR MASCARA DE COLISION

    createCollision() {

        this.collisionCanvas = document.createElement(
            'canvas'
        );

        this.collisionCanvas.width = this.width;

        this.collisionCanvas.height = this.height;

        const ctx = this.collisionCanvas.getContext(
            '2d',
            {
                willReadFrequently: true
            }
        );

        ctx.fillStyle = '#000000';

        ctx.fillRect(
            0,
            0,
            this.width,
            this.height
        );

        ctx.lineCap = 'round';

        ctx.lineJoin = 'round';

        this.drawRoadPath(ctx);

        ctx.lineWidth = this.roadWidth;

        ctx.strokeStyle = '#ffffff';

        ctx.stroke();

        this.collisionPixels = ctx.getImageData(
            0,
            0,
            this.width,
            this.height
        ).data;
    }

    // COMPROBAR COLISION

    canDrive(x, y) {

        x = Math.floor(x);

        y = Math.floor(y);

        if (
            x < 0 ||
            y < 0 ||
            x >= this.width ||
            y >= this.height
        ) {

            return false;
        }

        const index = (
            y * this.width + x
        ) * 4;

        return this.collisionPixels[index] > 127;
    }

    // DISTANCIA AL CENTRO DEL CAMINO

    distanceToRoad(x, y) {

        let minDistance = Infinity;

        for (
            let i = 0;
            i < this.roadSamples.length;
            i += 4
        ) {

            const point = this.roadSamples[i];

            const dx = x - point.x;

            const dy = y - point.y;

            const distance = dx * dx + dy * dy;

            if (distance < minDistance) {

                minDistance = distance;
            }
        }

        return Math.sqrt(minDistance);
    }

    // COMPROBAR ESPACIO PARA UN OBJETO

    canPlaceObject(x, y, size) {

        const radius = size / 2;

        // NO COLOCAR OBJETOS EN LAS UNIONES

        if (
            x - radius < this.edgeLength ||
            x + radius > this.width - this.edgeLength ||
            y - radius < 0 ||
            y + radius > this.height
        ) {

            return false;
        }

        // NO INVADIR EL CAMINO

        const distance = this.distanceToRoad(x, y);

        if (
            distance <
            this.roadWidth / 2 + radius + 12
        ) {

            return false;
        }

        // NO SUPERPONER OBJETOS

        for (const object of this.objects) {

            const dx = x - object.x;

            const dy = y - object.y;

            const minDistance =
                radius + object.radius + 4;

            if (
                dx * dx + dy * dy <
                minDistance * minDistance
            ) {

                return false;
            }
        }

        return true;
    }

    // COLOCAR OBJETO

    addObject(type, x, y, size = null) {

        size = size ?? this.objectSizes[type];

        if (!this.canPlaceObject(x, y, size)) {

            return null;
        }

        const sprite = this.scene.add.image(
            x,
            y,
            `village-object-${type}`
        );

        // CONSERVAR PROPORCIONES

        const scale = size / Math.max(
            sprite.width,
            sprite.height
        );

        sprite.setScale(scale);

        sprite.setOrigin(0.5);

        // PROFUNDIDAD SEGUN POSICION VERTICAL

        sprite.setDepth(
            y + sprite.displayHeight / 2
        );

        this.objects.push({

            type,
            x,
            y,

            radius: size / 2,

            sprite
        });

        return sprite;
    }

    // GENERAR DECORACION

    createDecoration() {

        // CASAS Y MERCADOS

        this.placeRoadsideObjects(
            [
                'house_red',
                'house_blue',
                'market'
            ],
            28,
            95,
            170
        );

        // ARBOLES

        this.placeRoadsideObjects(
            [
                'tree',
                'flower_tree',
                'pine'
            ],
            85,
            60,
            160
        );

        // CERCAS

        this.placeRoadsideObjects(
            ['fence'],
            45,
            35,
            100
        );

        // OBJETOS PEQUEÑOS

        this.placeRoadsideObjects(
            [
                'crate',
                'barrel',
                'rocks',
                'bush'
            ],
            100,
            25,
            100
        );

        // FLORES

        this.placeRoadsideObjects(
            ['flowers'],
            180,
            15,
            120
        );

        // VEGETACION SECUNDARIA

        this.createBackgroundVegetation();
    }

    // DISTRIBUIR OBJETOS A LOS LADOS DEL CAMINO

    placeRoadsideObjects(
        types,
        count,
        minOffset,
        maxOffset
    ) {

        let placed = 0;

        let attempts = 0;

        while (
            placed < count &&
            attempts < count * 25
        ) {

            attempts++;

            const index = this.rng.between(
                5,
                this.roadSamples.length - 6
            );

            const point = this.roadSamples[index];

            const previous = this.roadSamples[index - 4];

            const next = this.roadSamples[index + 4];

            // DIRECCION DEL CAMINO

            const angle = Math.atan2(
                next.y - previous.y,
                next.x - previous.x
            );

            // DIRECCION PERPENDICULAR

            const normal = angle + Math.PI / 2;

            const side = this.rng.pick([-1, 1]);

            const type = this.rng.pick(types);

            const size = this.objectSizes[type];

            const distance =
                this.roadWidth / 2 +
                size / 2 +
                this.rng.between(
                    minOffset,
                    maxOffset
                );

            const x =
                point.x +
                Math.cos(normal) * distance * side;

            const y =
                point.y +
                Math.sin(normal) * distance * side;

            const object = this.addObject(
                type,
                x,
                y,
                size
            );

            if (object) {

                placed++;
            }
        }
    }

    // VEGETACION ALEJADA DEL CAMINO

    createBackgroundVegetation() {

        const types = [
            'tree',
            'pine',
            'bush',
            'rocks'
        ];

        for (let i = 0; i < 180; i++) {

            const x = this.rng.between(
                this.edgeLength + 50,
                this.width - this.edgeLength - 50
            );

            const y = this.rng.between(
                60,
                this.height - 60
            );

            const distance = this.distanceToRoad(
                x,
                y
            );

            if (
                distance <
                this.roadWidth / 2 + 200
            ) {

                continue;
            }

            this.addObject(
                this.rng.pick(types),
                x,
                y
            );
        }
    }

    // POSICION INICIAL

    getSpawn() {

        return {

            x: 120,

            y: this.centerY
        };
    }

    // POSICION FINAL

    getFinish() {

        return {

            x: this.width - 120,

            y: this.centerY
        };
    }

    // EXPORTAR MASCARA DE COLISION

    exportCollision() {

        return this.collisionCanvas.toDataURL(
            'image/png'
        );
    }
}