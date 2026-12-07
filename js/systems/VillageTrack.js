import { VillageGenerator } from './VillageGenerator.js';

export class VillageTrack {

    constructor(scene, options = {}) {

        this.scene = scene;

        this.sectorWidth = options.sectorWidth ?? 4096;
        this.height = options.height ?? 1536;

        this.roadWidth = options.roadWidth ?? 180;

        this.sectorCount = options.sectorCount ?? 4;

        this.seed = options.seed ?? 12345;

        this.width = this.sectorWidth * this.sectorCount;

        this.sectors = [];
    }

    // GENERAR PISTA COMPLETA

    generate() {

        this.sectors = [];

        for (let index = 0; index < this.sectorCount; index++) {

            this.generateSector(index);
        }

        console.log('VillageTrack generado', {

            sectors: this.sectorCount,
            width: this.width,
            height: this.height,
            roadWidth: this.roadWidth

        });

        return this;
    }

    // GENERAR SECTOR INDIVIDUAL

    generateSector(index) {

        const offsetX = index * this.sectorWidth;

        const seed = this.seed + index * 1000;

        const generator = new VillageGenerator(
            this.scene,
            {
                width: this.sectorWidth,
                height: this.height,
                roadWidth: this.roadWidth,
                seed: seed
            }
        ).generate();

        // DESPLAZAR TERRENO

        generator.terrain.x += offsetX;

        // DESPLAZAR CAMINO

        generator.road.x += offsetX;

        // DESPLAZAR DECORACION

        for (const object of generator.objects) {

            object.sprite.x += offsetX;
        }

        // REGISTRAR SECTOR

        const sector = {

            index,

            seed,

            offsetX,

            startX: offsetX,

            endX: offsetX + this.sectorWidth,

            generator

        };

        this.sectors.push(sector);

        return sector;
    }

    // OBTENER SECTOR SEGUN POSICION

    getSectorAt(x) {

        if (x < 0 || x >= this.width) {

            return null;
        }

        const index = Math.floor(
            x / this.sectorWidth
        );

        return this.sectors[index] ?? null;
    }

    // COMPROBAR COLISION GLOBAL

    canDrive(x, y) {

        if (
            x < 0 ||
            y < 0 ||
            x >= this.width ||
            y >= this.height
        ) {

            return false;
        }

        const sector = this.getSectorAt(x);

        if (!sector) {

            return false;
        }

        const localX = x - sector.offsetX;

        return sector.generator.canDrive(
            localX,
            y
        );
    }

    // POSICION INICIAL

    getSpawn() {

        return {

            x: 120,

            y: this.height / 2

        };
    }

    // POSICION FINAL

    getFinish() {

        return {

            x: this.width - 120,

            y: this.height / 2

        };
    }

    // OBTENER NUMERO DE SECTOR ACTUAL

    getSectorNumber(x) {

        const sector = this.getSectorAt(x);

        return sector ? sector.index + 1 : null;
    }

    // OBTENER PROGRESO DE CARRERA

    getProgress(x) {

        const start = this.getSpawn().x;
        const finish = this.getFinish().x;

        return Phaser.Math.Clamp(
            (x - start) / (finish - start),
            0,
            1
        );
    }
}