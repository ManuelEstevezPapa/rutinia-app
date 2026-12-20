// Pantalla «Rutina aprendida» · ruta #/rutina · historias de Taiga: #7, #8, #9 (tarea #48)
// Progreso del aprendizaje y horario aprendido de cada habitación en una línea de tiempo de 24 h.

import {
  aprendizaje, habitaciones, precalentamiento, formatoTemperatura, ajustes, minutosActuales, horaActual, diaSemana, hayHoraPunta,
} from '../datos.js';
import { nombreDia } from '../componentes.js';

let diaElegido = null;   // día que se muestra (null = hoy)
window.addEventListener('simulacion-reiniciada', () => { diaElegido = null; });

export const tab = 'rutina';

const INICIO = 0;         // la línea de tiempo cubre el día entero: de 00:00 a 24:00
const FIN = 24 * 60;

const aMin = (hora) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3));
const pos = (min) => `${Math.min(100, Math.max(0, ((min - INICIO) / (FIN - INICIO)) * 100))}%`;

function progreso() {
  const a = aprendizaje();
  const texto = a.aprendida
    ? 'Rutina aprendida. Se sigue ajustando sola si cambian vuestros horarios.'
    : `Con ${a.total - a.dias} ${a.total - a.dias === 1 ? 'día' : 'días'} más de datos estará completa.
       Mientras tanto, los horarios pueden ser menos precisos.`;
  return `
    <div class="tarjeta mt-24">
      <div class="tarjeta-habitacion__fila">
        <span class="subtitulo">${a.aprendida ? 'Rutina aprendida' : 'Aprendiendo vuestra rutina'}</span>
        <span class="subtitulo destacado">${a.porcentaje} %</span>
      </div>
      <div class="barra-progreso mt-16"><div class="barra-progreso__relleno" style="width:${a.porcentaje}%"></div></div>
      <p class="nota secundario mt-8">Día ${a.dias} de ${a.total}. ${texto}</p>
    </div>`;
}

function linea(h, dia) {
  const p = precalentamiento(h, dia);
  if (!p) {
    return `
      <div class="rutina-fila">
        <div class="tarjeta-habitacion__fila"><span class="subtitulo">${h.nombre}</span>
          <span class="nota secundario">Ese día no se usa</span></div>
        <div class="linea-tiempo mt-8"></div>
      </div>`;
  }
  const encendido = aMin(p.encendido);
  const listo = aMin(p.listo);
  return `
    <div class="rutina-fila">
      <div class="tarjeta-habitacion__fila">
        <span class="subtitulo">${h.nombre}</span>
        <span class="nota">Uso a las <strong>${p.uso}</strong>${p.cambiadoHoy ? ' (cambiado hoy)' : ''}</span>
      </div>
      <div class="linea-tiempo mt-8">
        <div class="linea-tiempo__calentar" tabindex="0" data-tip="Precalienta de ${p.encendido} a ${p.listo}"
             style="left:${pos(encendido)}; width:calc(${pos(listo)} - ${pos(encendido)})"></div>
        <div class="linea-tiempo__uso" tabindex="0" data-tip="Uso: ${p.uso}" style="left:${pos(aMin(p.uso))}"></div>
      </div>
      <p class="nota secundario mt-8">Se enciende a las ${p.encendido} · ${formatoTemperatura(h.confort)}</p>
    </div>`;
}

function selectorDias(dia) {
  return `
    <div class="dias mt-16">
      ${[1, 2, 3, 4, 5, 6, 0].map((d) => `
        <button class="chip ${d === dia ? 'chip--principal' : ''}" data-dia="${d}" type="button"
                aria-label="${nombreDia(d)}">${nombreDia(d).slice(0, 2)}${d === diaSemana() ? '·' : ''}</button>`).join('')}
    </div>`;
}

export function render(contenedor) {
  const ahora = minutosActuales();
  const dia = diaElegido ?? diaSemana();
  const esHoy = dia === diaSemana();
  contenedor.innerHTML = `
    <h1 class="titulo">Rutina aprendida</h1>
    <p class="texto secundario mt-8">Lo que RutinIA ha aprendido de vuestros horarios, sin que tengáis que programar nada.</p>

    ${progreso()}

    ${selectorDias(dia)}
    <p class="subtitulo mt-16">${esHoy ? `Hoy, ${nombreDia(dia)}` : nombreDia(dia).charAt(0).toUpperCase() + nombreDia(dia).slice(1)}</p>
    <div class="tarjeta mt-8">
      <div class="rutina">
        <div class="linea-tiempo__escala nota secundario">
          <span>0:00</span><span>6:00</span><span>12:00</span><span>18:00</span><span>24:00</span>
        </div>
        ${habitaciones().map((h) => linea(h, dia)).join('')}
        ${esHoy ? `<div class="rutina__ahora" tabindex="0" data-tip="Ahora: ${horaActual()}" style="left:${pos(ahora)}"></div>` : ''}
      </div>
    </div>

    <p class="nota secundario mt-8">
      <span class="leyenda leyenda--calentar"></span> Precalentando
      <span class="leyenda leyenda--uso"></span> Hora de uso
      <span class="leyenda leyenda--ahora"></span> Ahora (${horaActual()})
      · ${hayHoraPunta(dia) ? `Hora punta ${ajustes.horaPuntaInicio}–${ajustes.horaPuntaFin}` : 'Sin hora punta (fin de semana)'}
    </p>`;

  for (const boton of contenedor.querySelectorAll('[data-dia]')) {
    boton.addEventListener('click', () => {
      diaElegido = Number(boton.dataset.dia);
      render(contenedor);
    });
  }
}
