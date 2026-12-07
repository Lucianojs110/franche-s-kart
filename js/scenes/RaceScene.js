import { Kart } from '../entities/Kart.js';
import { VillageTrack } from '../systems/VillageTrack.js';
import { ItemManager } from '../systems/ItemManager.js';
import { EffectsManager } from '../systems/EffectsManager.js';
import { OpponentAI } from '../systems/OpponentAI.js';
import { KartCollisionManager } from '../systems/KartCollisionManager.js';
import { StartGrid } from '../systems/StartGrid.js';
import { TouchControls } from '../systems/TouchControls.js';

export class RaceScene extends Phaser.Scene {

    constructor() {

        super('race');
    }

    create() {

        this.finished = false;
        this.raceStarted = false;

        this.elapsedTime = 0;
        this.lastStatusUpdate = 0;

        this.countdown = 3;
        this.countdownTimer = null;
        this.countdownText = null;
        this.countdownShadow = null;

        this.karts = [];
        this.opponents = [];
        this.finishOrder = [];

        // ==========================================
        // GENERAR PISTA
        // ==========================================

        this.track = new VillageTrack(this, {

            sectorWidth: 4096,
            sectorCount: 4,
            height: 1536,
            roadWidth: 180,
            seed: 12345

        }).generate();

        // ==========================================
        // CREAR GRILLA DE LARGADA
        // ==========================================

        this.startGrid = new StartGrid(
            this,
            this.track,
            {
                startX: 220
            }
        ).create();

        // RECOMPENSAS Y OBSTACULOS

        this.itemManager = new ItemManager(
            this,
            this.track
        ).generate();

        // EFECTOS GRAFICOS

        this.effectsManager = new EffectsManager(this);

        const spawn = this.startGrid.getPosition(0);

        this.finish = this.track.getFinish();

        // ==========================================
        // CREAR JUGADOR
        // ==========================================

        this.kart = new Kart(

            this,

            spawn.x,
            spawn.y,

            {
                character: 'franche',
                size: 45,
                maxSpeed: 170,
                acceleration: 260,
                grip: 14
            }
        );

        this.kart.racerName = 'Franche';

        this.karts.push(this.kart);

        // CREAR OPONENTES

        this.createOpponents();

        // ==========================================
        // COLISIONES ENTRE VEHICULOS
        // ==========================================

        this.collisionManager = new KartCollisionManager(

            this.track,

            {
                radius: 18,
                restitution: 0.25,
                iterations: 2
            }
        );

        // ==========================================
        // OBJETIVO DE CAMARA
        // ==========================================

        this.cameraTarget = this.add.zone(

            spawn.x,
            spawn.y,
            1,
            1
        );

        // CONTROLES

        this.keys = this.input.keyboard.addKeys(
            'W,A,S,D'
        );

        this.arrows = this.input.keyboard
            .createCursorKeys();

        // CONTROLES TACTILES

        this.touchControls = new TouchControls(this, {

            forceVisible: false

        }).create();

        // CAMARA

        const camera = this.cameras.main;

        camera.setBounds(

            0,
            0,

            this.track.width,
            this.track.height
        );

        camera.setZoom(1.8);

        camera.centerOn(
            spawn.x,
            spawn.y
        );

        camera.startFollow(

            this.cameraTarget,

            true,

            0.08,

            0.08
        );

        // INDICADOR DE ESTADO

        this.status = document.getElementById(
            'status'
        );

        // NOMBRES DE EFECTOS

        this.effectLabels = {

            fuel: '⛽ Gasolina',
            turbo: '⚡ Turbo',
            tools: '🔧 Motor',
            tire: '🛞 Agarre',
            oil: '🛢️ Aceite',
            water: '💧 Agua',
            mud: '🟤 Barro',
            rock: '🪨 Impacto',
            banana: '🍌 Derrape'
        };

        // EFECTO AL RECOGER MONEDAS

        this.onItemCollected = (type) => {

            if (
                type === 'coin' &&
                this.effectsManager
            ) {

                this.effectsManager.emitReward(
                    this.kart
                );
            }
        };

        this.events.on(

            'item-collected',

            this.onItemCollected
        );

        // ==========================================
        // PREPARAR CUENTA REGRESIVA
        // ==========================================

        this.createCountdown();

        this.updateStatus();

        this.events.once(

            'shutdown',

            this.shutdownRace,

            this
        );

        // TRANSICION DE ENTRADA

        camera.fadeIn(450);

        // COMENZAR CUENTA REGRESIVA

        this.countdownTimer = this.time.delayedCall(

            800,

            () => {

                this.startCountdown();
            }
        );

        console.log('Carrera preparada', {

            karts: this.karts.length,

            opponents: this.opponents.length,

            sectors: this.track.sectorCount,

            effects: true,

            animations: true,

            collisions: true,

            countdown: true
        });
    }

