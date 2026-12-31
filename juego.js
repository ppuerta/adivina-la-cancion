'use strict';
const $ = id => document.getElementById(id);
const COLOR = { 1940: '#aeb9c9', 1950: '#d9b48f', 1960: '#f4a259', 1970: '#f2c14e', 1980: '#ff6fa3', 1990: '#4cc9b0', 2000: '#5fb0ff', 2010: '#a78bfa', 2020: '#ff7a5c' };
const PLAY = 'M40 30l32 20-32 20z', PAUSA = 'M34 30h11v40H34zM55 30h11v40H55z';

let indice = [], lista, canciones = {};          // canciones: id de YouTube -> canción
let partida = { orden: [], pos: 0, vista: false, fuera: [] };
let yt, listo = false, sonando = false, sono = false, cargada = '', fuente = null, espera;
let malas = [];                                 // vídeos que YouTube no deja poner en este dispositivo

/* ---------- memoria del navegador ---------- */
const leer = (k, x) => { try { return JSON.parse(localStorage[k]) ?? x; } catch { return x; } };
const guardar = (k, v) => { try { localStorage[k] = JSON.stringify(v); } catch { /* sin memoria se juega igual */ } };

/* ---------- partida ---------- */
const decada = c => Math.floor(c.anio / 10) * 10;
const actual = () => canciones[partida.orden[partida.pos]];
const barajar = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fuentes = c => Object.entries({ [c.youtube]: c.inicio, ...c.otros }).map(([id, inicio]) => ({ id, inicio })).filter(f => !malas.includes(f.id));
const elegibles = fuera => Object.values(canciones).filter(c => !fuera.includes(decada(c)) && fuentes(c).length).map(c => c.youtube);

function nueva() {
  partida = { ...partida, orden: barajar(elegibles(partida.fuera)), pos: 0, vista: false };
}

async function abrirLista(id) {
  lista = indice.find(l => l.id === id) || indice[0];
  const datos = await pedir('listas/' + lista.archivo);
  canciones = Object.fromEntries(datos.canciones.map(c => [c.youtube, c]));
  partida = leer('partida:' + lista.id, { orden: [], pos: 0, vista: false, fuera: [] });
  // Si la lista ha cambiado desde la última vez: fuera las que ya no están y las nuevas, al final.
  const antes = partida.orden[partida.pos], vale = new Set(elegibles(partida.fuera));
  const orden = partida.orden.filter(y => vale.has(y));
  if (orden.length) {
    const nuevas = barajar([...vale].filter(y => !orden.includes(y)));
    partida.pos = Math.max(0, orden.indexOf(antes));
    if (orden[partida.pos] !== antes) partida.vista = false;
    partida.orden = [...orden, ...nuevas];
  } else { partida.fuera = []; nueva(); }
  $('lista').value = lista.id;
  guardar('lista', lista.id);
  pintar();
}

async function pedir(ruta) {
  const r = await fetch(ruta, { cache: 'no-cache' });
  if (!r.ok) throw new Error(ruta + ': ' + r.status);
  return r.json();
}

/* ---------- pantalla ---------- */
function pintar() {
  const c = actual(), v = partida.vista, ultima = partida.pos === partida.orden.length - 1;
  $('cuenta').textContent = `${partida.pos + 1} de ${partida.orden.length}`;
  $('tapa').hidden = v;
  $('respuesta').hidden = !v;
  $('video').inert = !v;
  $('artista').textContent = v ? c.artista : '';
  $('anio').textContent = v ? c.anio : '';
  $('titulo').textContent = v ? c.titulo : '';
  document.body.classList.toggle('revelada', v);
  document.body.style.setProperty('--fondo', v ? COLOR[decada(c)] : '#15131f');
  $('revelar').textContent = v ? 'Ocultar' : 'Revelar';
  $('revelar').className = v ? '' : 'lleno';
  $('siguiente').className = v ? 'lleno' : '';
  $('siguiente').textContent = ultima ? 'Volver a barajar' : 'Siguiente';
  $('anterior').disabled = !partida.pos;
  const hay = [...new Set(Object.values(canciones).map(decada))].sort();
  $('decadas').innerHTML = hay.map(d => { const si = !partida.fuera.includes(d); return `<button data-d="${d}" aria-pressed="${si}" class="${si ? 'lleno' : ''}">${d < 2000 ? 'Años ' + (d % 100) : d}</button>`; }).join('');
  guardar('partida:' + lista.id, partida);
  preparar();
}

function boton() {
  $('icono').setAttribute('d', sonando ? PAUSA : PLAY);
  $('play').setAttribute('aria-label', sonando ? 'Pausar' : 'Escuchar');
}
const aviso = t => { $('aviso').textContent = t; };

/* ---------- música (reproductor de YouTube) ---------- */
const duracion = () => +$('duracion').value;

