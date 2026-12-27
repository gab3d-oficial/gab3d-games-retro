const letters = {
  'A': [
    [, 1],
    [1, , 1],
    [1, , 1],
    [1, 1, 1],
    [1, , 1]
  ],
  'B': [
    [1, 1],
    [1, , 1],
    [1, 1, 1],
    [1, , 1],
    [1, 1]
  ],
  'C': [
    [1, 1, 1],
    [1],
    [1],
    [1],
    [1, 1, 1]
  ],
  'D': [
    [1, 1],
    [1, , 1],
    [1, , 1],
    [1, , 1],
    [1, 1]
  ],
  'E': [
    [1, 1, 1],
    [1],
    [1, 1, 1],
    [1],
    [1, 1, 1]
  ],
  'F': [
    [1, 1, 1],
    [1],
    [1, 1],
    [1],
    [1]
  ],
  'G': [
    [, 1, 1],
    [1],
    [1, , 1, 1],
    [1, , , 1],
    [, 1, 1]
  ],
  'H': [
    [1, , 1],
    [1, , 1],
    [1, 1, 1],
    [1, , 1],
    [1, , 1]
  ],
  'I': [
    [1, 1, 1],
    [, 1],
    [, 1],
    [, 1],
    [1, 1, 1]
  ],
  'J': [
    [1, 1, 1],
    [, , 1],
    [, , 1],
    [1, , 1],
    [1, 1, 1]
  ],
  'K': [
    [1, , , 1],
    [1, , 1],
    [1, 1],
    [1, , 1],
    [1, , , 1]
  ],
  'L': [
    [1],
    [1],
    [1],
    [1],
    [1, 1, 1]
  ],
  'M': [
    [1, 1, 1, 1, 1],
    [1, , 1, , 1],
    [1, , 1, , 1],
    [1, , , , 1],
    [1, , , , 1]
  ],
  'N': [
    [1, , , 1],
    [1, 1, , 1],
    [1, , 1, 1],
    [1, , , 1],
    [1, , , 1]
  ],
  'O': [
    [1, 1, 1],
    [1, , 1],
    [1, , 1],
    [1, , 1],
    [1, 1, 1]
  ],
  'P': [
    [1, 1, 1],
    [1, , 1],
    [1, 1, 1],
    [1],
    [1]
  ],
  'Q': [
    [0, 1, 1],
    [1, , , 1],
    [1, , , 1],
    [1, , 1, 1],
    [1, 1, 1, 1]
  ],
  'R': [
    [1, 1],
    [1, , 1],
    [1, , 1],
    [1, 1],
    [1, , 1]
  ],
  'S': [
    [1, 1, 1],
    [1],
    [1, 1, 1],
    [, , 1],
    [1, 1, 1]
  ],
  'T': [
    [1, 1, 1],
    [, 1],
    [, 1],
    [, 1],
    [, 1]
  ],
  'U': [
    [1, , 1],
    [1, , 1],
    [1, , 1],
    [1, , 1],
    [1, 1, 1]
  ],
  'V': [
    [1, , , , 1],
    [1, , , , 1],
    [, 1, , 1],
    [, 1, , 1],
    [, , 1]
  ],
  'W': [
    [1, , , , 1],
    [1, , , , 1],
    [1, , , , 1],
    [1, , 1, , 1],
    [1, 1, 1, 1, 1]
  ],
  'X': [
    [1, , , , 1],
    [, 1, , 1],
    [, , 1],
    [, 1, , 1],
    [1, , , , 1]
  ],
  'Y': [
    [1, , 1],
    [1, , 1],
    [, 1],
    [, 1],
    [, 1]
  ],
  'Z': [
    [1, 1, 1, 1, 1],
    [, , , 1],
    [, , 1],
    [, 1],
    [1, 1, 1, 1, 1]
  ],
  '0': [
    [1, 1, 1],
    [1, , 1],
    [1, , 1],
    [1, , 1],
    [1, 1, 1]
  ],
  '1': [
    [, 1],
    [, 1],
    [, 1],
    [, 1],
    [, 1]
  ],
  '2': [
    [1,1,1],
    [0,0,1],
    [1,1,1],
    [1,0,0],
    [1,1,1]
  ],
  '3':[
    [1,1,1],
    [0,0,1],
    [1,1,1],
    [0,0,1],
    [1,1,1]
  ],
  '4':[
    [1,0,1],
    [1,0,1],
    [1,1,1],
    [0,0,1],
    [0,0,1]
  ],
  '5':[
    [1,1,1],
    [1,0,0],
    [1,1,1],
    [0,0,1],
    [1,1,1]
  ],
  '6':[
    [1,1,1],
    [1,0,0],
    [1,1,1],
    [1,0,1],
    [1,1,1]
  ],
  '7':[
    [1,1,1],
    [0,0,1],
    [0,0,1],
    [0,0,1],
    [0,0,1]
  ],
  '8':[
    [1,1,1],
    [1,0,1],
    [1,1,1],
    [1,0,1],
    [1,1,1]
  ],
  '9':[
    [1,1,1],
    [1,0,1],
    [1,1,1],
    [0,0,1],
    [1,1,1]
  ],
  '?': [
    [1,1,1],
    [ , ,1],
    [1,1,1],
    [,,],
    [1,,],
  ],
  '!': [
    [,1,],
    [,1,],
    [,1,],
    [,,],
    [,1,],
  ],
  '-': [
    [,,],
    [,,],
    [1,1,1],
  ],
  '.': [
    [,,],
    [,,],
    [,,],
    [,,],
    [1,,],
  ],
  ',': [
    [,,],
    [,,],
    [,,],
    [,1,],
    [1,,],
  ],
  '^': [
    [,1,],
    [1,1,1],
    [,1,],
    [,1,],
    [,1,],
  ],
  '&': [
    [,1,],
    [,1,],
    [,1,],
    [1,1,1],
    [,1,],
  ],
  '<': [
    [,,],
    [,1,],
    [1,,],
    [,1,],
    [,,],
  ],
  '>': [
    [,,],
    [,1,],
    [,,1],
    [,1,],
    [,,],
  ],
  ':': [
    [,,],
    [,1,],
    [,,],
    [,1,],
  ],
  '/': [
    [,,],
    [,,1],
    [,1,],
    [1,,],
  ],
  '\'': [
    [1,,],
    [1,,],
  ],
  ' ': [
    [, ,],
    [, ,],
    [, ,],
    [, ,],
    [, ,]
  ],
};