    // ==========================================
    // CREAR OPONENTES
    // ==========================================

    createOpponents() {

        const configurations = [

            {
                name: 'Erika',
                character: 'erika',
                gridIndex: 1,
                laneOffset: -50,
                maxSpeed: 165,
                lookAhead: 65
            },

            {
                name: 'Emma',
                character: 'emma',
                gridIndex: 2,
                laneOffset: 50,
                maxSpeed: 158,
                lookAhead: 70
            },

            {
                name: 'Lara',
                character: 'lara',
                gridIndex: 3,
                laneOffset: -20,
                maxSpeed: 162,
                lookAhead: 60
            },

            {
                name: 'Ian',
                character: 'ian',
                gridIndex: 4,
                laneOffset: 20,
                maxSpeed: 168,
                lookAhead: 75
            }
        ];

        for (const config of configurations) {

            const position = this.startGrid.getPosition(
                config.gridIndex
            );

            const kart = new Kart(

                this,

                position.x,

                position.y,

                {
                    character: config.character,
                    size: 45,
                    maxSpeed: config.maxSpeed,
                    acceleration: 260,
                    grip: 14
                }
            );

            kart.racerName = config.name;

            const ai = new OpponentAI(

                kart,

                this.track,

                {
                    name: config.name,
                    maxSpeed: config.maxSpeed,
                    laneOffset: config.laneOffset,
                    lookAhead: config.lookAhead
                }
            );

            this.karts.push(kart);

            this.opponents.push({

                name: config.name,

                kart: kart,

                ai: ai
            });
        }

        console.log(

            'Oponentes creados:',

            this.opponents.map(
                opponent => opponent.name
            )
        );
    }

    // ==========================================
    // CREAR INTERFAZ DE CUENTA REGRESIVA
    // ==========================================

    createCountdown() {

        this.countdownShadow = this.add.text(

            0,

            0,

            '',

            {
                fontFamily: 'Arial Black, Arial',
                fontSize: '90px',
                fontStyle: 'bold',
                color: '#28133d',
                stroke: '#28133d',
                strokeThickness: 12
            }
        )
            .setOrigin(0.5)
            .setDepth(200000)
            .setVisible(false);

        this.countdownText = this.add.text(

            0,

            0,

            '',

            {
                fontFamily: 'Arial Black, Arial',
                fontSize: '90px',
                fontStyle: 'bold',
                color: '#ffdf44',
                stroke: '#ffffff',
                strokeThickness: 6
            }
        )
            .setOrigin(0.5)
            .setDepth(200001)
            .setVisible(false);

        this.positionCountdown();
    }

    // ==========================================
    // POSICIONAR CUENTA REGRESIVA
    // ==========================================

    positionCountdown() {

        if (!this.countdownText) {

            return;
        }

        const camera = this.cameras.main;

        const x = camera.midPoint.x;

        const y = camera.midPoint.y - 45;

        this.countdownText.setPosition(
            x,
            y
        );

        this.countdownShadow.setPosition(
            x + 2,
            y + 5
        );
    }

    // ==========================================
    // INICIAR CUENTA REGRESIVA
    // ==========================================

    startCountdown() {

        this.countdown = 3;

        this.raceStarted = false;

        this.showCountdownNumber(3);

        this.countdownTimer = this.time.addEvent({

            delay: 1000,

            repeat: 2,

            callback: () => {

                this.countdown--;

                if (this.countdown > 0) {

                    this.showCountdownNumber(
                        this.countdown
                    );

                } else {

                    this.startRace();
                }
            }
        });
    }

    // ==========================================
    // MOSTRAR NUMERO
    // ==========================================

    showCountdownNumber(number) {

        this.startGrid.setLights(
            4 - number
        );

        this.showCountdownText(

            String(number),

            '#ffdf44'
        );

        if (this.status) {

            this.status.textContent =
                `🏁 Preparados... ${number}`;
        }
    }

    // ==========================================
    // ANIMACION DEL TEXTO
    // ==========================================

