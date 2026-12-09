import { VillageGenerator } from './VillageGenerator.js';

export class BeachGenerator extends VillageGenerator {

    constructor(scene, options = {}) {

        super(scene, options);

        // CONFIGURACION DE LA COSTA

        this.cliffOffset = 20;
        this.cliffHeight = 65;
        this.beachWidth = 210;
        this.shoreWidth = 24;

        this.coastSamples = [];

        // TAMAÑOS DE LOS OBJETOS

        this.objectSizes = {

            // PALMERAS

            palm: 110,
            palm_2: 95,
            palm_small: 65,

            // VEGETACION

            bush: 35,
            flowers: 18,

            // ROCAS

            rocks: 45,
            rock: 28,

            // SOMBRILLAS CON PERSONAS

            umbrella: 85,
            umbrella_blue: 85,
            umbrella_2: 85,
            umbrella_blue_2: 85,

            // DECORACION DEL CAMINO

            fence: 55,
            sign: 40,
            barrel: 24,
            bench: 45,

            // DECORACION DE LA PLAYA

            crab: 18,
            sandcastle: 32,
            lifeguard: 85,

            surfboard: 45,
            lifebuoy: 28,
            shell: 12
        };
    }

    // ==========================================
    // CARGAR RECURSOS GRAFICOS
    // ==========================================

    static preload(scene) {

        const tiles = [

            'grass',
            'grass_flowers',
            'grass_sand',
            'sand',
            'road',
            'road_straight',
            'road_curve',
            'cliff',
            'shore',
            'water'
        ];

        for (const tile of tiles) {

            scene.load.image(
                `beach-tile-${tile}`,
                `assets/tiles/beach/${tile}.png`
            );
        }

        const objects = [

            'palm',
            'palm_2',
            'palm_small',

            'bush',
            'flowers',

            'rocks',
            'rock',

            'umbrella',
            'umbrella_blue',
            'umbrella_2',
            'umbrella_blue_2',

            'fence',
            'sign',
            'barrel',
            'bench',

            'crab',
            'sandcastle',
            'lifeguard',

            'surfboard',
            'lifebuoy',
            'shell'
        ];

        for (const object of objects) {

            scene.load.image(
                `beach-object-${object}`,
                `assets/objects/beach/${object}.png`
            );
        }
    }

    // ==========================================
    // GENERAR ESCENARIO
    // ==========================================

    generate() {

        this.generateRoad();

        this.generateCoast();

        this.createTerrain();

        this.createRoad();

        this.createCollision();

        this.createDecoration();

        console.log('Beach generado', {

            seed: this.seed,
            width: this.width,
            height: this.height,

            points: this.roadSamples.length,

            objects: this.objects.length
        });

        return this;
    }

    // ==========================================
    // GENERAR RECORRIDO COSTERO
    // ==========================================

    generateRoad() {

        this.points = [];

        this.roadSamples = [];

        const step = 4;

        const amplitudeA = this.rng.between(
            130,
            220
        );

        const amplitudeB = this.rng.between(
            45,
            85
        );

        const phase = this.rng.frac() * Math.PI * 2;

        const usableWidth =
            this.width - this.edgeLength * 2;

        for (let x = 0; x <= this.width; x += step) {

            let y = this.centerY;

            if (
                x > this.edgeLength &&
                x < this.width - this.edgeLength
            ) {

                const t =
                    (x - this.edgeLength) /
                    usableWidth;

                // TRANSICION SUAVE ENTRE SECTORES

                const envelope = Math.pow(
                    Math.sin(Math.PI * t),
                    2
                );

                // CURVAS PRINCIPALES

                const waveA =
                    Math.sin(
                        t * Math.PI * 6 + phase
                    ) * amplitudeA;

                // CURVAS SECUNDARIAS

                const waveB =
                    Math.sin(
                        t * Math.PI * 12
                    ) * amplitudeB;

                y +=
                    (waveA + waveB) *
                    envelope;
            }

            this.roadSamples.push({
                x,
                y
            });
        }

        const last = this.roadSamples[
            this.roadSamples.length - 1
        ];

        last.x = this.width;

        last.y = this.centerY;

        console.log(
            'Recorrido costero generado:',
            this.roadSamples.length
        );
    }

