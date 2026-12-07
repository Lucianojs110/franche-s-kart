export class Track {

    constructor(scene, data = null) {

        this.scene = scene;
        this.data = data;

        // ESCALA GENERAL DEL MAPA

        this.scale = 1.0;

        // ESCENARIOS EN ORDEN DE CARRERA

        this.sectorNames = [
            '01-village',
            '02-forest',
            '03-mountain',
            '04-beach'
        ];

        this.sectors = [];

        this.width = 0;
        this.height = 0;

        this.build();
    }

    build() {

        let offsetX = 0;

        for (const name of this.sectorNames) {

            const trackKey = `track-${name}`;
            const collisionKey = `collision-${name}`;

            // MASCARA DE COLISION

            const mask = this.scene.textures
                .get(collisionKey)
                .getSourceImage();

            const canvas = document.createElement('canvas');

            canvas.width = mask.width;
            canvas.height = mask.height;

            const ctx = canvas.getContext('2d', {
                willReadFrequently: true
            });

            ctx.drawImage(mask, 0, 0);

            const pixels = ctx.getImageData(
                0,
                0,
                canvas.width,
                canvas.height
            ).data;

            // DIMENSIONES DEL SECTOR

            const width = canvas.width * this.scale;
            const height = canvas.height * this.scale;

            // IMAGEN DEL ESCENARIO

            const image = this.scene.add
                .image(offsetX, 0, trackKey)
                .setOrigin(0)
                .setDisplaySize(width, height)
                .setDepth(-100000);

            // REGISTRAR SECTOR

            this.sectors.push({
                name,
                image,
                pixels,

                x: offsetX,
                y: 0,

                width,
                height,

                maskWidth: canvas.width,
                maskHeight: canvas.height
            });

            // POSICION DEL SIGUIENTE ESCENARIO

            offsetX += width;

            this.height = Math.max(
                this.height,
                height
            );
        }

        this.width = offsetX;

        console.log('Mapa de aventura cargado', {
            width: this.width,
            height: this.height,
            sectors: this.sectors.length
        });
    }

    // OBTENER SECTOR SEGUN COORDENADAS

    getSector(x, y) {

        return this.sectors.find(sector => {

            return (
                x >= sector.x &&
                x < sector.x + sector.width &&
                y >= sector.y &&
                y < sector.y + sector.height
            );

        }) ?? null;
    }

    // COMPROBAR SI EL KART PUEDE CIRCULAR

    canDrive(x, y) {

        const sector = this.getSector(x, y);

        if (!sector) {
            return false;
        }

        // COORDENADAS LOCALES DEL SECTOR

        const localX = Math.floor(
            (x - sector.x) / this.scale
        );

        const localY = Math.floor(
            (y - sector.y) / this.scale
        );

        if (
            localX < 0 ||
            localY < 0 ||
            localX >= sector.maskWidth ||
            localY >= sector.maskHeight
        ) {
            return false;
        }

        const index = (
            localY * sector.maskWidth + localX
        ) * 4;

        return sector.pixels[index] > 127;
    }

    // BUSCAR EL CENTRO TRANSITABLE DEL CAMINO

    getRoadCenter(sector, localX) {

        localX = Math.max(
            0,
            Math.min(
                sector.maskWidth - 1,
                Math.floor(localX)
            )
        );

        const centerY = Math.floor(
            sector.maskHeight / 2
        );

        let nearestY = null;
        let nearestDistance = Infinity;

        for (let y = 0; y < sector.maskHeight; y++) {

            const index = (
                y * sector.maskWidth + localX
            ) * 4;

            if (sector.pixels[index] > 127) {

                const distance = Math.abs(y - centerY);

                if (distance < nearestDistance) {
                    nearestDistance = distance;
                    nearestY = y;
                }
            }
        }

        if (nearestY === null) {
            return null;
        }

        let top = nearestY;
        let bottom = nearestY;

        while (
            top > 0 &&
            sector.pixels[
            ((top - 1) * sector.maskWidth + localX) * 4
            ] > 127
        ) {
            top--;
        }

        while (
            bottom < sector.maskHeight - 1 &&
            sector.pixels[
            ((bottom + 1) * sector.maskWidth + localX) * 4
            ] > 127
        ) {
            bottom++;
        }

        return {
            x: sector.x + localX * this.scale,
            y: sector.y + ((top + bottom) / 2) * this.scale
        };
    }

    // POSICION INICIAL DE LA CARRERA

    getSpawn() {

        const first = this.sectors[0];

        return this.getRoadCenter(first, 100);
    }

    // POSICION FINAL DE LA CARRERA

    getFinish() {

        const last = this.sectors[
            this.sectors.length - 1
        ];

        return this.getRoadCenter(
            last,
            last.maskWidth - 100
        );
    }

    // ESCENARIO ACTUAL DEL KART

    getSectorName(x, y) {

        return this.getSector(x, y)?.name ?? null;
    }
}