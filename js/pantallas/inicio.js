// Pantalla «Inicio» · ruta #/inicio · historias de Taiga: #4, #10, #11
// Estado de la casa: una tarjeta por habitación con su ocupación y temperatura.

import {
  habitaciones, alternarOcupacion, temperaturaExterior, formatoTemperatura, objetivo,
  casaVacia, TEMPERATURA_AHORRO,
} from '../datos.js';

export const tab = 'inicio';

function cabecera() {
  const ahora = new Intl.DateTimeFormat('es-ES', { weekday: 'long', hour: '2-digit', minute: '2-digit' })
    .format(new Date());
  const dia = ahora.charAt(0).toUpperCase() + ahora.slice(1);
  return `
    <h1 class="titulo">RutinIA</h1>
    <p class="texto secundario mt-8">${dia} · Exterior ${temperaturaExterior()} °C</p>`;
}

function avisoEstado() {
  if (casaVacia()) {
    return `
      <div class="aviso mt-24">
        <p class="subtitulo">Casa vacía · calefacción en modo ahorro</p>
        <p class="nota secundario mt-8">Todas las habitaciones bajan a ${formatoTemperatura(TEMPERATURA_AHORRO)}
          hasta que vuelva alguien.</p>
      </div>`;
  }
  const ocupadas = habitaciones().filter((h) => h.ocupada).length;
  return `
    <div class="aviso aviso--neutro mt-24">
      <p class="subtitulo">Hay alguien en casa</p>
      <p class="nota secundario mt-8">${ocupadas} ${ocupadas === 1 ? 'habitación ocupada' : 'habitaciones ocupadas'}
        a temperatura de confort.</p>
    </div>`;
}

function tarjeta(h) {
  const nota = h.proximoEncendido
    ? `Próximo encendido: ${h.proximoEncendido}`
    : 'Sin encendidos previstos hoy';
  return `
    <a class="tarjeta tarjeta-habitacion" href="#/habitacion/${h.id}">
      <div class="tarjeta-habitacion__fila">
        <span class="subtitulo">${h.nombre}</span>
        <span class="titulo">${formatoTemperatura(h.temperatura)}</span>
      </div>
      <div class="tarjeta-habitacion__fila mt-8">
        <span class="nota secundario">
          <span class="punto ${h.ocupada ? 'punto--ocupada' : ''}"></span>
          ${h.ocupada ? 'Ocupada' : 'Vacía'}
        </span>
        <button class="chip" data-ocupacion="${h.id}" type="button">
          ${h.ocupada ? 'Simular salida' : 'Simular entrada'}
        </button>
      </div>
      <p class="nota secundario mt-8">Objetivo: ${formatoTemperatura(objetivo(h))} · ${nota}</p>
    </a>`;
}

export function render(contenedor) {
  contenedor.innerHTML = `
    ${cabecera()}
    ${avisoEstado()}
    <section class="pila mt-16">
      ${habitaciones().map(tarjeta).join('')}
    </section>`;

  // Botón de simulación: cambia la ocupación sin abrir el detalle de la habitación
  for (const boton of contenedor.querySelectorAll('[data-ocupacion]')) {
    boton.addEventListener('click', (evento) => {
      evento.preventDefault();
      alternarOcupacion(boton.dataset.ocupacion);
    });
  }
}