    // ==========================================
    // GENERAR LINEAS DE LA COSTA
    // ==========================================

    generateCoast() {

        this.coastSamples = [];

        for (const point of this.roadSamples) {

            const cliffTop =
                point.y +
                this.roadWidth / 2 +
                this.cliffOffset;

            const cliffBottom =
                cliffTop +
                this.cliffHeight;

            const shore =
                cliffBottom +
                this.beachWidth;

            this.coastSamples.push({

                x: point.x,

                roadY: point.y,

                cliffTop,

                cliffBottom,

                shore
            });
        }
    }

    // ==========================================
    // OBTENER POSICION DE LA COSTA
    // ==========================================

    getCoastAt(x) {

        const index = Phaser.Math.Clamp(

            Math.round(
                x / this.width *
                (this.coastSamples.length - 1)
            ),

            0,

            this.coastSamples.length - 1
        );

        return this.coastSamples[index];
    }

    // ==========================================
    // CREAR PATRON DE TEXTURA
    // ==========================================

    createPattern(ctx, name, width = 64, height = 64) {

        const key = `beach-tile-${name}`;

        if (!this.scene.textures.exists(key)) {

            return null;
        }

        const source = this.scene.textures
            .get(key)
            .getSourceImage();

        const tile = document.createElement(
            'canvas'
        );

        tile.width = width;

        tile.height = height;

        const tileCtx = tile.getContext('2d');

        tileCtx.imageSmoothingEnabled = false;

        tileCtx.drawImage(

            source,

            0,
            0,

            width,
            height
        );

        return ctx.createPattern(
            tile,
            'repeat'
        );
    }

    // ==========================================
    // DIBUJAR REGION ENTRE DOS LINEAS
    // ==========================================

    drawRegion(ctx, top, bottom, fill) {

        ctx.beginPath();

        for (
            let i = 0;
            i < this.coastSamples.length;
            i++
        ) {

            const point = this.coastSamples[i];

            const y = top(point);

            if (i === 0) {

                ctx.moveTo(point.x, y);

            } else {

                ctx.lineTo(point.x, y);
            }
        }

        for (
            let i = this.coastSamples.length - 1;
            i >= 0;
            i--
        ) {

            const point = this.coastSamples[i];

            ctx.lineTo(

                point.x,

                bottom(point)
            );
        }

        ctx.closePath();

        ctx.fillStyle = fill;

        ctx.fill();
    }

    // ==========================================
    // DIBUJAR LINEA COSTERA
    // ==========================================

    drawCoastLine(ctx, selector, color, width) {

        ctx.beginPath();

        this.coastSamples.forEach((point, index) => {

            const y = selector(point);

            if (index === 0) {

                ctx.moveTo(point.x, y);

            } else {

                ctx.lineTo(point.x, y);
            }
        });

        ctx.lineWidth = width;

        ctx.strokeStyle = color;

        ctx.lineJoin = 'round';

        ctx.stroke();
    }

    // ==========================================
    // CREAR TERRENO COMPLETO
    // ==========================================