    showCountdownText(message, color) {

        this.positionCountdown();

        const targets = [

            this.countdownText,

            this.countdownShadow
        ];

        this.tweens.killTweensOf(targets);

        this.countdownText
            .setText(message)
            .setColor(color)
            .setVisible(true)
            .setAlpha(1)
            .setScale(1.45);

        this.countdownShadow
            .setText(message)
            .setVisible(true)
            .setAlpha(1)
            .setScale(1.45);

        this.tweens.add({

            targets: targets,

            scaleX: 1,

            scaleY: 1,

            duration: 350,

            ease: 'Back.easeOut'
        });
    }

    // ==========================================
    // LARGAR CARRERA
    // ==========================================

    startRace() {

        if (this.raceStarted) {

            return;
        }

        // SEMAFORO VERDE

        this.startGrid.setLights('go');

        // MOSTRAR MENSAJE DE LARGADA

        this.showCountdownText(

            '¡YA!',

            '#45ff76'
        );

        // HABILITAR TODOS LOS VEHICULOS

        this.elapsedTime = 0;

        this.lastStatusUpdate = 0;

        this.raceStarted = true;

        this.updateStatus();

        // DESAPARECER TEXTO DE LARGADA

        this.tweens.add({

            targets: [

                this.countdownText,

                this.countdownShadow
            ],

            alpha: 0,

            delay: 450,

            duration: 450,

            onComplete: () => {

                this.countdownText.setVisible(false);

                this.countdownShadow.setVisible(false);
            }
        });

        console.log('¡Largaron!');
    }

    // ==========================================
    // BUCLE PRINCIPAL
    // ==========================================

    update(time, delta) {

        if (!this.kart || !this.track) {

            return;
        }

        const dt = Math.min(

            delta / 1000,

            0.05
        );

        // ==========================================
        // ESPERAR LUZ VERDE
        // ==========================================

        if (!this.raceStarted) {

            this.positionCountdown();

            return;
        }

        // PERMITIR FINALIZAR PARTICULAS

        if (this.finished) {

            if (this.effectsManager) {

                this.effectsManager.update(dt);
            }

            return;
        }

        this.elapsedTime += dt;

        // ==========================================
        // ACTUALIZAR JUGADOR
        // ==========================================

        const input = this.getPlayerInput();

        this.kart.update(

            dt,

            input,

            (x, y) => this.track.canDrive(x, y)
        );

        // ACTUALIZAR OPONENTES

        this.updateOpponents(dt);

        // COLISIONES ENTRE VEHICULOS

        this.updateKartCollisions();

        // RECOMPENSAS Y OBSTACULOS

        if (this.itemManager) {

            this.itemManager.update(

                this.kart,

                time
            );
        }

        // EFECTOS GRAFICOS

        if (this.effectsManager) {

            for (const kart of this.karts) {

                this.effectsManager.updateKart(

                    kart,

                    time
                );
            }

            this.effectsManager.update(dt);
        }

        // ACTUALIZAR CAMARA

        this.cameraTarget.setPosition(

            this.kart.x,

            this.kart.y
        );

        // MANTENER TEXTO DE LARGADA CENTRADO

        if (
            this.countdownText &&
            this.countdownText.visible
        ) {

            this.positionCountdown();
        }

        // ACTUALIZAR INDICADORES

        if (time - this.lastStatusUpdate >= 100) {

            this.updateStatus();

            this.lastStatusUpdate = time;
        }

        // COMPROBAR META

        this.checkFinish();
    }

    // ==========================================
    // COLISIONES ENTRE KARTS
    // ==========================================

    updateKartCollisions() {

        if (!this.collisionManager) {

            return;
        }

        const activeKarts = this.karts.filter(kart => {

            return !this.finishOrder.some(

                result => result.kart === kart
            );
        });

        if (activeKarts.length < 2) {

            return;
        }

        this.collisionManager.update(
            activeKarts
        );
    }

    // ==========================================
    // ACTUALIZAR OPONENTES
    // ==========================================

    updateOpponents(dt) {

        for (const opponent of this.opponents) {

            if (opponent.ai.finished) {

                continue;
            }

            opponent.ai.update(dt);

            if (opponent.ai.finished) {

                this.registerFinish(
                    opponent.kart
                );
            }
        }
    }

    // ==========================================
    // REGISTRAR LLEGADA A META
    // ==========================================

    registerFinish(kart) {

        const alreadyFinished = this.finishOrder.some(

            result => result.kart === kart
        );

        if (alreadyFinished) {

            return;
        }

        this.finishOrder.push({

            kart: kart,

            name: kart.racerName,

            position: this.finishOrder.length + 1,

            time: this.elapsedTime
        });

        console.log(

            `${kart.racerName} terminó en posición ${this.finishOrder.length}`
        );
    }

