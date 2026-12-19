// =====================================================================
// RutinIA · Notificaciones de la app
// Simula la notificación del móvil: aparece arriba, sobre cualquier pantalla,
// cuando datos.js lanza un aviso de ausencia (#44). Está fuera de #pantalla.
// =====================================================================

import { avisoAusencia, marcarAvisoVisto } from './datos.js';

const notificacion = document.createElement('div');
notificacion.className = 'notificacion';
notificacion.setAttribute('role', 'alert');
notificacion.hidden = true;
document.getElementById('app').append(notificacion);

let mostrada = null;   // clave del aviso que se está mostrando, para no repintar en cada minuto

function actualizar() {
  const aviso = avisoAusencia();
  const visible = aviso && !aviso.visto && location.hash !== '#/ausencia';
  notificacion.hidden = !visible;
  if (!visible) { mostrada = null; return; }

  const clave = `${aviso.habitacion}@${aviso.hora}`;
  if (clave === mostrada) return;
  mostrada = clave;

  notificacion.innerHTML = `
    <p class="nota secundario">RutinIA · ahora</p>
    <p class="subtitulo mt-8">¿Volvéis más tarde?</p>
    <p class="nota mt-8">Soléis llegar a las ${aviso.hora} y no hay nadie en casa. La calefacción ha vuelto al modo ahorro.</p>
    <div class="notificacion__botones mt-16">
      <a class="chip chip--principal" href="#/ausencia">Indicar hora de vuelta</a>
      <button class="chip" type="button" data-cerrar>Cerrar</button>
    </div>`;
  notificacion.querySelector('[data-cerrar]').addEventListener('click', () => marcarAvisoVisto());
}

window.addEventListener('datos-actualizados', actualizar);
window.addEventListener('hashchange', actualizar);
