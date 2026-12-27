// warning: this code is bad
// Adaptação Gab 3D (2026): cenários e personagens em pixel art, textos em português
// e controles do portátil. Lógica do jogo original de Ivan Fonseca (GPL v3).

// Imagens (pasta img/)
const IMG = {};
const imgNomes = ['nivel1','nivel2','nivel3','nivel4','nivel5','nivel6','heroi','azul','verde','laranja','inimigo1','inimigo2','inimigo3'];
let imgFaltam = imgNomes.length;
for (const n of imgNomes) {
  IMG[n] = new Image();
  IMG[n].onload = IMG[n].onerror = () => { if (--imgFaltam === 0) telaTitulo(); };
  IMG[n].src = 'img/' + n + '.png';
}
// desenha um personagem 16x16 ampliado, sem borrar os pixels
function desenhaBoneco(img, x, y, tam, virar) {
  const ctx = kontra.context;
  ctx.imageSmoothingEnabled = false;
  if (!img || !img.complete) return;
  if (virar) {
    ctx.save(); ctx.translate(Math.round(x) + tam, Math.round(y)); ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, tam, tam); ctx.restore();
  } else ctx.drawImage(img, Math.round(x), Math.round(y), tam, tam);
}
kontra.init(document.querySelector('#game'));

// Globals
// =======
// Screen dimensions
const width = 640;
const height = 480;

let curLvl = 1;

const playerSpeed = 4;
// Player attack radius
const playerRad = kontra.sprite({ width: 60, height: 60 });
// If player is in dialogue
let inDialogue = false;
// Current character's dialogue
let curDialogue;
let curDialogueIndex = 0;
// Current dialogue character
let curDialogueChar = 0;
let weapon = false;
let health = 10;
const charSize = 30;
const bulletSpeed = 7;
const enemySpeed = 2.5;
let kills = 0;
let fight = true;
let lvl5BoxShown = false;

// Timers
// timers[0]: interact
// timers[1]: attack
// timers[2]: enemy spawn
let timers = [ 0, 0, 0 ];

// Bullets
let bullets = [];
// Enemies
let enemies = [];


// Levels
// ======
// player: kontra.vector
// world: [x, y, width, height, colour]
// text: [x, y, text, size, colour]
// triggers: [x, y, width, height, level, enabled]
let levels = [
  // Level 1 (start)
  {
    player: kontra.vector(
      (width - charSize) / 2,
      (height - charSize) / 2
    ),
    world: [],
    text: [
      [centerX('^ Vila ^', 4), 10, '^ Vila ^', 4, 'white'],
    ],
    triggers: [
      [(width - 100) / 2, 0, 100, 30, 2]
    ],
    chars: {
      blue: {
        sprite: [(width - charSize) / 2, 100, charSize, charSize, 'blue'],
        dialogue: [
          'Ei, Red!',
          'O que você faz aqui embaixo? É\\perigoso ir sozin... err... sem\\companhia! Você precisa de arma!',
          'Suba até a vila. Te encontro lá,\\na frente da loja.',
        ],
      },
    },
  },
  // Level 2 (town 1)
  {
    player: kontra.vector(
      (width - charSize) / 2,
      400,
    ),
    world: [
      // House 1 (top left)
      [100, 100, 100, 70, 'white'],
      [100, 170, 30, 30, 'white'],
      [170, 170, 30, 30, 'white'],
      // House 2 (top right)
      [440, 100, 100, 70, 'white'],
      [440, 170, 30, 30, 'white'],
      [510, 170, 30, 30, 'white'],
      // House 3 (bottom left)
      [100, 280, 100, 70, 'white'],
      [100, 350, 30, 30, 'white'],
      [170, 350, 30, 30, 'white'],
      // House 4 (bottom right)
      [440, 280, 100, 70, 'white'],
      [440, 350, 30, 30, 'white'],
      [510, 350, 30, 30, 'white'],
    ],
    text: [
      [centerX('^ Vila ^', 4), 10, '^ Vila ^', 4, 'white'],
    ],
    triggers: [
      [(width - 100) / 2, 0, 100, 20, 3]
    ],
    chars: {
      green: {
        sprite: [(width - charSize) / 2, 100, charSize, charSize, 'green'],
        dialogue: [
          'A loja?',
          'Fica logo ali, mais para cima.\\Tome cuidado...',
        ],
      },
    },
  },
  // Level 3 (town 2)
  {
    player: kontra.vector(
      (width - charSize) / 2,
      400,
    ),
    world: [
      []
    ],
    text: [
      [centerX('& Vila &', 4), 450, '& Vila &', 4, 'white'],
      [10, (height - 50) / 2, '<- Loja', 4, 'white'],
      [centerX('^ Internet ^', 4), 10, '^ Internet ^', 4, 'white'],
    ],
    triggers: [
      [(width - 100) / 2, 460, 100, 20, 2],
      [0, 0, 20, height, 4],
      [(width - 100) / 2, 0, 100, 30, 5, false],
    ],
    chars: {},
  },
  // Level 4 (shop)
  {
    player: kontra.vector(
      width - charSize - 75,
      (height - charSize) / 2,
    ),
    world: [],
    text: [
      [width - 15 - textWidth('Vila ->', 4), (height - 50) / 2, 'Vila ->', 4, 'white'],
    ],
    triggers: [
      [(width - 20), 0, 20, height, 3],
    ],
    chars: {
      blue: {
        sprite: [400, 100, charSize, charSize, 'blue'],
        dialogue: [
          'Oi de novo!',
          'Fale com o mago da loja, ele pode\\te dar uma arma!',
        ],
      },
      orange: {
        sprite: [100, 300, charSize, charSize, 'orange'],
        dialogue: [
          'Olá, aventureiro! O que você\\está procurando?',
          'Uma arma? Que sorte! Tenho um\\canhão de dados, o último do\\estoque! Custa 400 bits!',
          'Não tem dinheiro? ...\\Bom, vamos fazer um acordo.',
          'A Internet caiu hoje cedo. Eu te\\dou o canhão de dados e, em troca,\\você conserta a Internet.',
          'Fechado? ...',
          'Ótimo! A Internet fica lá em\\cima. Aperte A para atirar.\\Boa sorte!',
        ],
      },
    },
  },
  // Level 5 (Internet)
  {
    player: kontra.vector(
      (width - charSize) / 2,
      400,
    ),
    world: [],
    text: [
      
    ],
    triggers: [],
    chars: {},
  },
  // Level 6 (end)
  {
    player: kontra.vector(
      (width - charSize) / 2,
      400,
    ),
    world: [
      [(width - 100) / 2, 75, 100, 50, 'white'],
      [(width - 90) / 2, 80, 90, 40, 'black'],
    ],
    text: [
      [centerX('Ligue a Internet!', 4), 25, 'Ligue a Internet!', 4, 'white'],
    ],
    triggers: [],
    chars: {},
  },
];

