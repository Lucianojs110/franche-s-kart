if (!window.Phaser) {

    document.getElementById('status').textContent =
        'No se pudo cargar Phaser. Revisar conexion a Internet.';

} else {

    // EVITAR CACHE DURANTE EL DESARROLLO

    const version = Date.now();

    const [
        { BootScene },
        { WaitingScene },
        { MenuScene },
        { RaceScene }
    ] = await Promise.all([

        import(`./scenes/BootScene.js?v=${version}`),

        import(`./scenes/WaitingScene.js?v=${version}`),

        import(`./scenes/MenuScene.js?v=${version}`),

        import(`./scenes/RaceScene.js?v=${version}`)

    ]);

    // CONFIGURACION DEL JUEGO

    const config = {

        type: Phaser.AUTO,

        parent: 'game',

        backgroundColor: '#151b29',

        pixelArt: true,

        scale: {

            mode: Phaser.Scale.RESIZE,

            width: window.innerWidth,

            height: window.innerHeight
        },

        scene: [

            BootScene,

            WaitingScene,

            MenuScene,

            RaceScene
        ]
    };

    // INICIAR PHASER

    new Phaser.Game(config);
}