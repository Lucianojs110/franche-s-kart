export class ItemManager {

    constructor(scene, track) {

        this.scene = scene;
        this.track = track;

        this.items = [];
        this.coins = 0;

        this.rng = new Phaser.Math.RandomDataGenerator([
            String(track.seed),
            'items'
        ]);

        // CONFIGURACION DE RECOMPENSAS Y OBSTACULOS

        this.types = {

            fuel: {
                category: 'reward',
                size: 28,
                radius: 18,
                duration: 5000,
                multiplier: 1.35,
                label: '¡Gasolina!'
            },

            turbo: {
                category: 'reward',
                size: 30,
                radius: 20,
                duration: 3000,
                multiplier: 1.70,
                label: '¡Turbo!'
            },

            coin: {
                category: 'reward',
                size: 18,
                radius: 12,
                value: 1,
                label: '+1 moneda'
            },

            tools: {
                category: 'reward',
                size: 28,
                radius: 18,
                duration: 8000,
                multiplier: 1.40,
                label: '¡Motor mejorado!'
            },

            tire: {
                category: 'reward',
                size: 26,
                radius: 17,
                duration: 10000,
                multiplier: 1.50,
                label: '¡Mayor agarre!'
            },

            oil: {
                category: 'obstacle',
                size: 65,
                radius: 25,
                duration: 2000,
                multiplier: 0.15,
                label: '¡Aceite!'
            },

            water: {
                category: 'obstacle',
                size: 75,
                radius: 30,
                duration: 1200,
                multiplier: 0.60,
                label: '¡Agua!'
            },

            mud: {
                category: 'obstacle',
                size: 80,
                radius: 32,
                duration: 2500,
                multiplier: 0.45,
                label: '¡Barro!'
            },

            rock: {
                category: 'obstacle',
                size: 25,
                radius: 16,
                duration: 800,
                multiplier: 0.30,
                label: '¡Impacto!'
            },

            banana: {
                category: 'obstacle',
                size: 22,
                radius: 15,
                duration: 1500,
                multiplier: 0.20,
                label: '¡Derrape!'
            }
        };
    }

    // CARGAR RECURSOS GRAFICOS

    static preload(scene) {

        const rewards = [
            'fuel',
            'turbo',
            'coin',
            'tools',
            'tire'
        ];

        const obstacles = [
            'oil',
            'water',
            'mud',
            'rock',
            'banana'
        ];

        for (const type of rewards) {

            scene.load.image(
                `race-item-${type}`,
                `assets/items/${type}.png`
            );
        }

        for (const type of obstacles) {

            scene.load.image(
                `race-item-${type}`,
                `assets/obstacles/${type}.png`
            );
        }
    }

    // GENERAR ELEMENTOS EN TODOS LOS SECTORES

    generate() {

        for (const sector of this.track.sectors) {

            this.generateSector(sector);
        }

        console.log('Elementos de carrera generados', {

            total: this.items.length,

            rewards: this.items.filter(
                item => item.category === 'reward'
            ).length,

            obstacles: this.items.filter(
                item => item.category === 'obstacle'
            ).length
        });

        return this;
    }

    // GENERAR ELEMENTOS DE UN SECTOR

    generateSector(sector) {

        const rewards = [
            'fuel',
            'turbo',
            'tools',
            'tire'
        ];

        const obstacles = [
            'oil',
            'water',
            'mud',
            'rock',
            'banana'
        ];

        // RECOMPENSAS ESPECIALES

        for (let i = 0; i < 12; i++) {

            this.placeRandom(
                sector,
                this.rng.pick(rewards)
            );
        }

        // OBSTACULOS

        for (let i = 0; i < 18; i++) {

            this.placeRandom(
                sector,
                this.rng.pick(obstacles)
            );
        }

        // GRUPOS DE MONEDAS

        for (let i = 0; i < 8; i++) {

            this.placeCoinGroup(sector);
        }
    }

    // OBTENER POSICION DENTRO DEL CAMINO

    getRoadPosition(sector, index, lateral = 0) {

        const samples = sector.generator.roadSamples;

        if (
            index < 4 ||
            index >= samples.length - 4
        ) {

            return null;
        }

        const point = samples[index];

        const previous = samples[index - 4];

        const next = samples[index + 4];

        const angle = Math.atan2(
            next.y - previous.y,
            next.x - previous.x
        );

        const normal = angle + Math.PI / 2;

        return {

            x: sector.offsetX +
                point.x +
                Math.cos(normal) * lateral,

            y: point.y +
                Math.sin(normal) * lateral,

            angle
        };
    }

    // COMPROBAR ESPACIO DISPONIBLE

    canPlace(x, y, radius, spacing = 30) {

        // EVITAR SALIDA Y META

        if (
            x < 300 ||
            x > this.track.width - 300
        ) {

            return false;
        }

        // COMPROBAR CENTRO

        if (!this.track.canDrive(x, y)) {

            return false;
        }

        // COMPROBAR PERIMETRO

        for (let i = 0; i < 8; i++) {

            const angle = i * Math.PI / 4;

            const px = x + Math.cos(angle) * radius;

            const py = y + Math.sin(angle) * radius;

            if (!this.track.canDrive(px, py)) {

                return false;
            }
        }

        // EVITAR SUPERPOSICIONES

        for (const item of this.items) {

            const distance = Math.hypot(
                x - item.x,
                y - item.y
            );

            const minimum =
                radius + item.radius + spacing;

            if (distance < minimum) {

                return false;
            }
        }

        return true;
    }

    // COLOCAR ELEMENTO ALEATORIO

    placeRandom(sector, type) {

        const samples = sector.generator.roadSamples;

        const config = this.types[type];

        const maxLateral =
            this.track.roadWidth / 2 -
            config.radius -
            12;

        for (let attempt = 0; attempt < 60; attempt++) {

            const index = this.rng.between(
                10,
                samples.length - 11
            );

            const lateral = this.rng.between(
                -Math.floor(maxLateral),
                Math.floor(maxLateral)
            );

            const position = this.getRoadPosition(
                sector,
                index,
                lateral
            );

            if (!position) {

                continue;
            }

            if (!this.canPlace(
                position.x,
                position.y,
                config.radius
            )) {

                continue;
            }

            return this.addItem(
                type,
                position.x,
                position.y
            );
        }

        return null;
    }

    // GENERAR FILAS DE MONEDAS

    placeCoinGroup(sector) {

        const samples = sector.generator.roadSamples;

        const count = 5;

        const sampleSpacing = 12;

        const config = this.types.coin;

        const maxIndex =
            samples.length -
            count * sampleSpacing -
            10;

        if (maxIndex <= 10) {

            return;
        }

        for (let attempt = 0; attempt < 40; attempt++) {

            const start = this.rng.between(
                10,
                maxIndex
            );

            const lateral = this.rng.pick([
                -45,
                0,
                45
            ]);

            const positions = [];

            let valid = true;

            for (let i = 0; i < count; i++) {

                const index =
                    start + i * sampleSpacing;

                const position = this.getRoadPosition(
                    sector,
                    index,
                    lateral
                );

                if (
                    !position ||
                    !this.canPlace(
                        position.x,
                        position.y,
                        config.radius,
                        15
                    )
                ) {

                    valid = false;

                    break;
                }

                positions.push(position);
            }

            if (!valid) {

                continue;
            }

            for (const position of positions) {

                this.addItem(
                    'coin',
                    position.x,
                    position.y
                );
            }

            return;
        }
    }

    // CREAR SPRITE

    addItem(type, x, y) {

        const config = this.types[type];

        const sprite = this.scene.add.image(
            x,
            y,
            `race-item-${type}`
        );

        const scale = config.size / Math.max(
            sprite.width,
            sprite.height
        );

        sprite.setScale(scale);

        sprite.setOrigin(0.5);

        const item = {

            type,

            category: config.category,

            config,

            x,

            y,

            radius: config.radius,

            sprite,

            active: true,

            lastHit: -Infinity,

            tween: null
        };

        if (config.category === 'reward') {

            sprite.setDepth(y);

            // ANIMACION FLOTANTE

            item.tween = this.scene.tweens.add({

                targets: sprite,

                y: y - 5,

                duration: 650,

                yoyo: true,

                repeat: -1,

                ease: 'Sine.easeInOut',

                delay: this.rng.between(0, 500)
            });

        } else {

            // OBSTACULOS SOBRE EL SUELO

            sprite.setDepth(-9998);
        }

        this.items.push(item);

        return item;
    }

    // DETECTAR CONTACTOS CON EL KART

    update(kart, time) {

        if (!kart || !kart.sprite) {

            return;
        }

        const x = kart.sprite.x;

        const y = kart.sprite.y;

        const kartRadius = 14;

        for (const item of this.items) {

            if (!item.active) {

                continue;
            }

            // IGNORAR ELEMENTOS LEJANOS

            if (Math.abs(item.x - x) > 150) {

                continue;
            }

            const distance = Math.hypot(
                x - item.x,
                y - item.y
            );

            if (distance > kartRadius + item.radius) {

                continue;
            }

            if (item.category === 'reward') {

                this.collect(item, kart);

            } else {

                this.hitObstacle(
                    item,
                    kart,
                    time
                );
            }
        }
    }

    // RECOGER RECOMPENSA

    collect(item, kart) {

        item.active = false;

        if (item.tween) {

            item.tween.stop();
        }

        item.sprite.destroy();

        if (item.type === 'coin') {

            this.coins += item.config.value;

        } else {

            this.applyEffect(item, kart);
        }

        this.showMessage(

            item.x,

            item.y,

            item.config.label,

            '#ffe45e'
        );

        this.scene.events.emit(
            'item-collected',
            item.type,
            this.coins
        );
    }

    // IMPACTAR CONTRA OBSTACULO

    hitObstacle(item, kart, time) {

        // EVITAR IMPACTOS EN CADA FRAME

        if (time - item.lastHit < 1500) {

            return;
        }

        item.lastHit = time;

        this.applyEffect(item, kart);

        this.showMessage(

            item.x,

            item.y,

            item.config.label,

            '#ff6666'
        );

        this.scene.events.emit(
            'obstacle-hit',
            item.type
        );
    }

    // APLICAR EFECTO A LA FISICA DEL KART

    applyEffect(item, kart) {

        if (typeof kart.applyEffect === 'function') {

            kart.applyEffect(

                item.type,

                item.config.duration,

                item.config.multiplier
            );
        }
    }

    // MOSTRAR MENSAJE FLOTANTE

    showMessage(x, y, message, color) {

        const text = this.scene.add.text(

            x,

            y - 25,

            message,

            {

                fontFamily: 'Arial',

                fontSize: '15px',

                fontStyle: 'bold',

                color: color,

                stroke: '#000000',

                strokeThickness: 4
            }
        );

        text.setOrigin(0.5);

        text.setDepth(100000);

        this.scene.tweens.add({

            targets: text,

            y: y - 65,

            alpha: 0,

            duration: 1000,

            ease: 'Quad.easeOut',

            onComplete: () => {

                text.destroy();
            }
        });
    }

    // OBTENER MONEDAS RECOLECTADAS

    getCoins() {

        return this.coins;
    }

    // LIBERAR RECURSOS

    destroy() {

        for (const item of this.items) {

            if (item.tween) {

                item.tween.stop();
            }

            if (item.active) {

                item.sprite.destroy();
            }
        }

        this.items = [];
    }
}