export class EffectsManager {

    constructor(scene) {

        this.scene = scene;

        this.particles = [];

        this.kartStates = new WeakMap();

        this.maxParticles = 150;

        // CONFIGURACION DE EFECTOS

        this.types = {

            turbo: {
                size: 42,
                duration: 220,
                interval: 55,
                speed: 90
            },

            drift: {
                size: 38,
                duration: 650,
                interval: 85,
                speed: 25
            },

            dust: {
                size: 28,
                duration: 500,
                interval: 130,
                speed: 20
            },

            water: {
                size: 40,
                duration: 450,
                interval: 100,
                speed: 35
            },

            mud: {
                size: 38,
                duration: 500,
                interval: 100,
                speed: 30
            },

            impact: {
                size: 45,
                duration: 350,
                interval: 300,
                speed: 0
            },

            reward: {
                size: 50,
                duration: 600,
                interval: 200,
                speed: 0
            }
        };
    }

    // CARGAR RECURSOS GRAFICOS

    static preload(scene) {

        const types = [

            'turbo',
            'drift',
            'dust',
            'water',
            'mud',
            'impact',
            'reward'
        ];

        for (const type of types) {

            for (let frame = 0; frame < 8; frame++) {

                scene.load.image(

                    `effect-${type}-${frame}`,

                    `assets/effects/${type}/${frame}.png`
                );
            }
        }
    }

    // OBTENER ESTADO INDIVIDUAL DEL KART

    getKartState(kart) {

        if (!this.kartStates.has(kart)) {

            this.kartStates.set(kart, {

                lastEmission: {},

                previousBounce: false,

                previousEffects: new Set()
            });
        }

        return this.kartStates.get(kart);
    }

    // ACTUALIZAR EFECTOS DE UN VEHICULO

    updateKart(kart, time) {

        if (!kart || !kart.sprite) {

            return;
        }

        const state = this.getKartState(kart);

        const speed = Math.hypot(

            kart.vx,

            kart.vy
        );

        const hasEffect = (type) => {

            return typeof kart.hasEffect === 'function'
                && kart.hasEffect(type);
        };

        // TURBO

        if (hasEffect('turbo') && speed > 20) {

            this.emitBehind(
                kart,
                'turbo',
                time
            );
        }

        // GASOLINA

        if (
            hasEffect('fuel') &&
            !hasEffect('turbo') &&
            speed > 20
        ) {

            this.emitBehind(
                kart,
                'turbo',
                time,
                0.65
            );
        }

        // DERRAPE

        const drifting =

            hasEffect('oil') ||

            hasEffect('banana') ||

            (
                Math.abs(kart.steering) > 0.65 &&
                speed > 110
            );

        if (drifting && speed > 20) {

            this.emitWheels(
                kart,
                'drift',
                time
            );
        }

        // SALPICADURAS DE AGUA

        if (hasEffect('water') && speed > 10) {

            this.emitWheels(
                kart,
                'water',
                time
            );
        }

        // SALPICADURAS DE BARRO

        if (hasEffect('mud') && speed > 10) {

            this.emitWheels(
                kart,
                'mud',
                time
            );
        }

        // POLVO DEL CAMINO

        if (
            speed > 45 &&
            !drifting &&
            !hasEffect('water') &&
            !hasEffect('mud')
        ) {

            this.emitBehind(
                kart,
                'dust',
                time
            );
        }

        // DETECTAR IMPACTOS

        const bouncing = kart.bounceTime > 0;

        if (bouncing && !state.previousBounce) {

            this.emitImpact(kart);
        }

        state.previousBounce = bouncing;

        // DETECTAR NUEVAS RECOMPENSAS

        const rewardTypes = [

            'fuel',
            'turbo',
            'tools',
            'tire'
        ];

        const currentEffects = new Set();

        for (const type of rewardTypes) {

            if (!hasEffect(type)) {

                continue;
            }

            currentEffects.add(type);

            if (!state.previousEffects.has(type)) {

                this.emitReward(kart);
            }
        }

        state.previousEffects = currentEffects;
    }

    // CONTROLAR FRECUENCIA DE EMISION

    canEmit(kart, type, time) {

        const state = this.getKartState(kart);

        const config = this.types[type];

        const lastTime =
            state.lastEmission[type] ?? -Infinity;

        if (time - lastTime < config.interval) {

            return false;
        }

        state.lastEmission[type] = time;

        return true;
    }

    // EFECTOS DETRAS DEL VEHICULO

