// DIRECCIONES DE LOS OPONENTES

const DIRECTIONS_8 = [
    'E',
    'SE',
    'S',
    'SW',
    'W',
    'NW',
    'N',
    'NE'
];

// DIRECCIONES DE FRANCHE

const DIRECTIONS_16 = [
    'E',
    'ESE',
    'SE',
    'SSE',
    'S',
    'SSW',
    'SW',
    'WSW',
    'W',
    'WNW',
    'NW',
    'NNW',
    'N',
    'NNE',
    'NE',
    'ENE'
];

export class Kart {
    constructor(scene, x, y, options = {}) {

        this.scene = scene;

        this.character = options.character ?? 'franche';

        this.directions = options.directions ?? (
            this.character === 'franche'
                ? DIRECTIONS_16
                : DIRECTIONS_8
        );

        // ORIENTACIONES FISICAS

        this.movementDirections = 32;
        this.steeringAngle = 0;

        this.x = x;
        this.y = y;

        this.angle = 0;
        this.speed = 0;

        this.vx = 0;
        this.vy = 0;

        this.steering = 0;
        this.bounceTime = 0;

        // CONFIGURACION ORIGINAL

        this.size = options.size ?? 45;

        this.maxSpeed = options.maxSpeed ?? 170;
        this.acceleration = options.acceleration ?? 260;
        this.brake = options.brake ?? 400;
        this.turnSpeed = options.turnSpeed ?? (
            this.character === 'franche' ? 3.5 : 2.2
        );
        this.grip = options.grip ?? 14;
        this.bounce = options.bounce ?? 0.55;

        // EFECTOS TEMPORALES

        this.effects = new Map();
        this.effectTime = 0;

        this.spinDirection = 1;

        // COMPATIBILIDAD CON RACESCENE

        this.currentFrame = 0;
        this.visualOffsetX = 0;
        this.visualOffsetY = 0;

        // ==========================================
        // VIBRACION DEL MOTOR
        // ==========================================

        this.engineVibration = options.engineVibration ?? true;

        this.vibrationIntensity = options.vibrationIntensity ?? 0.8;

        this.vibrationFrequency = options.vibrationFrequency ?? 18;

        this.vibrationPhase = Math.random() * Math.PI * 2;

        this.vibrationAmount = 0;

        // ORIENTACION INICIAL

        this.currentDirection = 'E';
        this.currentTexture = `${this.character}-E`;




        // SOMBRA DEL KART


        this.shadow = scene.add.ellipse(
            x,
            y + 3,
            this.size * 0.80,
            this.size * 0.25,
            0x000000,
            0.40
        )
            .setOrigin(0.5, 0.5)
            .setDepth(y - 0.1);
        // CREAR SPRITE

        this.sprite = scene.add.image(

            x,

            y,

            this.currentTexture
        )
            .setOrigin(0.5, 0.8)
            .setDisplaySize(this.size, this.size)
            .setDepth(y);

        // NOMBRE DEL CORREDOR

        this.racerName = options.name ?? (

            this.character.charAt(0).toUpperCase() +

            this.character.slice(1)
        );

        this.nameLabel = scene.add.text(

            x,

            y - this.size * 0.85,

            this.racerName,

            {
                fontFamily: 'Arial',
                fontSize: '10px',
                fontStyle: 'bold',
                color: '#ffffff',
                stroke: '#000000',
                strokeThickness: 3
            }
        )
            .setOrigin(0.5, 1)
            .setDepth(90000);
    }

    // ==========================================
    // CONDUCCION
    // ==========================================