// Create sprite from array of values
// [x, y, width, height, (colour | level)]
function createSprite(vals) {
  return kontra.sprite({ x: vals[0], y: vals[1], width: vals[2], height: vals[3], color: vals[4], level: vals[4]});
}

// Generate levels
function genLevels() {
  for (let lvl = 0; lvl < levels.length; lvl++) {
    // World
    for (let n = 0; n < levels[lvl].world.length; n++) {
      const tmp = levels[lvl].world[n];
      // Create sprite
      levels[lvl].world[n] = createSprite(tmp);
    }

    // Triggers
    for (let n = 0; n < levels[lvl].triggers.length; n++) {
      const tmp = levels[lvl].triggers[n];
      // Create sprite
      levels[lvl].triggers[n] = createSprite(tmp);
      levels[lvl].triggers[n].enabled = tmp[5] == undefined ? true : tmp[5];
    }

    // Characters
    for (const key in levels[lvl].chars) {
      const tmp = levels[lvl].chars[key].sprite;
      // Create sprite
      levels[lvl].chars[key].sprite = createSprite(tmp);
    }
  }
}

// Get specific level
function getLevel(lvl) {
  let level = levels[lvl - 1];
  // Get colliders
  level.colliders = [];
  // Get world sprites
  for (const sprite of level.world) {
    level.colliders.push(sprite);
  }
  // Get character sprites
  for (const key in level.chars) {
    level.colliders.push(level.chars[key].sprite);
  }

  // Draw text
  clearAllText();
  for (const text of level.text) {
    drawText(text[2], text[3], text[0], text[1], text[4]);
  }

  return level;
}


// Title screen
// ============
function telaTitulo() {
  const ctx = kontra.context;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(IMG.nivel1, 0, 0);
  ctx.fillStyle = 'rgba(5,10,30,0.62)'; ctx.fillRect(0, 0, width, height);
  desenhaBoneco(IMG.heroi, 470, 300, 96);
  desenhaBoneco(IMG.laranja, 520, 180, 64, true);
  const x = 24;
  drawText('Internet Quest', 10, centerX('Internet Quest', 10), 24, 'white');
  drawText('direcional: andar', 5, x, 128, 'white');
  drawText('A: falar e atirar', 5, x, 168, 'white');
  drawText('jogo de', 5, x, 226, 'white');
  drawText('Ivan Fonseca', 5, x + textWidth('jogo de ', 5), 226, '#3db4ff');
  drawText('js13kgames 2018', 5, x, 264, 'white');
  drawText('adaptação Gab 3D', 5, x, 304, '#ffb347');
  drawText('aperte A para começar', 6, x, 420, '#03c123');
}


