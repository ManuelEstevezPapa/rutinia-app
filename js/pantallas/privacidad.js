// Pantalla «Privacidad» · ruta #/privacidad · historias de Taiga: #6 (tareas #42, #43)
// Lista de los datos que RutinIA guarda en el miniservidor de casa, con opción de borrarlos.

import { registro, borrarDato, borrarTodosLosDatos } from '../datos.js';
import { nombreDia } from '../componentes.js';

export const tab = 'privacidad';

const ETIQUETA = {
  presencia: 'Presencia',
  temperatura: 'Temperatura',
  ajuste: 'Ajuste',
  ausencia: 'Ausencia',
  red: 'Red eléctrica',
};

let confirmarTodo = false;   // «Borrar todo» pide una segunda pulsación

function fila(d) {
  return `
    <div class="fila-dato">
      <span class="nota secundario fila-dato__hora">${nombreDia(d.dia).slice(0, 3)} ${d.diaMes}<br>${d.hora}</span>
      <span class="fila-dato__texto">
        <span class="nota secundario">${ETIQUETA[d.tipo] ?? d.tipo}</span><br>
        <span class="texto">${d.texto}</span>
      </span>
      <button class="chip" data-borrar="${d.id}" type="button" aria-label="Borrar este dato">Borrar</button>
    </div>`;
}

export function render(contenedor) {
  const datos = registro();

  contenedor.innerHTML = `
    <h1 class="titulo">Privacidad</h1>

    <div class="aviso mt-24">
      <p class="subtitulo">Tus datos no salen de casa</p>
      <p class="nota secundario mt-8">El sensor es un radar: no graba imágenes ni sonido. Todo se guarda y se
        procesa en el miniservidor de tu casa. Puedes ver y borrar cualquier dato.</p>
    </div>

    <div class="tarjeta-habitacion__fila mt-24">
      <p class="subtitulo">Datos guardados</p>
      <span class="nota secundario">${datos.length} ${datos.length === 1 ? 'registro' : 'registros'}</span>
    </div>

    <div class="tarjeta mt-8">
      ${datos.length
        ? datos.map(fila).join('')
        : '<p class="nota secundario">No hay ningún dato guardado.</p>'}
    </div>

    ${datos.length ? `
      <button class="boton boton--peligro mt-16" id="borrar-todo" type="button">
        ${confirmarTodo ? '¿Seguro? Pulsa otra vez para borrarlo todo' : 'Borrar todos los datos'}
      </button>` : ''}`;

  for (const boton of contenedor.querySelectorAll('[data-borrar]')) {
    boton.addEventListener('click', () => borrarDato(Number(boton.dataset.borrar)));
  }
  contenedor.querySelector('#borrar-todo')?.addEventListener('click', () => {
    if (confirmarTodo) {
      confirmarTodo = false;
      borrarTodosLosDatos();
    } else {
      confirmarTodo = true;
      render(contenedor);
      setTimeout(() => { confirmarTodo = false; }, 5000);
    }
  });
}