    emitBehind(kart, type, time, scale = 1) {

        if (!this.canEmit(kart, type, time)) {

            return;
        }

        const angle = kart.angle;

        const distance = 18;

        const x = kart.x -
            Math.cos(angle) * distance;

        const y = kart.y -
            Math.sin(angle) * distance;

        this.spawn(type, x, y, {

            angle: angle + Math.PI,

            scale,

            depth: kart.y - 1
        });
    }

    // EFECTOS EN LAS RUEDAS TRASERAS

    emitWheels(kart, type, time) {

        if (!this.canEmit(kart, type, time)) {

            return;
        }

        const angle = kart.angle;

        const rearDistance = 12;

        const wheelDistance = 12;

        const rearX = kart.x -
            Math.cos(angle) * rearDistance;

        const rearY = kart.y -
            Math.sin(angle) * rearDistance;

        const normal = angle + Math.PI / 2;

        // RUEDA IZQUIERDA

        this.spawn(

            type,

            rearX + Math.cos(normal) * wheelDistance,

            rearY + Math.sin(normal) * wheelDistance,

            {

                angle: angle + Math.PI + 0.5,

                depth: kart.y - 1
            }
        );

        // RUEDA DERECHA

        this.spawn(

            type,

            rearX - Math.cos(normal) * wheelDistance,

            rearY - Math.sin(normal) * wheelDistance,

            {

                angle: angle + Math.PI - 0.5,

                depth: kart.y - 1
            }
        );
    }

    // EFECTO DE IMPACTO

    emitImpact(kart) {

        const distance = 18;

        const x = kart.x +
            Math.cos(kart.angle) * distance;

        const y = kart.y +
            Math.sin(kart.angle) * distance;

        this.spawn('impact', x, y, {

            angle: kart.angle,

            depth: kart.y + 10
        });
    }

    // EFECTO DE RECOMPENSA

    emitReward(kart) {

        this.spawn(

            'reward',

            kart.x,

            kart.y - 12,

            {

                depth: kart.y + 20
            }
        );
    }

    // CREAR PARTICULA ANIMADA

    spawn(type, x, y, options = {}) {

        const config = this.types[type];

        if (!config) {

            return;
        }

        if (this.particles.length >= this.maxParticles) {

            return;
        }

        const texture = `effect-${type}-0`;

        if (!this.scene.textures.exists(texture)) {

            return;
        }

        const angle = options.angle ?? 0;

        const size = config.size *
            (options.scale ?? 1);

        const sprite = this.scene.add.image(

            x,

            y,

            texture
        );

        sprite

            .setOrigin(0.5)

            .setDisplaySize(size, size)

            .setDepth(options.depth ?? y)

            .setAlpha(1);

        // ORIENTAR LLAMAS SEGUN EL KART

        if (type === 'turbo') {

            sprite.setRotation(angle);
        }

        const particle = {

            type,

            sprite,

            x,

            y,

            size,

            age: 0,

            duration: config.duration,

            frame: 0,

            vx: Math.cos(angle) * config.speed,

            vy: Math.sin(angle) * config.speed
        };

        this.particles.push(particle);

        return particle;
    }

    // ACTUALIZAR TODAS LAS PARTICULAS

    update(dt) {

        const milliseconds = dt * 1000;

        for (
            let i = this.particles.length - 1;
            i >= 0;
            i--
        ) {

            const particle = this.particles[i];

            particle.age += milliseconds;

            const progress =

                particle.age / particle.duration;

            // ELIMINAR PARTICULA TERMINADA

            if (progress >= 1) {

                particle.sprite.destroy();

                this.particles.splice(i, 1);

                continue;
            }

            // CALCULAR FOTOGRAMA

            const frame = Math.min(

                7,

                Math.floor(progress * 8)
            );

            if (frame !== particle.frame) {

                particle.frame = frame;

                particle.sprite.setTexture(

                    `effect-${particle.type}-${frame}`
                );
            }

            // MOVIMIENTO

            particle.x += particle.vx * dt;

            particle.y += particle.vy * dt;

            // EXPANSION DEL HUMO Y POLVO

            let size = particle.size;

            if (
                particle.type === 'dust' ||
                particle.type === 'drift'
            ) {

                size *= 1 + progress * 0.6;
            }

            // DESVANECIMIENTO PROGRESIVO

            const alpha = 1 - progress;

            particle.sprite

                .setPosition(

                    particle.x,

                    particle.y
                )

                .setDisplaySize(size, size)

                .setAlpha(alpha);
        }
    }

    // ELIMINAR TODOS LOS EFECTOS

    destroy() {

        for (const particle of this.particles) {

            particle.sprite.destroy();
        }

        this.particles = [];

        this.kartStates = new WeakMap();
    }
}