// Game
// ====
document.body.addEventListener('keydown', game);
function game(e) {
if (e.keyCode != 90) return;
document.body.removeEventListener('keydown', game);

// Clear title screen
clearAllText();

genLevels();
let level = getLevel(1);

let player = kontra.sprite({
  x: (width - charSize) / 2,
  y: (height - charSize) / 2,
  color: 'red',
  width: charSize,
  height: charSize,
  virado: false,
  render() { desenhaBoneco(IMG.heroi, this.x - 1, this.y - 2, 32, this.virado); },
  update() {
    // Draw health & enemies
    if (curLvl == 5) {
      clearLvl5();
      drawText(`Vida: ${Math.max(0, health)}`, 4, 8, 8, '#ff6b6b');
      const faltam = `Vírus: ${Math.max(0, 25 - kills)}`;
      drawText(faltam, 4, width - 8 - textWidth(faltam, 4), 8, '#5ef2ff');

      // DIe
      if (health <= 0) {
        health = 10;
        curLvl = 3;
        level = getLevel(3);
        this.position = level.player;
        kills = 0;
      }

      // End game
      if (kills >= 25) {
        loop.stop();
        enemies = [];
        bullets = [];
        fight = false;
        weapon = false;
        timers[2] = -1;
        loop.start();
        loop.stop();
        curLvl = 6;
        level = getLevel(6);
        this.position = level.player;
        setTimeout(() => loop.start(), 3000);
      }
    }

    if (curLvl == 6) {
      if (this.y < 130) {
        loop.stop();
        this.render = () => {};
        clearAllText();
        setTimeout(() => {
          const light = new Path2D();
          light.arc((width - 7) / 2, 100, 7, 0, 2 * Math.PI);
          kontra.context.fillStyle = '#35e05a';
          kontra.context.fill(light);
        }, 2000);
        setTimeout(() => {
          kontra.context.clearRect(0, 0, width, height);
        }, 4000);
        setTimeout(() => {
          kontra.context.clearRect(0, 0, width, height);
          kontra.context.drawImage(IMG.nivel5, 0, 0);
          drawText('Internet ligada!', 8, centerX('Internet ligada!', 8), 120, '#35e05a');
          textBox('Obrigado por jogar!\\Jogo de Ivan Fonseca\\Adaptação Gab 3D', 6, 'white');
        }, 6000);
      }
    }

    // Move
    if (!inDialogue) {
      // Horizontal
      if (kontra.keys.pressed('left')) {
        this.virado = true;
        this.x -= playerSpeed;
        level.colliders.forEach(val => this.x += this.collidesWith(val) ? playerSpeed : 0);
      } else if (kontra.keys.pressed('right')) {
        this.virado = false;
        this.x += playerSpeed;
        level.colliders.forEach(val => this.x -= this.collidesWith(val) ? playerSpeed : 0);
      }
      // Vertical
      if (kontra.keys.pressed('up')) {
        this.y -= playerSpeed;
        level.colliders.forEach(val => this.y += this.collidesWith(val) ? playerSpeed : 0);
      } else if (kontra.keys.pressed('down')) {
        this.y += playerSpeed;
        level.colliders.forEach(val => this.y -= this.collidesWith(val) ? playerSpeed : 0);
      }
    }

    // Keep on-screen
    this.position.clamp(0, 0, width - this.width, height - this.height);

    // Collide with triggers
    for (const trigger of level.triggers) {
      if (this.collidesWith(trigger)) {
        if (trigger.enabled) {
          // Switch level
          curLvl = trigger.level;
          level = getLevel(trigger.level);
          this.position = level.player;

          if (curLvl == 5) {
            // Start fight
            timers[2] = 120;
          }
          break;
        } else {
          if (trigger.level == 5) {
            textBox('Primeiro você precisa de uma arma!', 4, 'white');
            lvl5BoxShown = true;
          }
        }
      } else if (lvl5BoxShown) {
        clearTextBox();
        lvl5BoxShown = false;
      }
    }

    // Talk to others
    if (timers[0] <= 0 && kontra.keys.pressed('z')) {
      timers[0] = 30;

      if (!inDialogue) {
        // Check for collision with characters
        playerRad.x = this.x - (charSize / 2);
        playerRad.y = this.y - (charSize / 2);
        for (const key in level.chars) {
          if (level.chars[key].sprite.collidesWith(playerRad)) {
            // Start dialogue
            inDialogue = true;
            curDialogueIndex = 0;
            curDialogue = level.chars[key].dialogue;
            curDialogueChar = key;
            // Unlock weapon
            if (key == 'orange') {
              weapon = true;
              levels[2].triggers[2].enabled = true;
            }
            textBox(curDialogue[0], 6, 'white');
            break;
          }
        }
      } else {
        clearTextBox();
        if (curDialogueIndex < curDialogue.length) {
          // Unlock area
          if (curDialogue[curDialogueIndex].indexOf('Area unlocked') >= 0) {
            const tmp = curDialogue[curDialogueIndex].split('$');
            level.triggers[tmp[1]].enabled = true;
            level.chars[curDialogueChar].dialogue.splice(curDialogueIndex, 1);
            textBox('Área liberada!', 6, '#0891db');
          } else {
            textBox(curDialogue[curDialogueIndex], 6, 'white');
          }

          curDialogueIndex++;
        } else {
          inDialogue = false;
          timers[1] = 60;
        }
      }
    }

    // Attack
    if (timers[1] <= 0 && kontra.keys.pressed('z')) {
      if (!inDialogue && weapon) {

        // Create bullets
        for (let i = 0; i < 4; i++) {
          if (Math.random() >= 0.5) {
            bullets.push(kontra.sprite({
              x: player.x,
              y: player.y,
              width: 3,
              height: 12,
              color: '#9ff6ff',
              update() {
                switch (i) {
                  case 0:
                    this.y += bulletSpeed;
                    break;
                  case 1:
                    this.y -= bulletSpeed;
                    break;
                  case 2:
                    this.x += bulletSpeed;
                    break;
                  case 3:
                    this.x -= bulletSpeed;
                    break;
                }
              }
            }));
          } else {
            bullets.push(kontra.sprite({
              x: player.x - 5,
              y: player.y - 5,
              width: 10,
              height: 10,
              color: '#9ff6ff',
              update() {
                switch (i) {
                  case 0:
                    this.y += bulletSpeed;
                    break;
                  case 1:
                    this.y -= bulletSpeed;
                    break;
                  case 2:
                    this.x += bulletSpeed;
                    break;
                  case 3:
                    this.x -= bulletSpeed;
                    break;
                }
              }
            }));
            bullets.push(kontra.sprite({
              x: player.x - 2,
              y: player.y - 2,
              width: 4,
              height: 4,
              color: '#0891db',
              update() {
                switch (i) {
                  case 0:
                    this.y += bulletSpeed;
                    break;
                  case 1:
                    this.y -= bulletSpeed;
                    break;
                  case 2:
                    this.x += bulletSpeed;
                    break;
                  case 3:
                    this.x -= bulletSpeed;
                    break;
                }
              }
            }));
          }
        }

        // Reset cooldown
        timers[1] = 20;
      }
    }
  },
});

let loop = kontra.gameLoop({
  update(dt) {
    player.update();

    // Bullets
    // Destroy when offscreen
    bullets = bullets.filter((x, i) => {
      x.update();
      if (x.x < 0 || x.x > width || x.y < 0 || x.y > height) {
        return false;
      }
      return true;
    });

    // Enemies
    enemies.map(x => x.update());

    // Update timers
    timers = timers.map(val => --val);
    // Enemies
    if (timers[2] == 0) {
      enemies.push(kontra.sprite({
        x: Math.random() >= 0.5 ? (width / 6) : (width / 6) * 5,
        y: Math.random() >= 0.5 ? (height / 6) : (height / 6) * 5,
        width: charSize - 10,
        height: charSize - 10,
        color: '#ff00f1',
        health: 2,
        figura: IMG['inimigo' + (1 + Math.floor(Math.random() * 3))],
        update() {
          if (this.health <= 0) return;
          // Move towards player
          if (this.x > player.x) this.x -= enemySpeed;
          if (this.x < player.x) this.x += enemySpeed;
          if (this.y > player.y) this.y -= enemySpeed;
          if (this.y < player.y) this.y += enemySpeed;

          // Collide with player
          if (this.collidesWith(player)) {
            health--;
            this.health = 0;
            kills++;
          }

          // Collide with bullets
          for (let i = 0; i < bullets.length; i++) {
            if (this.collidesWith(bullets[i])) {
              bullets.splice(i, 1);
              this.health--;
              if (this.health <= 0) kills++;
            }
          }
        },
        render() {
          if (this.health > 0) desenhaBoneco(this.figura, this.x - 2, this.y - 2, 24);
        },
      }));
      // Reset enemy spawn timer
      if (fight) timers[2] = (200 - (25 - kills)) - (8 * kills);
    }
  },
  render() {
    // Cenário (as casas e o roteador já estão desenhados na imagem do nível)
    kontra.context.drawImage(IMG['nivel' + curLvl], 0, 0);
    // Personagens olham para o herói
    Object.keys(level.chars).map(x => {
      const c = level.chars[x].sprite;
      desenhaBoneco(IMG[{ blue: 'azul', green: 'verde', orange: 'laranja' }[x]], c.x - 1, c.y - 2, 32, c.x > player.x);
    });
    enemies.map(x => x.render());
    player.render();
    bullets.map(x => x.render());
  }
});

loop.start();
}
