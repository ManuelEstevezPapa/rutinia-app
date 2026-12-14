// Pantalla «Detalle de habitación» · ruta #/habitacion/<id> · historias de Taiga: #12, #13, #14, #15, #19
// Temperatura actual y temperatura de confort ajustable con los botones − y +.

import {
  habitacion, cambiarConfort, objetivo, formatoTemperatura, CONFORT_MIN, CONFORT_MAX,
} from '../datos.js';

export const tab = 'inicio';

const PASO_CONFORT = 0.5;

export function render(contenedor, [id]) {
  const h = habitacion(id);
  if (!h) {
    contenedor.innerHTML = `
      <h1 class="titulo">Habitación no encontrada</h1>
      <a class="boton mt-24" href="#/inicio">Volver a Inicio</a>`;
    return;
  }

  contenedor.innerHTML = `
    <a class="titulo enlace-volver" href="#/inicio">← ${h.nombre}</a>
    <p class="texto secundario mt-8">
      <span class="punto ${h.ocupada ? 'punto--ocupada' : ''}"></span>
      Ahora · ${h.ocupada ? 'ocupada' : 'vacía'}
    </p>

    <p class="temperatura-grande mt-24">${formatoTemperatura(h.temperatura)}</p>

    <div class="tarjeta fila-confort mt-24">
      <span class="texto">Temperatura de confort</span>
      <div class="selector">
        <button class="selector__boton" data-confort="-1" type="button"
                aria-label="Bajar temperatura de confort" ${h.confort <= CONFORT_MIN ? 'disabled' : ''}>−</button>
        <span class="subtitulo selector__valor">${formatoTemperatura(h.confort)}</span>
        <button class="selector__boton" data-confort="1" type="button"
                aria-label="Subir temperatura de confort" ${h.confort >= CONFORT_MAX ? 'disabled' : ''}>+</button>
      </div>
    </div>
    <p class="nota secundario mt-8">
      ${h.ocupada
        ? 'Está ocupada: la calefacción la lleva a su temperatura de confort.'
        : `Está vacía: la calefacción la mantiene a ${formatoTemperatura(objetivo(h))}.
           Cuando haya alguien, usará la temperatura de confort.`}
    </p>`;

  for (const boton of contenedor.querySelectorAll('[data-confort]')) {
    boton.addEventListener('click', () => cambiarConfort(h.id, Number(boton.dataset.confort) * PASO_CONFORT));
  }
}
