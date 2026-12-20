// =========================================================
// cartucho.js — só joga quem tem a fita Gab 3D (MODO FITA)
//
// Cada fita tem um código único no link da tag NFC:
//   https://gab3dgames.com.br/#/c/K7QX9M2PAB
// O site guarda só o "hash" (impressão digital) de cada código em
// cartuchos.json, então ninguém descobre ou inventa códigos.
//
// Funciona como cartucho de verdade: só o ÚLTIMO celular em que a
// fita foi encostada pode jogar. Se a fita for encostada em outro
// aparelho, este fica bloqueado até a fita ser encostada aqui de novo.
// =========================================================

const ARQUIVO = 'cartuchos.json';
const CHAVE = 'gab3d.cartucho';
let dados = null;

async function carregar() {
  if (dados) return dados;
  const resp = await fetch(ARQUIVO, { cache: 'no-cache' });
  if (!resp.ok) throw new Error('cartuchos.json não encontrado');
  dados = await resp.json();
  return dados;
}

export function normaliza(codigo) {
  return String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

async function sha256(texto) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

/** O site exige cartucho? (pode desligar em cartuchos.json: "exigirCartucho": false) */
export async function exigeCartucho() {
  try { return (await carregar()).exigirCartucho !== false; }
  catch (_) { return false; }   // sem arquivo de cartuchos, o site fica aberto
}

/** Confere um código. Devolve { codigo, numero } ou null. */
export async function validar(codigo) {
  const c = normaliza(codigo);
  if (c.length < 6 || !(window.crypto && crypto.subtle)) return null;
  const d = await carregar();
  const numero = d.cartuchos[await sha256(d.sal + c)];
  return typeof numero ==='number' ? { codigo: c, numero } : null;
}

/** Identificação aleatória deste aparelho (não tem nenhum dado pessoal). */
function aparelhoId() {
  const gera = () => (crypto.randomUUID ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, '0')).join(''));
  try {
    let id = localStorage.getItem('gab3d.aparelho');
    if (!id) { id = gera(); localStorage.setItem('gab3d.aparelho', id); }
    return id;
  } catch (_) { return gera(); }
}

async function chamarServidor(rota, cart) {
  const d = await carregar();
  if (!d.api) return { ok: true, semServidor: true };
  const ctrl = window.AbortController ? new AbortController() : null;
  const t = ctrl ? setTimeout(() => ctrl.abort(), 5000) : 0;   // sem resposta em 5 s: libera
  try {
    const resp = await fetch(d.api.replace(/\/$/, '') + rota, {
      method: 'POST',
      signal: ctrl ? ctrl.signal : undefined,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigo: cart.codigo, aparelho: aparelhoId() })
    });
    const r = await resp.json();
    if (r && r.ok === false && ['bloqueada', 'invalida', 'outro', 'inserir'].includes(r.motivo)) return r;
    return { ok: true, ...r };
  } catch (_) {
    return { ok: true, foraDoAr: true };   // servidor fora do ar: o cliente não é punido
  } finally {
    clearTimeout(t);
  }
}

/** Fita ENCOSTADA neste celular: ele vira o dono e os outros aparelhos são desconectados. */
export function ativarNoServidor(cart) { return chamarServidor('/ativar', cart); }

/** Este celular ainda é o dono da fita? { ok: true } ou { ok: false, motivo: 'outro' | 'inserir' | 'bloqueada' } */
export function verificarNoServidor(cart) { return chamarServidor('/verificar', cart); }

export function salvar(cart) {
  try { localStorage.setItem(CHAVE, JSON.stringify({ codigo: cart.codigo, numero: cart.numero, em: Date.now() })); } catch (_) {}
}

export function esquecer() {
  try { localStorage.removeItem(CHAVE); } catch (_) {}
}

/** Código salvo neste celular (sem consultar o servidor). */
export function salvo() {
  try { const s = JSON.parse(localStorage.getItem(CHAVE) || 'null'); return s && s.codigo ? s : null; }
  catch (_) { return null; }
}

/**
 * Cartucho conectado neste celular. Confere no servidor se este aparelho
 * ainda é o dono da fita. Devolve { codigo, numero }, null, ou { erro, numero }.
 */
export async function conectado() {
  const s = salvo();
  if (!s) return null;
  const ok = await validar(s.codigo).catch(() => null);
  if (!ok) { esquecer(); return null; }
  const srv = await verificarNoServidor(ok);
  if (!srv.ok) {
    if (srv.motivo === 'invalida') esquecer();
    return { erro: srv.motivo, numero: ok.numero };
  }
  return ok;
}

export function numeroFormatado(n) {
  return String(n).padStart(3, '0');
}