    createTerrain() {

        const key =
            `beach-terrain-${this.seed}`;

        if (this.scene.textures.exists(key)) {

            this.scene.textures.remove(key);
        }

        const texture =
            this.scene.textures.createCanvas(

                key,

                this.width,

                this.height
            );

        const ctx = texture.context;

        ctx.imageSmoothingEnabled = false;

        // TEXTURAS

        const grass = this.createPattern(
            ctx, 'grass', 96, 96
        );

        const sand = this.createPattern(
            ctx, 'sand', 96, 96
        );

        const water = this.createPattern(
            ctx, 'water', 128, 128
        );

        const cliff = this.createPattern(
            ctx, 'cliff', 96, 85
        );

        // ======================================
        // MAR
        // ======================================

        ctx.fillStyle =
            water ?? '#159fc3';

        ctx.fillRect(

            0,
            0,

            this.width,

            this.height
        );

        // ======================================
        // PLAYA DE ARENA
        // ======================================

        this.drawRegion(

            ctx,

            () => 0,

            point => point.shore,

            sand ?? '#eac17c'
        );

        // ======================================
        // ACANTILADO
        // ======================================

        this.drawRegion(

            ctx,

            point => point.cliffTop,

            point => point.cliffBottom,

            cliff ?? '#93633e'
        );

        // SOMBRA INFERIOR DEL ACANTILADO

        this.drawCoastLine(

            ctx,

            point => point.cliffBottom,

            'rgba(65, 39, 20, 0.35)',

            8
        );

        // ======================================
        // TERRENO SUPERIOR DE CESPED
        // ======================================

        this.drawRegion(

            ctx,

            () => 0,

            point => point.cliffTop,

            grass ?? '#72ad35'
        );

        // BORDE DEL ACANTILADO

        this.drawCoastLine(

            ctx,

            point => point.cliffTop,

            '#426f24',

            5
        );

        // ======================================
        // ARENA HUMEDA
        // ======================================

        this.drawRegion(

            ctx,

            point => point.shore - 18,

            point => point.shore,

            'rgba(174, 123, 64, 0.25)'
        );

        // ======================================
        // AGUA POCO PROFUNDA
        // ======================================

        this.drawRegion(

            ctx,

            point => point.shore,

            point => point.shore + this.shoreWidth,

            'rgba(117, 231, 218, 0.45)'
        );

        // ESPUMA DE LAS OLAS

        this.drawCoastLine(

            ctx,

            point => point.shore,

            '#e8fff5',

            4
        );

        this.drawCoastLine(

            ctx,

            point => point.shore + 18,

            'rgba(230, 255, 255, 0.55)',

            2
        );

        texture.refresh();

        this.terrain = this.scene.add.image(

            0,

            0,

            key
        );

        this.terrain

            .setOrigin(0)

            .setDepth(-10000);
    }

    // ==========================================
    // CREAR CARRETERA
    // ==========================================

