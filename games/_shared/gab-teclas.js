/* =========================================================
   gab-teclas.js — ponte genérica entre o portátil Gab 3D e jogos
   HTML5 de código aberto que leem o teclado (event.key / event.code).

   Antes de carregar, cada jogo pode definir o próprio mapa:
     window.GAB_MAPA = { a: 'ArrowUp', b: 'Space', start: 'Enter' }
   Valores aceitos: nomes de event.code ('ArrowUp', 'Space', 'KeyZ'...).
   ========================================================= */
'use strict';
if (window.parent !== window) document.hasFocus = function () { return true; };
(function () {
  var PADRAO = {
    up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight',
    a: 'Space', b: 'KeyX', x: 'KeyZ', y: 'KeyC', start: 'Enter', select: 'Escape'
  };
  var mapa = Object.assign({}, PADRAO, window.GAB_MAPA || {});
  var CODIGOS = { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Space: 32, Enter: 13, Escape: 27, Backspace: 8, PageUp: 33, PageDown: 34,
    ShiftLeft: 16, ControlLeft: 17 };
  var segurando = {}, conta = {};
  function nomeTecla(code) {
    if (code === 'Space') return ' ';
    if (code.indexOf('Key') === 0) return code.slice(3).toLowerCase();
    if (code.indexOf('Digit') === 0) return code.slice(5);
    if (code === 'ShiftLeft') return 'Shift';
    if (code === 'ControlLeft') return 'Control';
    return code;
  }
  function tecla(code, down) {
    // dois botões podem apontar para a mesma tecla: só solta quando os dois soltarem
    conta[code] = Math.max(0, (conta[code] || 0) + (down ? 1 : -1));
    if (down && conta[code] !== 1) return;
    if (!down && conta[code] !== 0) return;
    var kc = CODIGOS[code] || (code.indexOf('Key') === 0 ? code.charCodeAt(3) : 0);
    var ev = new KeyboardEvent(down ? 'keydown' : 'keyup',
      { code: code, key: nomeTecla(code), keyCode: kc, which: kc, bubbles: true, cancelable: true });
    try { Object.defineProperty(ev, 'keyCode', { get: function () { return kc; } });
          Object.defineProperty(ev, 'which', { get: function () { return kc; } }); } catch (e) {}
    var alvo = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body;
    (alvo || document).dispatchEvent(ev);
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
  });
  window.addEventListener('blur', soltarTudo);
  window.__gabBotao = botao; // para testes
})();
