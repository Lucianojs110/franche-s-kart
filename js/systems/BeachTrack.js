import { VillageTrack } from './VillageTrack.js';
import { BeachGenerator } from './BeachGenerator.js';

export class BeachTrack extends VillageTrack {

    constructor(scene, options = {}) {

        super(scene, options);

        this.id = 'beach';

        this.name = 'Costa Tropical';
    }

    // ==========================================
    // GENERAR PISTA COMPLETA
    // ==========================================

    generate() {

        this.sectors = [];

        for (
            let index = 0;
            index < this.sectorCount;
            index++
        ) {

            this.generateSector(index);
        }

        console.log('BeachTrack generado', {

            name: this.name,

            sectors: this.sectorCount,

            width: this.width,

            height: this.height,

            roadWidth: this.roadWidth,

            seed: this.seed
        });

        return this;
    }

    // ==========================================
    // GENERAR SECTOR INDIVIDUAL
    // ==========================================

    generateSector(index) {

        const offsetX =
            index * this.sectorWidth;

        const seed =
            this.seed + index * 1000;

        // GENERAR ESCENARIO COSTERO

        const generator = new BeachGenerator(

            this.scene,

            {
                width: this.sectorWidth,

                height: this.height,

                roadWidth: this.roadWidth,

                seed: seed
            }

        ).generate();

        // ======================================
        // DESPLAZAR TERRENO
        // ======================================

        generator.terrain.x += offsetX;

        // ======================================
        // DESPLAZAR CARRETERA
        // ======================================

        generator.road.x += offsetX;

        // ======================================
        // DESPLAZAR DECORACION
        // ======================================

        for (const object of generator.objects) {

            object.sprite.x += offsetX;
        }

        // ======================================
        // REGISTRAR SECTOR
        // ======================================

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

    // ==========================================
    // OBTENER COSTA SEGUN POSICION GLOBAL
    // ==========================================

    getCoastAt(x) {

        const sector = this.getSectorAt(x);

        if (!sector) {

            return null;
        }

        const localX = x - sector.offsetX;

        const coast =
            sector.generator.getCoastAt(localX);

        if (!coast) {

            return null;
        }

        return {

            ...coast,

            x: coast.x + sector.offsetX
        };
    }
}