    createRoad() {

        const key =
            `beach-road-${this.seed}`;

        if (this.scene.textures.exists(key)) {

            this.scene.textures.remove(key);
        }

        const texture =
            this.scene.textures.createCanvas(

                key,

                this.width,

                this.height
            );

        const ctx = texture.context;

        ctx.lineCap = 'round';

        ctx.lineJoin = 'round';

        ctx.imageSmoothingEnabled = false;

        // BORDE EXTERIOR

        this.drawRoadPath(ctx);

        ctx.lineWidth =
            this.roadWidth + 14;

        ctx.strokeStyle = '#75603a';

        ctx.stroke();

        // BORDE CLARO

        this.drawRoadPath(ctx);

        ctx.lineWidth =
            this.roadWidth + 7;

        ctx.strokeStyle = '#e6ce98';

        ctx.stroke();

        // SUPERFICIE DEL CAMINO

        const roadPattern =
            this.createPattern(
                ctx,
                'sand',
                64,
                64
            );

        this.drawRoadPath(ctx);

        ctx.lineWidth = this.roadWidth;

        ctx.strokeStyle =
            roadPattern ?? '#cfa66b';

        ctx.stroke();

        // LINEA CENTRAL

        this.drawRoadPath(ctx);

        ctx.lineWidth = 2;

        ctx.strokeStyle =
            'rgba(255, 248, 220, 0.70)';

        ctx.setLineDash([18, 18]);

        ctx.stroke();

        ctx.setLineDash([]);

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

    // ==========================================
    // COLOCAR OBJETO
    // ==========================================

    addObject(type, x, y, size = null) {

        size = size ?? this.objectSizes[type];

        if (!Number.isFinite(size)) {

            return null;
        }

        const key = `beach-object-${type}`;

        if (!this.scene.textures.exists(key)) {

            return null;
        }

        if (!this.canPlaceObject(x, y, size)) {

            return null;
        }

        const sprite = this.scene.add.image(

            x,

            y,

            key
        );

        const scale = size / Math.max(

            sprite.width,

            sprite.height
        );

        sprite

            .setScale(scale)

            .setOrigin(0.5)

            .setDepth(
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

    // ==========================================
    // DISTRIBUIR OBJETOS POR ZONA
    // ==========================================

    placeZoneObjects(types, count, zone) {

        let placed = 0;

        let attempts = 0;

        while (

            placed < count &&

            attempts < count * 30
        ) {

            attempts++;

            const type = this.rng.pick(types);

            const size = this.objectSizes[type];

            const radius = size / 2;

            const x = this.rng.between(

                this.edgeLength + radius,

                this.width -
                this.edgeLength -
                radius
            );

            const coast = this.getCoastAt(x);

            let minY;

            let maxY;

            switch (zone) {

                // VEGETACION SUPERIOR

                case 'grass':

                    minY = radius + 20;

                    maxY =
                        coast.roadY -
                        this.roadWidth / 2 -
                        radius -
                        20;

                    break;

                // BORDE SUPERIOR DEL ACANTILADO

                case 'cliff':

                    minY =
                        coast.roadY +
                        this.roadWidth / 2 +
                        radius +
                        12;

                    maxY =
                        coast.cliffTop -
                        radius -
                        5;

                    break;

                // PLAYA INFERIOR

                case 'beach':

                    minY =
                        coast.cliffBottom +
                        radius +
                        15;

                    maxY =
                        coast.shore -
                        radius -
                        20;

                    break;

                // ROCAS EN EL AGUA

                case 'water':

                    minY =
                        coast.shore +
                        radius +
                        35;

                    maxY =
                        this.height -
                        radius -
                        15;

                    break;

                default:

                    return;
            }

            if (maxY <= minY) {

                continue;
            }

            const y = this.rng.between(

                Math.ceil(minY),

                Math.floor(maxY)
            );

            const sprite = this.addObject(

                type,

                x,

                y,

                size
            );

            if (sprite) {

                placed++;
            }
        }
    }

    // ==========================================
    // GENERAR DECORACION TROPICAL
    // ==========================================
    createDecoration() {

        // PUESTOS DE GUARDAVIDAS
        // PRIORIDAD PARA LOS OBJETOS GRANDES

        this.placeZoneObjects(
            ['lifeguard'],
            6,
            'beach'
        );

        // SOMBRILLAS CON PERSONAS

        this.placeZoneObjects(
            [
                'umbrella',
                'umbrella_blue',
                'umbrella_2',
                'umbrella_blue_2'
            ],
            22,
            'beach'
        );

        // PALMERAS DEL LADO VERDE

        this.placeZoneObjects(
            [
                'palm',
                'palm_2',
                'palm_small'
            ],
            65,
            'grass'
        );

        // PALMERAS EN LA PLAYA

        this.placeZoneObjects(
            [
                'palm',
                'palm_2',
                'palm_small'
            ],
            12,
            'beach'
        );

        // VEGETACION SECUNDARIA

        this.placeZoneObjects(
            [
                'bush',
                'flowers',
                'rocks'
            ],
            120,
            'grass'
        );

        // BANCOS

        this.placeZoneObjects(
            ['bench'],
            15,
            'grass'
        );

        // BARRILES

        this.placeZoneObjects(
            ['barrel'],
            10,
            'grass'
        );

        // CERCAS Y CARTELES

        this.placeZoneObjects(
            ['fence', 'sign'],
            20,
            'grass'
        );

        // TABLAS DE SURF

        this.placeZoneObjects(
            ['surfboard'],
            8,
            'beach'
        );

        // CASTILLOS DE ARENA

        this.placeZoneObjects(
            ['sandcastle'],
            8,
            'beach'
        );

        // SALVAVIDAS

        this.placeZoneObjects(
            ['lifebuoy'],
            6,
            'beach'
        );

        // CANGREJOS

        this.placeZoneObjects(
            ['crab'],
            15,
            'beach'
        );

        // CARACOLES

        this.placeZoneObjects(
            ['shell'],
            20,
            'beach'
        );

        // ROCAS EN EL MAR

        this.placeZoneObjects(
            ['rock', 'rocks'],
            18,
            'water'
        );

        // ==========================================
        // VERIFICAR OBJETOS GENERADOS
        // ==========================================

        const summary = {};

        for (const object of this.objects) {

            summary[object.type] =
                (summary[object.type] ?? 0) + 1;
        }

        console.log(
            'Decoracion del sector:',
            this.seed
        );

        console.table(summary);

        console.log(
            'Guardavidas colocados:',
            summary.lifeguard ?? 0
        );
    }
}