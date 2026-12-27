/* gab-hextris.js — ponte entre o portátil Gab 3D e o Hextris.
   Os botões chamam direto as funções do jogo (a biblioteca de teclado
   original lê keyCode, que não dá para simular). */
(function(){
  var segura = {};
  function iniciarOuContinuar(){
    if (gameState==1 || importing == 1) { init(1); }
    if (gameState == 2) { init(); $("#gameoverscreen").fadeOut(); }
    if (gameState===0) { resumeGame(); }
  }
  function botao(btn, down){
    if (!!segura[btn] === !!down) return; segura[btn] = !!down;
    if (btn==='left' && down){ if (MainHex && gameState !== 0) MainHex.rotate(1); }
    else if (btn==='right' && down){ if (MainHex && gameState !== 0) MainHex.rotate(-1); }
    else if (btn==='down' || btn==='b'){
      if (down){ if (MainHex && gameState !== 0 && !settings.speedUpKeyHeld){ settings.speedUpKeyHeld = true; window.rush *= 4; } }
      else if (settings.speedUpKeyHeld){ window.rush /= 4; settings.speedUpKeyHeld = false; }
    }
    else if ((btn==='start' || btn==='a') && down){
      if (btn==='start' && (gameState==1 || gameState==-1)) { pause(); return; }
      iniciarOuContinuar();
    }
    else if (btn==='select' && down){ if (gameState==1 || gameState==-1 || gameState===0) pause(); }
  }
  window.addEventListener('message', function(e){
    if (e.source !== window.parent) return;
    var m = e.data || {};
    if (m.gab === 'input') botao(m.btn, m.down);
    else if (m.gab === 'pause') { if (segura.down) botao('down', false); if (segura.b) botao('b', false); if (gameState==1) pause(); }
  });
  setInterval(function(){ document.body.classList.toggle('fim', typeof gameState!=='undefined' && gameState==2); }, 250);
  window.__gabBotao = botao; // para testes
})();
