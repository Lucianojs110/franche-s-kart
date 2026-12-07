export class AudioManager {

    constructor() {

        this.context = null;
        this.masterGain = null;

        this.engine = null;
        this.noiseBuffer = null;

        this.enabled = true;
        this.volume = 0.65;

        this.initialized = false;

        // RECUPERAR PREFERENCIAS

        try {

            this.enabled =
                localStorage.getItem('kart-audio-enabled') !== 'false';

            const savedVolume =
                localStorage.getItem('kart-audio-volume');

            if (savedVolume !== null) {

                const volume = Number(savedVolume);

                if (Number.isFinite(volume)) {

                    this.volume = Math.max(0, Math.min(1, volume));
                }
            }

        } catch (error) {

            console.warn('No se pudieron recuperar preferencias de audio');
        }
    }

    // ==========================================
    // INSTANCIA COMPARTIDA
    // ==========================================

    static getInstance() {

        if (!AudioManager.instance) {

            AudioManager.instance = new AudioManager();
        }

        return AudioManager.instance;
    }

    // ==========================================
    // INICIALIZAR AUDIO
    // ==========================================

    async init() {

        try {

            if (!this.context) {

                const AudioContextClass =
                    window.AudioContext ||
                    window.webkitAudioContext;

                if (!AudioContextClass) {

                    console.warn('Web Audio no disponible');

                    return false;
                }

                this.context = new AudioContextClass();

                this.masterGain = this.context.createGain();

                this.masterGain.gain.value =
                    this.enabled ? this.volume : 0;

                this.masterGain.connect(
                    this.context.destination
                );

                this.createNoiseBuffer();
            }

            if (this.context.state === 'suspended') {

                await this.context.resume();
            }

            this.initialized =
                this.context.state === 'running';

            return this.initialized;

        } catch (error) {

            console.warn('Error inicializando audio:', error);

            return false;
        }
    }

    // ==========================================
    // AUDIO DISPONIBLE
    // ==========================================

    isReady() {

        return Boolean(

            this.context &&
            this.masterGain &&
            this.context.state === 'running'
        );
    }

    canPlay() {

        return this.isReady() && this.enabled;
    }

    // ==========================================
    // GENERAR RUIDO BLANCO
    // ==========================================

    createNoiseBuffer() {

        const sampleRate = this.context.sampleRate;

        this.noiseBuffer = this.context.createBuffer(

            1,
            sampleRate * 2,
            sampleRate
        );

        const data = this.noiseBuffer.getChannelData(0);

        for (let i = 0; i < data.length; i++) {

            data[i] = Math.random() * 2 - 1;
        }
    }

    // ==========================================
    // CREAR MOTOR
    // ==========================================

    startEngine() {

        if (!this.isReady() || this.engine) {

            return;
        }

        const ctx = this.context;

        // OSCILADOR PRINCIPAL

        const oscillator = ctx.createOscillator();

        oscillator.type = 'sawtooth';
        oscillator.frequency.value = 42;

        // OSCILADOR SECUNDARIO

        const secondary = ctx.createOscillator();

        secondary.type = 'triangle';
        secondary.frequency.value = 21;

        const secondaryGain = ctx.createGain();

        secondaryGain.gain.value = 0.45;

        // FILTRO DEL MOTOR

        const filter = ctx.createBiquadFilter();

        filter.type = 'lowpass';
        filter.frequency.value = 180;
        filter.Q.value = 0.8;

        // VOLUMEN DEL MOTOR

        const gain = ctx.createGain();

        gain.gain.value = 0;

        // CONEXIONES

        oscillator.connect(filter);

        secondary.connect(secondaryGain);

        secondaryGain.connect(filter);

        filter.connect(gain);

        gain.connect(this.masterGain);

        oscillator.start();

        secondary.start();

        gain.gain.setTargetAtTime(

            0.035,

            ctx.currentTime,

            0.1
        );

        this.engine = {

            oscillator,
            secondary,
            secondaryGain,
            filter,
            gain
        };
    }

    // ==========================================
    // ACTUALIZAR REVOLUCIONES DEL MOTOR
    // ==========================================

    updateEngine(kart, input = {}) {

        if (!this.isReady() || !kart) {

            return;
        }

        if (!this.engine) {

            this.startEngine();
        }

        if (!this.engine) {

            return;
        }

        const speed = kart.getRealSpeed();

        const maxSpeed = Math.max(1, kart.maxSpeed);

        const ratio = Math.max(

            0,

            Math.min(1.6, speed / maxSpeed)
        );

        const accelerating = Boolean(input.up);

        const braking = Boolean(input.down);

        const turbo = kart.hasEffect('turbo');

        // FRECUENCIA BASE DEL MOTOR

        let frequency = 42 + ratio * 115;

        if (accelerating) {

            frequency += 12;
        }

        if (braking) {

            frequency *= 0.88;
        }

        if (turbo) {

            frequency += 40;
        }

        // FILTRO DINAMICO

        let cutoff = 180 + ratio * 850;

        if (accelerating) {

            cutoff += 150;
        }

        if (turbo) {

            cutoff += 450;
        }

        // VOLUMEN SEGUN VELOCIDAD

        let volume = 0.035 + ratio * 0.045;

        if (accelerating) {

            volume += 0.012;
        }

        if (turbo) {

            volume += 0.025;
        }

        const now = this.context.currentTime;

        this.engine.oscillator.frequency.setTargetAtTime(

            frequency,

            now,

            0.08
        );

        this.engine.secondary.frequency.setTargetAtTime(

            frequency * 0.5,

            now,

            0.08
        );

        this.engine.filter.frequency.setTargetAtTime(

            cutoff,

            now,

            0.1
        );

        this.engine.gain.gain.setTargetAtTime(

            volume,

            now,

            0.1
        );
    }

    // ==========================================
    // DETENER MOTOR
    // ==========================================

    stopEngine() {

        if (!this.engine || !this.context) {

            return;
        }

        const engine = this.engine;

        const now = this.context.currentTime;

        this.engine = null;

        engine.gain.gain.cancelScheduledValues(now);

        engine.gain.gain.setTargetAtTime(

            0,

            now,

            0.035
        );

        engine.oscillator.onended = () => {

            engine.oscillator.disconnect();
            engine.secondary.disconnect();
            engine.secondaryGain.disconnect();
            engine.filter.disconnect();
            engine.gain.disconnect();
        };

        engine.oscillator.stop(now + 0.2);

        engine.secondary.stop(now + 0.2);
    }

    // ==========================================
    // GENERAR TONO ELECTRONICO
    // ==========================================

    tone(options = {}) {

        if (!this.canPlay()) {

            return;
        }

        const ctx = this.context;

        const frequency = options.frequency ?? 440;

        const endFrequency =
            options.endFrequency ?? frequency;

        const duration = Math.max(

            0.02,

            options.duration ?? 0.15
        );

        const volume = options.volume ?? 0.15;

        const type = options.type ?? 'square';

        const delay = options.delay ?? 0;

        const start = ctx.currentTime + delay;

        const end = start + duration;

        const oscillator = ctx.createOscillator();

        const gain = ctx.createGain();

        oscillator.type = type;

        oscillator.frequency.setValueAtTime(

            Math.max(1, frequency),

            start
        );

        oscillator.frequency.exponentialRampToValueAtTime(

            Math.max(1, endFrequency),

            end
        );

        // ENVOLVENTE DEL SONIDO

        gain.gain.setValueAtTime(

            0.0001,

            start
        );

        gain.gain.exponentialRampToValueAtTime(

            Math.max(0.0001, volume),

            start + 0.008
        );

        gain.gain.exponentialRampToValueAtTime(

            0.0001,

            end
        );

        oscillator.connect(gain);

        gain.connect(this.masterGain);

        oscillator.onended = () => {

            oscillator.disconnect();

            gain.disconnect();
        };

        oscillator.start(start);

        oscillator.stop(end + 0.01);
    }

    // ==========================================
    // GENERAR RUIDO FILTRADO
    // ==========================================

    noise(options = {}) {

        if (!this.canPlay() || !this.noiseBuffer) {

            return;
        }

        const ctx = this.context;

        const duration = Math.max(

            0.02,

            options.duration ?? 0.2
        );

        const volume = options.volume ?? 0.15;

        const frequency = options.frequency ?? 1000;

        const endFrequency =
            options.endFrequency ?? frequency;

        const delay = options.delay ?? 0;

        const start = ctx.currentTime + delay;

        const end = start + duration;

        const source = ctx.createBufferSource();

        source.buffer = this.noiseBuffer;

        source.loop = true;

        const filter = ctx.createBiquadFilter();

        filter.type = options.filter ?? 'lowpass';

        filter.Q.value = options.q ?? 0.8;

        filter.frequency.setValueAtTime(

            Math.max(1, frequency),

            start
        );

        filter.frequency.exponentialRampToValueAtTime(

            Math.max(1, endFrequency),

            end
        );

        const gain = ctx.createGain();

        gain.gain.setValueAtTime(

            0.0001,

            start
        );

        gain.gain.exponentialRampToValueAtTime(

            Math.max(0.0001, volume),

            start + 0.008
        );

        gain.gain.exponentialRampToValueAtTime(

            0.0001,

            end
        );

        source.connect(filter);

        filter.connect(gain);

        gain.connect(this.masterGain);

        source.onended = () => {

            source.disconnect();

            filter.disconnect();

            gain.disconnect();
        };

        source.start(start);

        source.stop(end + 0.01);
    }

    // ==========================================
    // CUENTA REGRESIVA
    // ==========================================

    playCountdown() {

        this.tone({

            frequency: 440,

            duration: 0.22,

            volume: 0.18,

            type: 'square'
        });
    }

    // ==========================================
    // LARGADA
    // ==========================================

    playGo() {

        this.tone({

            frequency: 880,

            duration: 0.55,

            volume: 0.20,

            type: 'square'
        });

        this.tone({

            frequency: 1320,

            duration: 0.35,

            volume: 0.08,

            type: 'triangle'
        });
    }

    // ==========================================
    // MONEDA
    // ==========================================

    playCoin() {

        this.tone({

            frequency: 1046.50,

            duration: 0.09,

            volume: 0.14,

            type: 'square'
        });

        this.tone({

            frequency: 1567.98,

            duration: 0.16,

            volume: 0.13,

            type: 'triangle',

            delay: 0.075
        });
    }

    // ==========================================
    // CHOQUE
    // ==========================================

    playImpact() {

        this.noise({

            duration: 0.20,

            volume: 0.22,

            frequency: 950,

            endFrequency: 100
        });

        this.tone({

            frequency: 100,

            endFrequency: 35,

            duration: 0.18,

            volume: 0.18,

            type: 'triangle'
        });
    }

    // ==========================================
    // DERRAPE
    // ==========================================

    playDrift() {

        this.noise({

            duration: 0.35,

            volume: 0.10,

            frequency: 1900,

            endFrequency: 650,

            filter: 'bandpass',

            q: 1.5
        });
    }

    // ==========================================
    // TURBO
    // ==========================================

    playTurbo() {

        this.tone({

            frequency: 180,

            endFrequency: 1250,

            duration: 0.55,

            volume: 0.13,

            type: 'sawtooth'
        });

        this.noise({

            duration: 0.45,

            volume: 0.10,

            frequency: 500,

            endFrequency: 2800,

            filter: 'bandpass'
        });
    }

    // ==========================================
    // AGUA
    // ==========================================

    playWater() {

        this.noise({

            duration: 0.35,

            volume: 0.15,

            frequency: 2200,

            endFrequency: 350,

            filter: 'bandpass'
        });
    }

    // ==========================================
    // BARRO
    // ==========================================

    playMud() {

        this.noise({

            duration: 0.35,

            volume: 0.16,

            frequency: 400,

            endFrequency: 80
        });

        this.tone({

            frequency: 90,

            endFrequency: 45,

            duration: 0.22,

            volume: 0.10,

            type: 'sine'
        });
    }

    // ==========================================
    // BANANA
    // ==========================================

    playBanana() {

        this.tone({

            frequency: 900,

            endFrequency: 180,

            duration: 0.40,

            volume: 0.13,

            type: 'triangle'
        });

        this.playDrift();
    }

    // ==========================================
    // RECOGER MEJORA
    // ==========================================

    playPowerUp() {

        const notes = [

            523.25,
            659.25,
            783.99,
            1046.50
        ];

        notes.forEach((frequency, index) => {

            this.tone({

                frequency,

                duration: 0.14,

                volume: 0.10,

                type: 'triangle',

                delay: index * 0.075
            });
        });
    }

    // ==========================================
    // BOTON DEL MENU
    // ==========================================

    playClick() {

        this.tone({

            frequency: 650,

            endFrequency: 950,

            duration: 0.08,

            volume: 0.12,

            type: 'square'
        });
    }

    // ==========================================
    // VICTORIA
    // ==========================================

    playVictory() {

        const notes = [

            { frequency: 523.25, duration: 0.15, delay: 0 },

            { frequency: 659.25, duration: 0.15, delay: 0.15 },

            { frequency: 783.99, duration: 0.15, delay: 0.30 },

            { frequency: 1046.50, duration: 0.30, delay: 0.45 },

            { frequency: 783.99, duration: 0.15, delay: 0.75 },

            { frequency: 1046.50, duration: 0.65, delay: 0.90 }
        ];

        for (const note of notes) {

            this.tone({

                ...note,

                volume: 0.13,

                type: 'triangle'
            });
        }
    }

    // ==========================================
    // FINALIZAR CARRERA
    // ==========================================

    playFinish() {

        const notes = [

            392.00,

            523.25,

            659.25,

            783.99
        ];

        notes.forEach((frequency, index) => {

            this.tone({

                frequency,

                duration: index === 3 ? 0.45 : 0.16,

                volume: 0.12,

                type: 'triangle',

                delay: index * 0.16
            });
        });
    }

    // ==========================================
    // SONIDO SEGUN ITEM
    // ==========================================

    playItem(type) {

        switch (type) {

            case 'coin':

                this.playCoin();

                break;

            case 'turbo':

                this.playTurbo();

                break;

            case 'fuel':
            case 'tools':
            case 'tire':

                this.playPowerUp();

                break;

            case 'oil':

                this.playDrift();

                break;

            case 'water':

                this.playWater();

                break;

            case 'mud':

                this.playMud();

                break;

            case 'rock':

                this.playImpact();

                break;

            case 'banana':

                this.playBanana();

                break;
        }
    }

    // ==========================================
    // ACTIVAR / SILENCIAR AUDIO
    // ==========================================

    setEnabled(enabled) {

        this.enabled = Boolean(enabled);

        this.updateMasterVolume();

        try {

            localStorage.setItem(

                'kart-audio-enabled',

                String(this.enabled)
            );

        } catch (error) {

            // ALMACENAMIENTO NO DISPONIBLE
        }

        return this.enabled;
    }

    toggle() {

        return this.setEnabled(!this.enabled);
    }

    // ==========================================
    // CONFIGURAR VOLUMEN
    // ==========================================

    setVolume(volume) {

        if (!Number.isFinite(volume)) {

            return;
        }

        this.volume = Math.max(

            0,

            Math.min(1, volume)
        );

        this.updateMasterVolume();

        try {

            localStorage.setItem(

                'kart-audio-volume',

                String(this.volume)
            );

        } catch (error) {

            // ALMACENAMIENTO NO DISPONIBLE
        }
    }

    updateMasterVolume() {

        if (!this.masterGain || !this.context) {

            return;
        }

        this.masterGain.gain.setTargetAtTime(

            this.enabled ? this.volume : 0,

            this.context.currentTime,

            0.05
        );
    }

    // ==========================================
    // SUSPENDER AUDIO
    // ==========================================

    async suspend() {

        if (this.context?.state === 'running') {

            await this.context.suspend();
        }
    }

    // ==========================================
    // REANUDAR AUDIO
    // ==========================================

    async resume() {

        return this.init();
    }
}