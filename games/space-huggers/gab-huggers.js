/* gab-huggers.js — ponte entre o portátil Gab 3D e o Space Huggers.
   O motor antigo lê e.keyCode, que não dá para simular com KeyboardEvent,
   então os botões escrevem direto na tabela de entrada do motor. */
'use strict';
if (window.parent !== window) document.hasFocus = function(){ return true; };
(function(){
  // A pula · B atira · X rola · Y granada · START pausa
  var MAPA = { up:38, down:40, left:37, right:39, a:38, b:90, x:88, y:67 };
  var segura = {}, conta = {};
  function codigo(c, down){
    conta[c] = Math.max(0, (conta[c]||0) + (down?1:-1));
    var d = inputData[0];
    if (down && conta[c]===1){ isUsingGamepad = 0; hadInput = 1; d[c] = {d:1, p:1}; }
    else if (!down && conta[c]===0 && d[c]){ d[c].d = 0; d[c].r = 1; }
  }
  function botao(btn, down){
    if (!!segura[btn] === !!down) return; segura[btn] = !!down;
    if (btn==='start'){ if(down) paused = paused ? 0 : 1; return; }
    var c = MAPA[btn]; if (c) codigo(c, down);
  }
  function soltarTudo(){ Object.keys(segura).forEach(function(b){ if(b!=='start') botao(b,false); }); }
  window.addEventListener('message', function(e){
    if (e.source !== window.parent) return;
    var m = e.data || {};
    if (m.gab === 'input') botao(m.btn, m.down);
    else if (m.gab === 'pause') soltarTudo();
  });
  window.addEventListener('blur', soltarTudo);
  window.__gabBotao = botao; // para testes
})();
