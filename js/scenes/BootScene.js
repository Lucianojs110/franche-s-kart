import { VillageGenerator } from '../systems/VillageGenerator.js';
import { BeachGenerator } from '../systems/BeachGenerator.js';
import { ItemManager } from '../systems/ItemManager.js';
import { EffectsManager } from '../systems/EffectsManager.js';
import { FinishLine } from '../systems/FinishLine.js';
// ==========================================
// DIRECCIONES DE LOS OPONENTES
// ==========================================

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

// ==========================================
// DIRECCIONES DE FRANCHE
// ==========================================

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

// ==========================================
// CARPETAS DE PERSONAJES
// ==========================================

const CHARACTERS = {

    franche: 'assets/characters/franche',

    erika: 'assets/characters/opponents/erica',

    emma: 'assets/characters/opponents/emma',

    lara: 'assets/characters/opponents/lara',

    ian: 'assets/characters/opponents/ian'
};

export class BootScene extends Phaser.Scene {

    constructor() {

        super('boot');
    }

    // ==========================================
    // CARGAR RECURSOS
    // ==========================================

    preload() {

        this.failed = false;
        this.failedFiles = [];

        this.load.on('loaderror', (file) => {

            console.error(
                'Error cargando archivo:',
                file.src
            );

            this.failedFiles.push(file.src);

            this.failed = true;
        });

        const version = Date.now();

        // LOGO DEL JUEGO

        this.load.image(
            'game-logo',
            `assets/ui/logo.png?v=${version}`
        );

        // ======================================
        // RECURSOS DE LA VILLA
        // ======================================

        VillageGenerator.preload(this);

        // ======================================
        // RECURSOS DE LA PLAYA
        // ======================================

        BeachGenerator.preload(this);

        // ======================================
        // IMAGEN DE PRESENTACION DE LA PLAYA
        // ======================================

        this.load.image(
            'track-preview-beach',
            `assets/tracks/beach/preview.png?v=${version}`
        );

        // ======================================
        // RECOMPENSAS Y OBSTACULOS
        // ======================================

        ItemManager.preload(this);

        // ======================================
        // EFECTOS VISUALES
        // ======================================

        EffectsManager.preload(this);

        // ======================================
        // RECURSOS DE LA META
        // ======================================

        FinishLine.preload(this);

        // ======================================
        // PERSONAJES
        // ======================================

        this.loadCharacters();
    }

    // ==========================================
    // OBTENER DIRECCIONES DEL PERSONAJE
    // ==========================================

    getCharacterDirections(character) {

        return character === 'franche'
            ? DIRECTIONS_16
            : DIRECTIONS_8;
    }

    // ==========================================
    // CARGAR PERSONAJES
    // ==========================================

    loadCharacters() {

        const version = Date.now();

        let totalSprites = 0;

        for (
            const [character, folder]
            of Object.entries(CHARACTERS)
        ) {

            const directions =
                this.getCharacterDirections(character);

            for (const direction of directions) {

                const key =
                    `${character}-${direction}`;

                const path =
                    `${folder}/${direction}.png`;

                this.load.image(
                    key,
                    `${path}?v=${version}`
                );

                totalSprites++;
            }

            console.log(
                `${character}: ${directions.length} sprites a cargar`
            );
        }

        console.log(
            'Personajes a cargar:',
            Object.keys(CHARACTERS).length
        );

        console.log(
            'Sprites a cargar:',
            totalSprites
        );
    }

    // ==========================================
    // CREAR ANIMACIONES DE EFECTOS
    // ==========================================

    createEffectAnimations() {

        const types = [

            'turbo',

            'drift',

            'dust',

            'water',

            'mud',

            'impact',

            'reward'
        ];

        let totalAnimations = 0;

        for (const type of types) {

            const frames = [];

            for (let frame = 0; frame < 8; frame++) {

                const key =
                    `effect-${type}-${frame}`;

                if (this.textures.exists(key)) {

                    frames.push({
                        key: key
                    });
                }
            }

            if (frames.length === 0) {

                continue;
            }

            const animationKey =
                `animation-effect-${type}`;

            if (!this.anims.exists(animationKey)) {

                this.anims.create({

                    key: animationKey,

                    frames: frames,

                    frameRate: 16,

                    repeat: 0
                });
            }

            totalAnimations++;
        }

        console.log(
            'Animaciones de efectos disponibles:',
            totalAnimations
        );
    }

    // ==========================================
    // VERIFICAR PERSONAJES
    // ==========================================

    verifyCharacters() {

        let totalLoaded = 0;
        let totalExpected = 0;

        for (const character of Object.keys(CHARACTERS)) {

            const directions =
                this.getCharacterDirections(character);

            let loaded = 0;

            for (const direction of directions) {

                const key =
                    `${character}-${direction}`;

                if (this.textures.exists(key)) {

                    loaded++;

                } else {

                    console.warn(
                        'Sprite faltante:',
                        key
                    );
                }
            }

            totalLoaded += loaded;
            totalExpected += directions.length;

            console.log(
                `${character}: ${loaded}/${directions.length} sprites cargados`
            );
        }

        console.log(
            `Total: ${totalLoaded}/${totalExpected} sprites cargados`
        );
    }

    // ==========================================
    // FINALIZAR CARGA
    // ==========================================

    create() {

        this.verifyCharacters();

        const status =
            document.getElementById('status');

        if (this.failed) {

            console.error(
                'No se pudo iniciar el juego'
            );

            console.table(this.failedFiles);

            if (status) {

                status.textContent =
                    `Error: ${this.failedFiles.length} recursos no encontrados`;
            }

            this.scene.start('waiting');

            return;
        }

        // CREAR ANIMACIONES

        this.createEffectAnimations();

        console.log(
            'Recursos cargados correctamente'
        );

        console.log(
            'Circuitos disponibles: Villa y Costa Tropical'
        );

        // LIMPIAR MENSAJE DE CARGA

        if (status) {

            status.textContent = '';
        }

        // MOSTRAR MENU PRINCIPAL

        this.scene.start('menu');
    }
}