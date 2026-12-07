export class OpponentAI {

    constructor(kart, track, options = {}) {

        this.kart = kart;
        this.track = track;

        this.name = options.name ?? 'Opponent';

        this.maxSpeed = options.maxSpeed ?? 155;

        this.laneOffset = options.laneOffset ?? 0;

        this.lookAhead = options.lookAhead ?? 65;

        this.steeringTolerance = 0.10;

        this.finished = false;

        this.currentIndex = 0;

        this.points = [];

        this.buildRoute();

        this.kart.maxSpeed = this.maxSpeed;
    }

    // ==========================================
    // CONSTRUIR RECORRIDO COMPLETO
    // ==========================================

    buildRoute() {

        this.points = [];

        for (const sector of this.track.sectors) {

            const samples = sector.generator.roadSamples;

            for (const point of samples) {

                this.points.push({

                    x: point.x + sector.offsetX,

                    y: point.y
                });
            }
        }

        this.currentIndex = this.findNearestPoint();
    }

    // ==========================================
    // BUSCAR PUNTO MAS CERCANO
    // ==========================================

    findNearestPoint() {

        let nearest = this.currentIndex;

        let minDistance = Infinity;

        const start = Math.max(
            0,
            this.currentIndex - 80
        );

        const end = Math.min(
            this.points.length - 1,
            this.currentIndex + 160
        );

        for (let i = start; i <= end; i++) {

            const point = this.points[i];

            const dx = point.x - this.kart.x;

            const dy = point.y - this.kart.y;

            const distance = dx * dx + dy * dy;

            if (distance < minDistance) {

                minDistance = distance;

                nearest = i;
            }
        }

        return nearest;
    }

    // ==========================================
    // BUSCAR PUNTO OBJETIVO
    // ==========================================

    getTargetIndex(distance) {

        let index = this.currentIndex;

        let accumulated = 0;

        while (index < this.points.length - 1) {

            const a = this.points[index];

            const b = this.points[index + 1];

            accumulated += Math.hypot(

                b.x - a.x,

                b.y - a.y
            );

            index++;

            if (accumulated >= distance) {
                break;
            }
        }

        return index;
    }

    // ==========================================
    // DIRECCION DEL RECORRIDO
    // ==========================================

    getRoadAngle(index) {

        const previous = this.points[
            Math.max(0, index - 5)
        ];

        const next = this.points[
            Math.min(this.points.length - 1, index + 5)
        ];

        return Math.atan2(

            next.y - previous.y,

            next.x - previous.x
        );
    }

    // ==========================================
    // OBJETIVO CON DESPLAZAMIENTO LATERAL
    // ==========================================

    getTarget() {

        const index = this.getTargetIndex(
            this.lookAhead
        );

        const point = this.points[index];

        const angle = this.getRoadAngle(index);

        const normal = angle + Math.PI / 2;

        return {

            x: point.x +
                Math.cos(normal) * this.laneOffset,

            y: point.y +
                Math.sin(normal) * this.laneOffset
        };
    }

    // ==========================================
    // NORMALIZAR ANGULO
    // ==========================================

    normalizeAngle(angle) {

        return Math.atan2(

            Math.sin(angle),

            Math.cos(angle)
        );
    }

    // ==========================================
    // CALCULAR VELOCIDAD SEGUN CURVAS
    // ==========================================

    getTargetSpeed() {

        const currentAngle = this.getRoadAngle(
            this.currentIndex
        );

        const futureIndex = this.getTargetIndex(110);

        const futureAngle = this.getRoadAngle(
            futureIndex
        );

        const difference = Math.abs(

            this.normalizeAngle(
                futureAngle - currentAngle
            )
        );

        const factor = Phaser.Math.Clamp(

            1 - difference * 0.45,

            0.50,

            1
        );

        return this.maxSpeed * factor;
    }

    // ==========================================
    // GENERAR CONTROLES
    // ==========================================

    getInput() {

        this.currentIndex = this.findNearestPoint();

        const target = this.getTarget();

        const targetAngle = Math.atan2(

            target.y - this.kart.y,

            target.x - this.kart.x
        );

        const difference = this.normalizeAngle(

            targetAngle - this.kart.angle
        );

        let targetSpeed = this.getTargetSpeed();

        if (Math.abs(difference) > 0.65) {

            targetSpeed *= 0.65;
        }

        const speed = this.kart.speed;

        return {

            up: speed < targetSpeed,

            down: speed > targetSpeed + 15,

            left: difference < -this.steeringTolerance,

            right: difference > this.steeringTolerance
        };
    }

    // ==========================================
    // ACTUALIZAR OPONENTE
    // ==========================================

    update(dt) {

        if (this.finished || this.points.length < 2) {

            return;
        }

        const finish = this.track.getFinish();

        if (this.kart.x >= finish.x) {

            this.finish();

            return;
        }

        const input = this.getInput();

        this.kart.update(

            dt,

            input,

            (x, y) => this.track.canDrive(x, y)
        );

        if (this.kart.x >= finish.x) {

            this.finish();
        }
    }

    // ==========================================
    // FINALIZAR CARRERA
    // ==========================================

    finish() {

        this.finished = true;

        this.kart.speed = 0;

        this.kart.vx = 0;

        this.kart.vy = 0;

        this.kart.clearEffects();

        this.kart.updateSprite();
    }

    // ==========================================
    // PROGRESO DEL OPONENTE
    // ==========================================

    getProgress() {

        return this.track.getProgress(
            this.kart.x
        );
    }
}