const canvas = document.getElementById('text');
const context = canvas.getContext('2d');

function clearAllText() {
  context.clearRect(0, 0, canvas.width, canvas.height);
}

function clearTextBox() {
  context.clearRect(0, 325, canvas.width, 150);
}

function clearLvl5() {
  context.clearRect(0, 0, canvas.width, 50);
}

// Gab 3D: acentos do português (desenhados em meio pixel acima/abaixo da letra),
// sombra escura para ler o texto sobre o cenário e medida de largura para centralizar.
const acentos = {
  '\u0301': [[3,0],[4,0],[2,1],[3,1]],            // agudo
  '\u0300': [[1,0],[2,0],[2,1],[3,1]],            // grave
  '\u0302': [[2,0],[3,0],[1,1],[4,1]],            // circunflexo
  '\u0303': [[1,1],[2,0],[3,0],[4,1],[5,0],[0,1]],// til
};
function letrasDe(string) {
  const out = [];
  const nfd = string.toUpperCase().normalize('NFD');
  for (const ch of nfd) {
    if (acentos[ch] || ch === '\u0327') { if (out.length) out[out.length - 1].marca = ch; continue; }
    if (letters[ch]) out.push({ g: letters[ch] });
  }
  return out;
}
function textWidth(string, size) {
  let w = 0;
  for (const l of letrasDe(string)) w += size + Math.max(...l.g.map(r => r.length)) * size;
  return Math.max(0, w - size);
}
function centerX(string, size) { return Math.round((canvas.width - textWidth(string, size)) / 2); }

function drawTextRaw(string, size, xx, yy, colour) {
  context.fillStyle = colour;
  let curX = xx;
  for (const l of letrasDe(string)) {
    const letter = l.g;
    let curY = yy;
    let addX = 0;
    for (let y = 0; y < letter.length; y++) {
      const row = letter[y];
      for (let x = 0; x < row.length; x++) {
        if (row[x]) context.fillRect(curX + x * size, curY, size, size);
      }
      addX = Math.max(addX, row.length * size);
      curY += size;
    }
    if (l.marca) {
      const h = Math.max(2, Math.round(size * 0.7)), x0 = curX + Math.round((addX - 6 * h) / 2);
      const topo = yy - 2 * h - Math.max(1, Math.round(size / 4));
      if (l.marca === '\u0327') {
        context.fillRect(x0 + 2 * h, yy + 5 * size + 1, 2 * h, h);
        context.fillRect(x0 + 3 * h, yy + 5 * size + 1 + h, h, h);
      } else {
        for (const [px, py] of acentos[l.marca]) context.fillRect(x0 + px * h, topo + py * h, h, h);
      }
    }
    curX += size + addX;
  }
}

function drawText(string, size, xx, yy, colour) {
  const sombra = Math.max(2, Math.round(size / 2));
  drawTextRaw(string, size, xx + sombra, yy + sombra, 'rgba(0,0,0,0.75)');
  drawTextRaw(string, size, xx, yy, colour);
}

function textBox(text, size, colour) {
  // Two lines
  text = text.split('\\');

  // Box
  context.strokeStyle = 'white';
  context.fillStyle = 'black';
  context.lineWidth = 4;
  context.beginPath();
  context.rect(25, 350, 590, 100);
  context.stroke();
  context.fill();

  // Lines
  drawText(text[0], 4, 35, 360, colour);
  drawText(text[1] || '', 4, 35, 390, colour);
  drawText(text[2] || '', 4, 35, 420, colour);
}
