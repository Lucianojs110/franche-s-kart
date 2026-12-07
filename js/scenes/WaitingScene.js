export class WaitingScene extends Phaser.Scene {
 constructor(){super('waiting');}
 create(){document.getElementById('status').textContent='Motor listo. Pendiente: recursos graficos.';const w=this.scale.width,h=this.scale.height;this.add.text(w/2,h/2-35,"Franche's Kart",{fontSize:'44px',color:'#ff8ec8',fontStyle:'bold'}).setOrigin(.5);this.add.text(w/2,h/2+25,'Proyecto base listo\nEsperando pista y sprites PNG',{fontSize:'20px',align:'center',color:'#ffffff'}).setOrigin(.5);}
}