    update(dt, input, canDrive) {

        this.updateEffects(dt);

        const maxSpeed = this.getMaxSpeed();
        const acceleration = this.getAcceleration();
        const grip = this.getGrip();

        const spinning = this.hasEffect('banana');

        // ACELERACION Y FRENADO

        if (input.up && !spinning) {

            this.speed += acceleration * dt;
        }

        if (input.down) {

            this.speed -= this.brake * dt;
        }

        if (!input.up && !input.down) {

            this.speed *= Math.exp(-2.5 * dt);
        }

        if (spinning) {

            this.speed *= Math.exp(-1.8 * dt);
        }

        this.speed = Phaser.Math.Clamp(

            this.speed,

            -60,

            maxSpeed
        );

        // DIRECCION PROGRESIVA

        let targetSteering =

            (input.right ? 1 : 0) -

            (input.left ? 1 : 0);

        if (spinning) {

            targetSteering *= 0.20;

        } else if (this.hasEffect('oil')) {

            targetSteering *= 0.35;

        } else if (this.hasEffect('water')) {

            targetSteering *= 0.75;
        }
        this.steering = Phaser.Math.Linear(

            this.steering,

            targetSteering,

            Math.min(1, dt * 12)
        );

        const turnFactor = Math.min(

            1,

            Math.abs(this.speed) / 25
        );

        // ACUMULAR GIRO

        this.steeringAngle +=

            this.steering *

            this.turnSpeed *

            dt *

            turnFactor *

            Math.sign(this.speed);

        // GIRO INVOLUNTARIO POR BANANA

        // GIROS INVOLUNTARIOS POR OBSTACULOS

        if (spinning) {

            this.steeringAngle +=
                this.spinDirection * 4.2 * dt;

        } else if (this.hasEffect('oil')) {

            this.steeringAngle +=
                this.spinDirection * 1.2 * dt;
        }

        // ==========================================
        // AJUSTAR A 32 DIRECCIONES FISICAS
        // ==========================================

        const movementStep =

            (Math.PI * 2) / this.movementDirections;

        this.angle =

            Math.round(

                this.steeringAngle / movementStep

            ) * movementStep;

        // REDUCCION DE VELOCIDAD EN CURVAS

        if (Math.abs(this.steering) > 0.3) {

            this.speed *= Math.exp(

                -Math.abs(this.steering) * 0.7 * dt
            );
        }

        // INERCIA Y ADHERENCIA

        if (this.bounceTime > 0) {

            this.bounceTime -= dt;

            this.vx *= Math.exp(-3 * dt);
            this.vy *= Math.exp(-3 * dt);

        } else {

            const targetVx =

                Math.cos(this.angle) * this.speed;

            const targetVy =

                Math.sin(this.angle) * this.speed;

            const gripFactor =

                1 - Math.exp(-grip * dt);

            this.vx = Phaser.Math.Linear(

                this.vx,

                targetVx,

                gripFactor
            );

            this.vy = Phaser.Math.Linear(

                this.vy,

                targetVy,

                gripFactor
            );
        }

        // MOVIMIENTO Y COLISIONES

        const nextX = this.x + this.vx * dt;
        const nextY = this.y + this.vy * dt;

        let collided = false;

        // COLISION HORIZONTAL

        if (canDrive(nextX, this.y)) {

            this.x = nextX;

        } else {

            this.vx *= -this.bounce;

            collided = true;
        }

        // COLISION VERTICAL

        if (canDrive(this.x, nextY)) {

            this.y = nextY;

        } else {

            this.vy *= -this.bounce;

            collided = true;
        }

        // REBOTE ORIGINAL

        if (collided) {

            this.speed *= 0.35;

            this.bounceTime = 0.18;
        }

        // ==========================================
        // ACTUALIZAR VIBRACION VISUAL
        // ==========================================

        this.updateEngineVibration(dt);

        this.updateSprite();


    }

    // ==========================================
    // VIBRACION DEL MOTOR
    // ==========================================

