// Pantalla «Inicio» · ruta #/inicio · historias de Taiga: #4, #10, #11
// Estado de la casa: una tarjeta por habitación con su ocupación y temperatura.

import {
  habitaciones, alternarOcupacion, temperaturaExterior, formatoTemperatura, objetivo,
  casaVacia, TEMPERATURA_AHORRO, horaActual, adelantarReloj, precalentamiento, precalentando,
} from '../datos.js';

const MINUTOS_ADELANTAR = 15;

export const tab = 'inicio';

function cabecera() {
  const dia = new Intl.DateTimeFormat('es-ES', { weekday: 'long' }).format(new Date());
  return `
    <h1 class="titulo">RutinIA</h1>
    <div class="tarjeta-habitacion__fila mt-8">
      <p class="texto secundario">
        ${dia.charAt(0).toUpperCase() + dia.slice(1)}, ${horaActual()} · Exterior ${formatoTemperatura(temperaturaExterior())}
      </p>
      <button class="chip" id="adelantar" type="button">+${MINUTOS_ADELANTAR} min</button>
    </div>`;
}

function avisoEstado() {
  const calentando = habitaciones().filter(precalentando);
  if (casaVacia() && calentando.length) {
    const h = calentando[0];
    return `
      <div class="aviso mt-24">
        <p class="subtitulo">Casa vacía · precalentando ${h.nombre.toLowerCase()}</p>
        <p class="nota secundario mt-8">Estará a ${formatoTemperatura(h.confort)} a las ${h.horaUso}, cuando
          soléis llegar. El resto de la casa sigue en ahorro.</p>
      </div>`;
  }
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

function notaPrecalentamiento(h) {
  const p = precalentamiento(h);
  if (!p || p.fase === 'terminado') return 'Sin más encendidos previstos hoy';
  if (h.ocupada) return `Uso habitual: ${p.uso}`;
  if (p.fase === 'activo') return `<span class="destacado">Precalentando para las ${p.uso}</span>`;
  return `Encendido previsto: ${p.encendido} (para las ${p.uso})`;
}

function tarjeta(h) {
  const nota = notaPrecalentamiento(h);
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

  // Simulación: adelantar el reloj para ver el precalentamiento sin esperar
  contenedor.querySelector('#adelantar').addEventListener('click', () => adelantarReloj(MINUTOS_ADELANTAR));

  // Botón de simulación: cambia la ocupación sin abrir el detalle de la habitación
  for (const boton of contenedor.querySelectorAll('[data-ocupacion]')) {
    boton.addEventListener('click', (evento) => {
      evento.preventDefault();
      alternarOcupacion(boton.dataset.ocupacion);
    });
  }
}
