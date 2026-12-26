/* =========================================================
   gab-littlejs.js — ponte entre o portátil Gab 3D e os jogos
   feitos com LittleJS (LittleJS Arcade, licença MIT).

   Carregue logo DEPOIS de littlejs.min.js.
   Os botões do portátil chegam por postMessage e viram teclas
   "de verdade" para o jogo e para os menus.

   Mapa padrão (pode trocar por jogo antes de carregar este arquivo):
     window.GAB_MAPA = { a: 'ArrowUp', b: 'ArrowDown' }
   ========================================================= */
'use strict';
// mesmas configurações do engineLoader.js original
showEngineVersion = false;
canvasMinAspect = .4;
canvasMaxAspect = 2.5;
// Desempenho no celular: a tela do portátil é pequena e o visual é retrô, então
// não precisamos desenhar em 3x (retina). Limitar a 1,5x deixa o jogo muito mais
// leve — menos travadas e comandos mais rápidos.
canvasMaxSize = vec2(1600);
setCanvasPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

// Dentro do portátil o jogo fica num iframe sem foco de teclado; o motor
// apagaria as teclas a cada quadro. Os botões vêm do portátil, então
// tratamos o jogo como sempre focado.
if (window.parent !== window) {
  document.hasFocus = function () { return true; };
  // o portátil já tem som e tela cheia: some com a barrinha de ícones do jogo
  var css = document.createElement('style');
  css.textContent = '.ljs-menu-toolbar{display:none!important}';
  document.head.appendChild(css);
}

(function () {
  var PADRAO = {
    up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight',
    a: 'Space', b: 'KeyX', x: 'KeyZ', y: 'KeyC', c: 'KeyV', z: 'KeyB',
    start: 'Enter', select: 'Escape'
  };
  var mapa = Object.assign({}, PADRAO, window.GAB_MAPA || {});
  var segurando = {};
  var NOMES = { Space: ' ', Enter: 'Enter', Escape: 'Escape',
    ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight' };

  function tecla(code, down) {
    var key = NOMES[code] || (code.indexOf('Key') === 0 ? code.slice(3).toLowerCase() : code);
    var ev = new KeyboardEvent(down ? 'keydown' : 'keyup',
      { code: code, key: key, bubbles: true, cancelable: true });
    (document.activeElement || document.body || document).dispatchEvent(ev);
  }
  function botao(btn, down) {
    var code = mapa[btn]; if (!code) return;
    if (!!segurando[btn] === !!down) return;
    segurando[btn] = !!down;
    tecla(code, down);
  }
  function soltarTudo() { Object.keys(segurando).forEach(function (b) { botao(b, false); }); }

  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) return;
    var d = e.data || {};
    if (d.gab === 'input') botao(d.btn, d.down);
    else if (d.gab === 'pause') soltarTudo();
    else if (d.gab === 'mute') { try { setSoundEnable(!d.value); } catch (err) {} }
  });
  window.addEventListener('blur', soltarTudo);
})();