function preparar() {
  const c = actual();
  if (!listo || !c || cargada === c.youtube) return;
  cargada = c.youtube;
  fuente = fuentes(c)[0];
  sonando = sono = false; clearTimeout(espera);
  $('progreso').style.strokeDasharray = '0 100';
  yt.cueVideoById({ videoId: fuente.id, startSeconds: fuente.inicio });
  $('play').disabled = false;
  aviso('Pulsa para escuchar');
  boton();
}

function pulsar() {
  if (sonando && sono) { yt.pauseVideo(); return; }
  esperar();
  yt.playVideo();
}

function esperar() {
  aviso('');
  clearTimeout(espera);
  espera = setTimeout(() => { if (!sono) aviso('¿No suena? Pulsa otra vez, o pasa a la siguiente.'); }, 5000);
}

function alCambiar(e) {
  sonando = e.data === 1 || e.data === 3;
  if (e.data === 1) { sono = true; clearTimeout(espera); aviso(''); }
  boton();
}

// Si YouTube no deja poner un vídeo, se prueba otro de la misma canción; si no queda ninguno, se cambia de canción.
function alFallar(e) {
  const c = actual();
  if (!c || !fuente || malas.includes(fuente.id)) return;
  malas.push(fuente.id);
  if ([100, 101, 150].includes(e.data)) guardar('malas', [...leer('malas', []), fuente.id]);
  sonando = sono = false; boton();
  fuente = fuentes(c)[0];
  if (!fuente) {
    if (partida.vista) return;
    partida.orden.splice(partida.pos, 1);
    if (partida.pos >= partida.orden.length) nueva();
    if (!partida.orden.length) { $('play').disabled = true; clearTimeout(espera); aviso('YouTube no deja poner estas canciones aquí.'); return; }
    pintar();
  }
  esperar();
  yt.loadVideoById({ videoId: fuente.id, startSeconds: fuente.inicio });
}

// Corta el trozo al llegar a su duración; tras revelar, la canción puede seguir sonando.
setInterval(() => {
  if (!fuente || !sonando || partida.vista || !duracion()) return;
  const va = yt.getCurrentTime() - fuente.inicio;
  $('progreso').style.strokeDasharray = `${Math.min(100, Math.max(0, va / duracion() * 100))} 100`;
  if (va >= duracion()) {
    yt.pauseVideo();
    yt.seekTo(fuente.inicio, true);
    $('progreso').style.strokeDasharray = '0 100';
    aviso('Pulsa para volver a escucharla');
  }
}, 200);

window.onYouTubeIframeAPIReady = () => {
  yt = new YT.Player('reproductor', {
    width: '100%', height: '100%',
    playerVars: { playsinline: 1, rel: 0 },
    events: {
      onReady() { listo = true; preparar(); },
      onStateChange: alCambiar,
      onError: alFallar,
      onAutoplayBlocked() { sonando = false; boton(); aviso('Pulsa otra vez para que suene.'); }
    }
  });
};

/* ---------- botones ---------- */
const revelar = () => { partida.vista = !partida.vista; if (!partida.vista && sonando) yt.pauseVideo(); pintar(); };
const siguiente = () => { if (partida.pos === partida.orden.length - 1) nueva(); else { partida.pos++; partida.vista = false; } pintar(); };
const anterior = () => { if (partida.pos) { partida.pos--; partida.vista = false; pintar(); } };

$('play').onclick = pulsar;
$('revelar').onclick = revelar;
$('siguiente').onclick = siguiente;
$('anterior').onclick = anterior;
$('barajar').onclick = () => { malas = []; guardar('malas', malas); nueva(); pintar(); };
$('lista').onchange = e => abrirLista(e.target.value).catch(error);
$('duracion').onchange = () => guardar('duracion', duracion());
$('decadas').onclick = e => {
  const d = +e.target.dataset.d;
  if (!d) return;
  const fuera = partida.fuera.includes(d) ? partida.fuera.filter(x => x !== d) : [...partida.fuera, d];
  if (!elegibles(fuera).length) return;
  partida.fuera = fuera; nueva(); pintar();
  $('decadas').querySelector(`[data-d="${d}"]`).focus();
};
addEventListener('keydown', e => {
  if (e.target.closest('button,select,summary,a')) return;
  if (e.key === ' ') { e.preventDefault(); if (!$('play').disabled && !partida.vista) pulsar(); }
  else if (e.key === 'Enter') revelar();
  else if (e.key === 'ArrowRight') siguiente();
  else if (e.key === 'ArrowLeft') anterior();
});

const error = e => { console.error(e); aviso('No se ha podido cargar la lista. Recarga la página.'); };

(async () => {
  $('duracion').value = String(leer('duracion', 30));
  malas = leer('malas', []);
  indice = await pedir('listas/indice.json');
  $('lista').innerHTML = '';
  for (const l of indice) $('lista').add(new Option(l.nombre, l.id));
  await abrirLista(leer('lista', indice[0].id));
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => aviso('No hay conexión con YouTube.');
  document.head.append(s);
})().catch(error);
