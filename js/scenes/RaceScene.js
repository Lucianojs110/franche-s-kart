import { Kart } from '../entities/Kart.js';
import { VillageTrack } from '../systems/VillageTrack.js';
import { BeachTrack } from '../systems/BeachTrack.js';
import { ItemManager } from '../systems/ItemManager.js';
import { EffectsManager } from '../systems/EffectsManager.js';
import { OpponentAI } from '../systems/OpponentAI.js';
import { KartCollisionManager } from '../systems/KartCollisionManager.js';
import { StartGrid } from '../systems/StartGrid.js';
import { FinishLine } from '../systems/FinishLine.js';
import { TouchControls } from '../systems/TouchControls.js';
import { AudioManager } from '../systems/AudioManager.js';

export class RaceScene extends Phaser.Scene {

    constructor() {

        super('race');

        this.selectedTrack = 'village';
    }

    // ==========================================
    // RECIBIR CONFIGURACION DE CARRERA
    // ==========================================

    init(data = {}) {

        this.selectedTrack =
            data.track === 'beach'
                ? 'beach'
                : 'village';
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
        // SISTEMA DE AUDIO
        // ==========================================

        this.audioManager = AudioManager.getInstance();

        this.lastImpactSound = -1000;
        this.lastDriftSound = -1000;

        this.lastEngineUpdate = -1000;

        this.audioManager.stopEngine();

        this.createAudioButton();

        this.isPaused = false;

        this.createPauseButton();

        this.createRestartButton();
        // ==========================================
        // GENERAR PISTA SELECCIONADA
        // ==========================================

        const TrackClass =
            this.selectedTrack === 'beach'
                ? BeachTrack
                : VillageTrack;

        this.track = new TrackClass(this, {

            sectorWidth: 4096,

            sectorCount: 4,

            height: 1536,

            roadWidth: 180,

            seed: 12345

        }).generate();

        console.log('Circuito seleccionado:', this.selectedTrack);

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

        // ==========================================
        // CREAR META
        // ==========================================

        this.finish = this.track.getFinish();

        this.finishLine = new FinishLine(
            this,
            this.track
        ).create();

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

        // INDICADOR DE ESTADO

        this.status = document.getElementById(
            'status'
        );

        if (this.status) {
            this.status.style.display = 'none';
        }

        this.createPositionHUD();

        // NOMBRES DE EFECTOS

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

        // ==========================================
        // RECOMPENSAS Y SONIDOS
        // ==========================================

        this.onItemCollected = (type) => {

            // SONIDO DEL ELEMENTO

            this.audioManager.playItem(type);

            // EFECTO VISUAL DE MONEDA

            if (

                type === 'coin' &&
                this.effectsManager

            ) {

                this.effectsManager.emitReward(
                    this.kart
                );
            }

            // EVITAR DUPLICAR SONIDOS

            if (type === 'rock') {

                this.lastImpactSound = this.time.now;
            }

            if (type === 'oil' || type === 'banana') {

                this.lastDriftSound = this.time.now;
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

            countdown: true,

            audio: true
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

        // ENCENDER MOTOR

        this.audioManager.startEngine();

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

        // PITIDO DE SEMAFORO

        this.audioManager.playCountdown();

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

        // SONIDO DE LARGADA

        this.audioManager.playGo();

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

            // PERMITIR REVOLUCIONAR MOTOR
            // SIN MOVER EL VEHICULO

            if (this.countdownText?.visible) {

                this.updateEngineAudio(

                    time,

                    this.getPlayerInput()
                );
            }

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

        // ESTADO ANTERIOR PARA DETECTAR CHOQUES

        const previousBounceTime = this.kart.bounceTime;

        const previousSpeed = this.kart.getRealSpeed();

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

        // ==========================================
        // ACTUALIZAR AUDIO
        // ==========================================

        this.updateEngineAudio(time, input);

        this.updateDrivingAudio(

            time,

            input,

            previousBounceTime,

            previousSpeed
        );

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
    // ACTUALIZAR SONIDO DEL MOTOR
    // ==========================================

    updateEngineAudio(time, input) {

        if (

            !this.audioManager ||
            !this.audioManager.enabled ||
            !this.kart

        ) {

            return;
        }

        // ACTUALIZAR AUDIO CADA 40 MILISEGUNDOS
        // PARA REDUCIR OPERACIONES INNECESARIAS

        if (time - this.lastEngineUpdate < 40) {

            return;
        }

        this.lastEngineUpdate = time;

        this.audioManager.updateEngine(

            this.kart,

            input
        );
    }

    // ==========================================
    // SONIDOS DE CONDUCCION
    // ==========================================

    updateDrivingAudio(

        time,

        input,

        previousBounceTime,

        previousSpeed

    ) {

        if (!this.audioManager || !this.kart) {

            return;
        }

        const currentSpeed = this.kart.getRealSpeed();

        // ==========================================
        // DETECTAR IMPACTO CONTRA BORDE
        // ==========================================

        const bounced =

            this.kart.bounceTime > 0 &&

            this.kart.bounceTime > previousBounceTime;

        if (

            bounced &&

            previousSpeed > 25 &&

            time - this.lastImpactSound > 450

        ) {

            this.audioManager.playImpact();

            this.lastImpactSound = time;
        }

        // ==========================================
        // DETECTAR DERRAPES
        // ==========================================

        const slippery =

            this.kart.hasEffect('oil') ||

            this.kart.hasEffect('water') ||

            this.kart.hasEffect('banana');

        const turning = input.left || input.right;

        const drifting =

            currentSpeed > 65 &&

            (

                slippery ||

                (

                    turning &&

                    Math.abs(this.kart.steering) > 0.8 &&

                    currentSpeed > this.kart.maxSpeed * 0.75
                )
            );

        if (

            drifting &&

            time - this.lastDriftSound > 650

        ) {

            this.audioManager.playDrift();

            this.lastDriftSound = time;
        }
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

        // GUARDAR VELOCIDAD ANTES DE LA COLISION

        const previousVx = this.kart.vx;

        const previousVy = this.kart.vy;

        this.collisionManager.update(

            activeKarts
        );

        // DETECTAR IMPULSO RECIBIDO POR EL JUGADOR

        const impact = Math.hypot(

            this.kart.vx - previousVx,

            this.kart.vy - previousVy
        );

        const now = this.time.now;

        if (

            impact > 18 &&

            now - this.lastImpactSound > 450

        ) {

            this.audioManager.playImpact();

            this.lastImpactSound = now;
        }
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

    createPositionHUD() {

        this.positionHUD = document.createElement('div');

        Object.assign(this.positionHUD.style, {

            position: 'fixed',
            top: '15px',
            left: '18px',
            zIndex: '10001',
            pointerEvents: 'none',
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontWeight: '900',
            fontStyle: 'italic',
            lineHeight: '1',
            whiteSpace: 'nowrap',
            textShadow: '3px 4px 0 #21132f'

        });

        document.body.appendChild(this.positionHUD);

        this.updateStatus();
    }

    updateStatus() {

        if (!this.positionHUD || !this.kart) {
            return;
        }

        const position = this.getPlayerPosition();

        this.positionHUD.innerHTML = `

        <span style="
            font-size: clamp(42px, 7vw, 64px);
            color: #ffdf44;
            -webkit-text-stroke: 1.5px #21132f;
        ">
            ${position}°
        </span>

        <span style="
            font-size: 24px;
            color: white;
        ">
            / ${this.karts.length}
        </span>

    `;
    }

    destroyPositionHUD() {

        this.positionHUD?.remove();

        this.positionHUD = null;
    }
    // ==========================================
    // COMPROBAR META
    // ==========================================

    checkFinish() {

        if (
            this.finished ||
            !this.finish ||
            !this.kart
        ) {

            return;
        }

        if (this.kart.x >= this.finish.x) {

            // REGISTRAR POSICION FINAL

            this.registerFinish(this.kart);

            // ACTUALIZAR INDICADOR DE POSICION

            this.updateStatus();

            // CELEBRACION DE LA BANDERILLERA

            this.finishLine?.celebrate();

            // FINALIZAR CARRERA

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

        this.destroyPauseButton();

        // APAGAR MOTOR

        this.audioManager.stopEngine();

        // OCULTAR CONTROLES TACTILES

        if (this.touchControls) {

            this.touchControls.disable();
        }

        const coins = this.itemManager

            ? this.itemManager.getCoins()

            : 0;

        const raceTime = this.getFormattedTime();

        const position = this.getPlayerPosition();

        // ==========================================
        // SONIDO DE FINALIZACION
        // ==========================================

        if (position === 1) {

            this.audioManager.playVictory();

        } else {

            this.audioManager.playFinish();
        }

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

            `${position}° DE ${this.karts.length}`,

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

        // ==========================================
        // BOTON VOLVER A JUGAR
        // ==========================================

        const restartButton = this.add.rectangle(

            centerX,

            centerY + 77,

            170,

            25,

            0xe83291

        )
            .setStrokeStyle(1, 0xffa4db)
            .setDepth(100001)
            .setInteractive({

                useHandCursor: true
            });

        this.add.text(

            centerX,

            centerY + 77,

            'VOLVER A JUGAR',

            {
                fontFamily: 'Arial',
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#ffffff'
            }

        )
            .setOrigin(0.5)
            .setDepth(100002);

        restartButton.on('pointerdown', () => {

            this.restartRace();
        });

        // ==========================================
        // BOTON MENU PRINCIPAL
        // ==========================================

        const menuButton = this.add.rectangle(

            centerX,

            centerY + 105,

            170,

            23,

            0x374151

        )
            .setStrokeStyle(1, 0x9ca3af)
            .setDepth(100001)
            .setInteractive({

                useHandCursor: true
            });

        this.add.text(

            centerX,

            centerY + 105,

            'MENÚ PRINCIPAL',

            {
                fontFamily: 'Arial',
                fontSize: '11px',
                fontStyle: 'bold',
                color: '#ffffff'
            }

        )
            .setOrigin(0.5)
            .setDepth(100002);

        menuButton.on('pointerdown', () => {

            this.returnToMenu();
        });

        // MANTENER CONTROLES DE TECLADO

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

    confirmRestartRace() {

        const wasPaused = this.isPaused;

        if (!wasPaused && !this.finished) {

            this.pauseRace();
        }

        const confirmed = window.confirm(
            '¿Querés reiniciar la carrera?'
        );

        if (!confirmed) {

            if (!wasPaused && this.isPaused) {

                this.resumeRace();
            }

            return;
        }

        this.restartRace();
    }

    // ==========================================
    // VOLVER AL MENU
    // ==========================================

    returnToMenu() {

        this.audioManager.playClick();

        this.scene.start('menu');
    }

    createPauseButton() {

        this.pauseButton = document.createElement('button');

        this.pauseButton.type = 'button';

        this.pauseButton.textContent = '⏸';

        this.pauseButton.setAttribute('aria-label', 'Pausar carrera');

        Object.assign(this.pauseButton.style, {

            position: 'fixed',
            top: '55px',
            right: '72px',
            width: '46px',
            height: '46px',
            borderRadius: '50%',
            border: '2px solid #a57cc5',
            background: 'rgba(33, 19, 47, 0.85)',
            color: '#ffffff',
            fontSize: '23px',
            cursor: 'pointer',
            zIndex: '10000',
            touchAction: 'manipulation',
            userSelect: 'none'

        });

        this.pauseButton.addEventListener('click', (event) => {

            event.preventDefault();

            event.stopPropagation();

            this.togglePause();
        });

        document.body.appendChild(this.pauseButton);
    }

    togglePause() {

        if (this.finished) {

            return;
        }

        if (this.isPaused) {

            this.resumeRace();

        } else {

            this.pauseRace();
        }
    }

    pauseRace() {

        if (this.isPaused || this.finished) {

            return;
        }

        this.isPaused = true;

        this.audioManager.stopEngine();

        this.touchControls?.disable();

        this.pauseButton.textContent = '▶';

        this.pauseButton.setAttribute(
            'aria-label',
            'Continuar carrera'
        );

        // CREAR PANTALLA DE PAUSA

        this.pauseOverlay = document.createElement('div');

        Object.assign(this.pauseOverlay.style, {

            position: 'fixed',
            inset: '0',
            background: 'rgba(0, 0, 0, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: '9999'

        });

        this.pauseOverlay.innerHTML = `

        <div style="
            background: #21132f;
            border: 3px solid #a57cc5;
            border-radius: 18px;
            padding: 30px;
            width: 250px;
            text-align: center;
            color: white;
            font-family: Arial, sans-serif;
        ">

            <h1 style="margin: 0 0 25px;">
                ⏸ PAUSA
            </h1>

            <button type="button" data-resume style="
                width: 100%;
                padding: 15px;
                background: #e83291;
                color: white;
                border: 0;
                border-radius: 8px;
                font-size: 16px;
                font-weight: bold;
                cursor: pointer;
            ">
                CONTINUAR
            </button>

        </div>
    `;

        this.pauseOverlay
            .querySelector('[data-resume]')
            .addEventListener('click', () => {

                this.resumeRace();
            });

        document.body.appendChild(this.pauseOverlay);

        // PAUSAR ESCENA COMPLETA

        this.scene.pause();
    }

    resumeRace() {

        if (!this.isPaused) {

            return;
        }

        this.isPaused = false;

        this.pauseOverlay?.remove();

        this.pauseOverlay = null;

        this.pauseButton.textContent = '⏸';

        this.pauseButton.setAttribute(
            'aria-label',
            'Pausar carrera'
        );

        this.input.keyboard.resetKeys();

        this.touchControls?.enable();

        this.scene.resume();

        if (this.audioManager.enabled && !this.finished) {

            this.audioManager.startEngine();
        }
    }

    destroyPauseButton() {

        this.pauseButton?.remove();

        this.pauseOverlay?.remove();

        this.pauseButton = null;

        this.pauseOverlay = null;

        this.isPaused = false;
    }

    // ==========================================
    // LIMPIEZA DE RECURSOS
    // ==========================================

    shutdownRace() {

        this.destroyPositionHUD();

        this.destroyRestartButton();

        this.destroyPauseButton();

        this.destroyAudioButton();

        // ELIMINAR META

        if (this.finishLine) {

            this.finishLine.destroy();

            this.finishLine = null;
        }

        // DETENER AUDIO DEL MOTOR

        if (this.audioManager) {

            this.audioManager.stopEngine();
        }

        // ELIMINAR CONTROLES TACTILES

        if (this.touchControls) {

            this.touchControls.destroy();

            this.touchControls = null;
        }

        // LIMPIAR EVENTOS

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

        this.finish = null;

        this.cameraTarget = null;

        this.raceStarted = false;

    }
    // ==========================================
    // CREAR BOTON DE AUDIO
    // ==========================================

    createAudioButton() {

        this.audioButton = document.createElement('button');

        this.audioButton.type = 'button';

        Object.assign(this.audioButton.style, {

            position: 'fixed',
            top: '55px',
            right: '15px',
            width: '46px',
            height: '46px',
            borderRadius: '50%',
            border: '2px solid #a57cc5',
            background: 'rgba(33, 19, 47, 0.85)',
            color: '#ffffff',
            fontSize: '23px',
            cursor: 'pointer',
            zIndex: '10000',
            touchAction: 'manipulation',
            userSelect: 'none'
        });

        this.updateAudioButton();

        this.audioButton.addEventListener('click', (event) => {

            event.preventDefault();

            event.stopPropagation();

            this.toggleRaceAudio();
        });

        document.body.appendChild(this.audioButton);
    }

    // ==========================================
    // ACTUALIZAR BOTON DE AUDIO
    // ==========================================

    updateAudioButton() {

        if (!this.audioButton) {

            return;
        }

        const enabled = this.audioManager.enabled;

        this.audioButton.textContent =
            enabled ? '🔊' : '🔇';

        this.audioButton.setAttribute(
            'aria-label',
            enabled ? 'Desactivar sonido' : 'Activar sonido'
        );

        this.audioButton.setAttribute(
            'aria-pressed',
            String(enabled)
        );

        this.audioButton.style.opacity =
            enabled ? '1' : '0.7';
    }

    // ==========================================
    // ACTIVAR / DESACTIVAR AUDIO
    // ==========================================

    async toggleRaceAudio() {

        const enabled = this.audioManager.toggle();

        this.updateAudioButton();

        if (!enabled) {

            this.audioManager.stopEngine();

            return;
        }

        const ready = await this.audioManager.init();

        if (
            !ready ||
            !this.audioButton ||
            !this.audioManager.enabled
        ) {

            return;
        }

        this.audioManager.updateMasterVolume();

        this.audioManager.playClick();

        if (!this.finished && !this.isPaused && this.kart) {

            this.audioManager.startEngine();

            this.audioManager.updateEngine(
                this.kart,
                this.getPlayerInput()
            );
        }
    }

    // ==========================================
    // ELIMINAR BOTON DE AUDIO
    // ==========================================

    destroyAudioButton() {

        if (this.audioButton) {

            this.audioButton.remove();

            this.audioButton = null;
        }
    }

    // ==========================================
    // CREAR BOTON REINICIAR
    // ==========================================

    createRestartButton() {

        this.restartButton = document.createElement('button');

        this.restartButton.type = 'button';

        this.restartButton.textContent = '↻';

        this.restartButton.setAttribute(
            'aria-label',
            'Reiniciar carrera'
        );

        Object.assign(this.restartButton.style, {

            position: 'fixed',
            top: '55px',
            right: '129px',
            width: '46px',
            height: '46px',
            borderRadius: '50%',
            border: '2px solid #a57cc5',
            background: 'rgba(33, 19, 47, 0.85)',
            color: '#ffffff',
            fontSize: '28px',
            cursor: 'pointer',
            zIndex: '10000',
            touchAction: 'manipulation',
            userSelect: 'none'
        });

        this.restartButton.addEventListener('click', (event) => {

            event.preventDefault();

            event.stopPropagation();

            this.confirmRestartRace();
        });

        document.body.appendChild(this.restartButton);
    }

    // ==========================================
    // REINICIAR CARRERA
    // ==========================================

    restartRace() {

        this.audioManager.playClick();

        this.audioManager.stopEngine();

        this.scene.restart({

            track: this.selectedTrack
        });
    }

    // ==========================================
    // ELIMINAR BOTON REINICIAR
    // ==========================================

    destroyRestartButton() {

        this.restartButton?.remove();

        this.restartButton = null;
    }
}