    // ==========================================
    // CLASIFICACION
    // ==========================================

    getStandings() {

        const finished = this.finishOrder.map(

            result => result.kart
        );

        const running = this.karts.filter(

            kart => !finished.includes(kart)
        );

        running.sort(

            (a, b) => b.x - a.x
        );

        return [

            ...finished,

            ...running
        ];
    }

    getPlayerPosition() {

        return this.getStandings()

            .indexOf(this.kart) + 1;
    }

    // ==========================================
    // CONTROLES
    // ==========================================

    getPlayerInput() {

        const a = this.arrows;

        const k = this.keys;

        const touch = this.touchControls?.getInput() ?? {

            up: false,
            down: false,
            left: false,
            right: false
        };

        return {

            up:
                a.up.isDown ||
                k.W.isDown ||
                touch.up,

            down:
                a.down.isDown ||
                k.S.isDown ||
                touch.down,

            left:
                a.left.isDown ||
                k.A.isDown ||
                touch.left,

            right:
                a.right.isDown ||
                k.D.isDown ||
                touch.right
        };
    }

    // ==========================================
    // TIEMPO DE CARRERA
    // ==========================================

    getFormattedTime() {

        const totalSeconds = Math.floor(
            this.elapsedTime
        );

        const minutes = Math.floor(
            totalSeconds / 60
        );

        const seconds = totalSeconds % 60;

        return (

            String(minutes).padStart(2, '0') +

            ':' +

            String(seconds).padStart(2, '0')
        );
    }

    // ==========================================
    // EFECTOS ACTIVOS
    // ==========================================

    getEffectsText() {

        const effects = this.kart.getActiveEffects();

        if (effects.length === 0) {

            return '';
        }

        return effects.map(effect => {

            const label =

                this.effectLabels[effect.type] ??

                effect.type;

            return (

                label +

                ' ' +

                effect.seconds.toFixed(1) +

                's'
            );

        }).join(' | ');
    }

    // ==========================================
    // INDICADORES
    // ==========================================

    updateStatus() {

        if (!this.status || !this.kart) {

            return;
        }

        if (!this.raceStarted) {

            this.status.textContent =
                '🏁 Village | Preparados para largar';

            return;
        }

        const x = this.kart.x;

        const sector = this.track.getSectorNumber(x);

        const progress = Math.floor(

            this.track.getProgress(x) * 100
        );

        const coins = this.itemManager

            ? this.itemManager.getCoins()

            : 0;

        const speed = Math.round(

            this.kart.getRealSpeed()
        );

        const position = this.getPlayerPosition();

        const effects = this.getEffectsText();

        const parts = [

            `🏆 ${position}°/${this.karts.length}`,

            'Village',

            `Sector ${sector}/${this.track.sectorCount}`,

            `${progress}%`,

            `🏁 ${this.getFormattedTime()}`,

            `🪙 ${coins}`,

            `🏎️ ${speed} px/s`
        ];

        if (effects) {

            parts.push(effects);
        }

        this.status.textContent = parts.join(' | ');
    }

    // ==========================================
    // COMPROBAR META
    // ==========================================

    checkFinish() {

        if (

            this.finish &&

            this.kart.x >= this.finish.x

        ) {

            this.registerFinish(this.kart);

            this.finishRace();
        }
    }

    // ==========================================
    // FINALIZAR CARRERA
    // ==========================================