    updateEngineVibration(dt) {

        if (!this.engineVibration) {

            this.vibrationAmount = 0;

            this.visualOffsetX = 0;
            this.visualOffsetY = 0;

            return;
        }

        const realSpeed = this.getRealSpeed();

        // SIN VIBRACION CUANDO ESTA DETENIDO

        if (realSpeed < 3) {

            this.vibrationAmount = 0;

            this.visualOffsetX = 0;
            this.visualOffsetY = 0;

            return;
        }

        // INTENSIDAD SEGUN VELOCIDAD

        const speedRatio = Phaser.Math.Clamp(

            realSpeed / Math.max(1, this.maxSpeed),

            0,

            1
        );

        let intensity =

            this.vibrationIntensity *

            (0.25 + speedRatio * 0.75);

        let frequency =

            this.vibrationFrequency *

            (0.65 + speedRatio * 0.35);

        // VIBRACION ADICIONAL CON TURBO

        if (this.hasEffect('turbo')) {

            intensity *= 1.5;

            frequency *= 1.15;
        }

        // TRANSICION SUAVE

        this.vibrationAmount = Phaser.Math.Linear(

            this.vibrationAmount,

            intensity,

            1 - Math.exp(-12 * dt)
        );

        // AVANZAR FASE DE VIBRACION

        this.vibrationPhase +=

            dt *

            frequency *

            Math.PI *

            2;

        this.vibrationPhase %= Math.PI * 2;

        // DESPLAZAMIENTO HORIZONTAL MUY PEQUENO

        this.visualOffsetX =

            Math.cos(this.vibrationPhase) *

            this.vibrationAmount *

            0.25;

        // VIBRACION VERTICAL DEL MOTOR

        this.visualOffsetY =

            Math.sin(this.vibrationPhase) *

            this.vibrationAmount;
    }

    // ==========================================
    // 8 SPRITES SIN ROTACION
    // ==========================================

    updateSprite() {

        const totalDirections = this.directions.length;

        const angleStep = (Math.PI * 2) / totalDirections;

        const direction = (
            (
                Math.round(this.angle / angleStep)
                % totalDirections
            )
            + totalDirections
        ) % totalDirections;

        const nextDirection = this.directions[direction];

        const texture = `${this.character}-${nextDirection}`;

        if (texture !== this.currentTexture) {

            if (this.scene.textures.exists(texture)) {

                this.currentDirection = nextDirection;

                this.currentTexture = texture;

                this.sprite.setTexture(texture);
            }
        }

        // ACTUALIZAR SOMBRA DEL KART

        if (this.shadow) {

            this.shadow
                .setPosition(
                    this.x,
                    this.y + 3
                )
                .setDisplaySize(
                    this.size * 0.80,
                    this.size * 0.25
                )
                .setDepth(this.y - 0.1);
        }

        // MANTENER SPRITE SIN INCLINACION

        this.sprite
            .setDisplaySize(this.size, this.size)
            .setPosition(
                this.x + this.visualOffsetX,
                this.y + this.visualOffsetY
            )
            .setRotation(0)
            .setDepth(this.y);

        this.updateNameLabel();
    }

    // ==========================================
    // NOMBRE DEL CORREDOR
    // ==========================================

    updateNameLabel() {

        if (!this.nameLabel) {

            return;
        }

        if (this.nameLabel.text !== this.racerName) {

            this.nameLabel.setText(this.racerName);
        }

        this.nameLabel.setPosition(

            this.x,

            this.y - this.size * 0.85
        );
    }

    // ==========================================
    // VELOCIDAD REAL
    // ==========================================

    getRealSpeed() {

        return Math.hypot(

            this.vx,

            this.vy
        );
    }

    // ==========================================
    // MULTIPLICADOR DE EFECTOS
    // ==========================================

    getEffectMultiplier(type) {

        const effect = this.effects.get(type);

        return effect ? effect.multiplier : 1;
    }

    // ==========================================
    // VELOCIDAD MAXIMA EFECTIVA
    // ==========================================

    getMaxSpeed() {

        const boost = Math.max(

            this.getEffectMultiplier('fuel'),

            this.getEffectMultiplier('turbo')
        );

        const mud =

            this.getEffectMultiplier('mud');

        const rock =

            this.getEffectMultiplier('rock');

        return this.maxSpeed *

            boost *

            Math.min(mud, rock);
    }

