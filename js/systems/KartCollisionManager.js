export class KartCollisionManager {

    constructor(track, options = {}) {

        this.track = track;

        this.radius = options.radius ?? 18;

        this.restitution = options.restitution ?? 0.25;

        this.iterations = options.iterations ?? 2;
    }

    update(karts) {

        if (!karts || karts.length < 2) {
            return;
        }

        for (let iteration = 0; iteration < this.iterations; iteration++) {

            for (let i = 0; i < karts.length; i++) {

                for (let j = i + 1; j < karts.length; j++) {

                    this.resolveCollision(
                        karts[i],
                        karts[j]
                    );
                }
            }
        }
    }

    resolveCollision(a, b) {

        if (!a || !b) {
            return;
        }

        const dx = b.x - a.x;
        const dy = b.y - a.y;

        const minDistance = this.radius * 2;

        const distanceSquared = dx * dx + dy * dy;

        if (distanceSquared >= minDistance * minDistance) {
            return;
        }

        const distance = Math.sqrt(distanceSquared);

        const nx = distance > 0.001
            ? dx / distance
            : 1;

        const ny = distance > 0.001
            ? dy / distance
            : 0;

        const overlap = minDistance - distance;

        // SEPARAR VEHICULOS

        this.separate(
            a,
            b,
            nx,
            ny,
            overlap
        );

        // VELOCIDAD RELATIVA

        const relativeVx = b.vx - a.vx;
        const relativeVy = b.vy - a.vy;

        const normalVelocity =
            relativeVx * nx +
            relativeVy * ny;

        // NO APLICAR IMPACTO SI YA SE SEPARAN

        if (normalVelocity >= 0) {

            a.updateSprite();
            b.updateSprite();

            return;
        }

        // IMPULSO DEL IMPACTO

        const impulse =
            -(1 + this.restitution) *
            normalVelocity / 2;

        const impulseX = impulse * nx;
        const impulseY = impulse * ny;

        a.vx -= impulseX;
        a.vy -= impulseY;

        b.vx += impulseX;
        b.vy += impulseY;

        // REDUCIR VELOCIDAD SEGUN INTENSIDAD

        const intensity = Phaser.Math.Clamp(
            Math.abs(normalVelocity) / 200,
            0,
            1
        );

        const speedFactor = 1 - intensity * 0.18;

        a.speed *= speedFactor;
        b.speed *= speedFactor;

        a.updateSprite();
        b.updateSprite();
    }

    separate(a, b, nx, ny, overlap) {

        const correction = overlap / 2 + 0.1;

        const ax = a.x - nx * correction;
        const ay = a.y - ny * correction;

        const bx = b.x + nx * correction;
        const by = b.y + ny * correction;

        const canMoveA = this.track.canDrive(ax, ay);

        const canMoveB = this.track.canDrive(bx, by);

        if (canMoveA && canMoveB) {

            a.x = ax;
            a.y = ay;

            b.x = bx;
            b.y = by;

            return;
        }

        // SI UN KART ESTA CONTRA EL BORDE,
        // DESPLAZAR SOLAMENTE EL OTRO.

        if (canMoveA) {

            const x = a.x - nx * overlap;
            const y = a.y - ny * overlap;

            if (this.track.canDrive(x, y)) {

                a.x = x;
                a.y = y;

            } else {

                a.x = ax;
                a.y = ay;
            }

            return;
        }

        if (canMoveB) {

            const x = b.x + nx * overlap;
            const y = b.y + ny * overlap;

            if (this.track.canDrive(x, y)) {

                b.x = x;
                b.y = y;

            } else {

                b.x = bx;
                b.y = by;
            }
        }
    }
}