    finishRace() {

        if (this.finished) {

            return;
        }

        this.finished = true;

        // OCULTAR CONTROLES TACTILES

        if (this.touchControls) {

            this.touchControls.disable();
        }

        const coins = this.itemManager

            ? this.itemManager.getCoins()

            : 0;

        const raceTime = this.getFormattedTime();

        const position = this.getPlayerPosition();

        // DETENER VEHICULOS

        for (const kart of this.karts) {

            kart.speed = 0;

            kart.vx = 0;

            kart.vy = 0;

            kart.clearEffects();

            kart.currentFrame = 0;

            kart.visualOffsetX = 0;

            kart.visualOffsetY = 0;

            kart.updateSprite();
        }

        // EFECTO DE CELEBRACION

        if (this.effectsManager) {

            this.effectsManager.emitReward(
                this.kart
            );
        }

        // MOSTRAR RESULTADO

        if (this.status) {

            this.status.textContent =

                `¡Carrera completada! | ` +

                `Posición: ${position}°/${this.karts.length} | ` +

                `Tiempo: ${raceTime} | ` +

                `Monedas: ${coins}`;
        }

        // DETENER CAMARA

        const camera = this.cameras.main;

        camera.stopFollow();

        const centerX = camera.midPoint.x;

        const centerY = camera.midPoint.y;

        // FONDO DEL RESULTADO

        this.add.rectangle(

            centerX,

            centerY,

            300,

            240,

            0x111827,

            0.94

        )
            .setStrokeStyle(3, 0xffffff)
            .setDepth(100000);

        // TITULO

        this.add.text(

            centerX,

            centerY - 85,

            position === 1

                ? '¡GANASTE!'

                : '¡META!',

            {
                fontFamily: 'Arial',
                fontSize: '32px',
                fontStyle: 'bold',
                color: '#ffffff',
                stroke: '#000000',
                strokeThickness: 5
            }

        )
            .setOrigin(0.5)
            .setDepth(100001);

        // POSICION FINAL

        this.add.text(

            centerX,

            centerY - 35,

            `${position}° PUESTO`,

            {
                fontFamily: 'Arial',
                fontSize: '30px',
                fontStyle: 'bold',
                color: '#ffda44'
            }

        )
            .setOrigin(0.5)
            .setDepth(100001);

        // TIEMPO FINAL

        this.add.text(

            centerX,

            centerY + 10,

            `Tiempo: ${raceTime}`,

            {
                fontFamily: 'Arial',
                fontSize: '18px',
                color: '#ffffff'
            }

        )
            .setOrigin(0.5)
            .setDepth(100001);

        // MONEDAS

        this.add.text(

            centerX,

            centerY + 40,

            `Monedas: ${coins}`,

            {
                fontFamily: 'Arial',
                fontSize: '20px',
                fontStyle: 'bold',
                color: '#ffda44'
            }

        )
            .setOrigin(0.5)
            .setDepth(100001);

        // REINICIAR CARRERA

        this.add.text(

            centerX,

            centerY + 80,

            'R - Volver a jugar',

            {
                fontFamily: 'Arial',
                fontSize: '13px',
                color: '#ffffff'
            }

        )
            .setOrigin(0.5)
            .setDepth(100001);

        // VOLVER AL MENU

        this.add.text(

            centerX,

            centerY + 100,

            'ESC - Menú principal',

            {
                fontFamily: 'Arial',
                fontSize: '12px',
                color: '#cccccc'
            }

        )
            .setOrigin(0.5)
            .setDepth(100001);

        this.input.keyboard.once(

            'keydown-R',

            this.restartRace,

            this
        );

        this.input.keyboard.once(

            'keydown-ESC',

            this.returnToMenu,

            this
        );
    }

    // ==========================================
    // REINICIAR
    // ==========================================

    restartRace() {

        this.scene.restart();
    }

    // ==========================================
    // VOLVER AL MENU
    // ==========================================

    returnToMenu() {

        this.scene.start('menu');
    }

    // ==========================================
    // LIMPIEZA DE RECURSOS
    // ==========================================

    shutdownRace() {

        // ELIMINAR CONTROLES TACTILES

        if (this.touchControls) {

            this.touchControls.destroy();

            this.touchControls = null;
        }

        this.events.off(

            'item-collected',

            this.onItemCollected
        );

        this.input.keyboard.off(

            'keydown-R',

            this.restartRace,

            this
        );

        this.input.keyboard.off(

            'keydown-ESC',

            this.returnToMenu,

            this
        );

        // LIMPIAR CUENTA REGRESIVA

        if (this.countdownTimer) {

            this.countdownTimer.remove(false);

            this.countdownTimer = null;
        }

        if (this.countdownText) {

            this.tweens.killTweensOf(
                this.countdownText
            );

            this.countdownText.destroy();

            this.countdownText = null;
        }

        if (this.countdownShadow) {

            this.tweens.killTweensOf(
                this.countdownShadow
            );

            this.countdownShadow.destroy();

            this.countdownShadow = null;
        }

        // LIMPIAR GRILLA DE LARGADA

        if (this.startGrid) {

            this.startGrid.destroy();

            this.startGrid = null;
        }

        // LIMPIAR EFECTOS

        if (this.effectsManager) {

            this.effectsManager.destroy();

            this.effectsManager = null;
        }

        // LIMPIAR ELEMENTOS

        if (this.itemManager) {

            this.itemManager.destroy();

            this.itemManager = null;
        }

        this.collisionManager = null;

        this.opponents = [];

        this.finishOrder = [];

        this.karts = [];

        this.kart = null;

        this.track = null;

        this.cameraTarget = null;

        this.raceStarted = false;
    }
}