    // ==========================================
    // ACELERACION EFECTIVA
    // ==========================================

    getAcceleration() {

        const tools =

            this.getEffectMultiplier('tools');

        const turbo =

            this.getEffectMultiplier('turbo');

        const mud =

            this.getEffectMultiplier('mud');

        const rock =

            this.getEffectMultiplier('rock');

        return this.acceleration *

            Math.max(tools, turbo) *

            Math.min(mud, rock);
    }

    // ==========================================
    // AGARRE EFECTIVO
    // ==========================================

    getGrip() {

        const tire =

            this.getEffectMultiplier('tire');

        const oil =

            this.getEffectMultiplier('oil');

        const water =

            this.getEffectMultiplier('water');

        const banana =

            this.getEffectMultiplier('banana');

        return this.grip *

            tire *

            Math.min(oil, water, banana);
    }

    // ==========================================
    // APLICAR EFECTO TEMPORAL
    // ==========================================

    applyEffect(type, duration, multiplier = 1) {

        if (

            !Number.isFinite(duration) ||

            duration <= 0 ||

            !Number.isFinite(multiplier) ||

            multiplier <= 0

        ) {

            return;
        }

        const alreadyActive = this.hasEffect(type);

        this.effects.set(type, {

            type,

            duration,

            multiplier,

            expiresAt: this.effectTime + duration
        });

        if (!alreadyActive) {

            switch (type) {

                case 'water':
                case 'oil': {

                    this.spinDirection =
                        Math.random() < 0.5 ? -1 : 1;

                    const force =
                        type === 'oil' ? 0.65 : 0.30;

                    const lateralSpeed =
                        this.getRealSpeed() * force;

                    this.vx +=
                        Math.cos(this.angle + Math.PI / 2) *
                        lateralSpeed *
                        this.spinDirection;

                    this.vy +=
                        Math.sin(this.angle + Math.PI / 2) *
                        lateralSpeed *
                        this.spinDirection;

                    break;
                }

                case 'mud':

                    this.speed *= multiplier;

                    this.vx *= multiplier;

                    this.vy *= multiplier;

                    break;

                case 'rock':

                    this.speed *= multiplier;

                    this.vx *= multiplier;

                    this.vy *= multiplier;

                    this.bounceTime = 0.18;

                    break;

                case 'banana':

                    this.spinDirection =
                        Math.random() < 0.5 ? -1 : 1;

                    break;
            }
        }
    }

    // ==========================================
    // COMPROBAR EFECTO ACTIVO
    // ==========================================

    hasEffect(type) {

        return this.effects.has(type);
    }

    // ==========================================
    // ACTUALIZAR DURACION DE EFECTOS
    // ==========================================

    updateEffects(dt) {

        this.effectTime += dt * 1000;

        for (const [type, effect] of this.effects) {

            if (this.effectTime >= effect.expiresAt) {

                this.effects.delete(type);
            }
        }
    }

    // ==========================================
    // OBTENER EFECTOS ACTIVOS
    // ==========================================

    getActiveEffects() {

        return Array.from(

            this.effects.values()

        ).map(effect => {

            const remaining = Math.max(

                0,

                effect.expiresAt - this.effectTime
            );

            return {

                type: effect.type,

                duration: effect.duration,

                remaining,

                seconds: remaining / 1000,

                progress: remaining / effect.duration
            };
        });
    }

    // ==========================================
    // LIMPIAR EFECTOS
    // ==========================================

    clearEffects() {

        this.effects.clear();

        this.vibrationAmount = 0;

        this.visualOffsetX = 0;
        this.visualOffsetY = 0;

        this.sprite.clearTint();
    }

    // ==========================================
    // ELIMINAR VEHICULO
    // ==========================================

    destroy() {

        this.effects.clear();

        if (this.nameLabel) {

            this.nameLabel.destroy();

            this.nameLabel = null;
        }

        if (this.shadow) {

            this.shadow.destroy();

            this.shadow = null;
        }

        this.sprite.destroy();
    }
}