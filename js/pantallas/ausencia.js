// Pantalla «Aviso de ausencia» · ruta #/ausencia · historias de Taiga: #16, #17
// Se abre desde la notificación cuando nadie vuelve a su hora (o desde Inicio).
// La familia indica a qué hora vuelve hoy o que hoy no vuelve.

import {
  avisoAusencia, estadoAusencia, indicarHoraVuelta, noVolvemosHoy, marcarAvisoVisto,
  horaActual, ajustes, formatoTemperatura,
} from '../datos.js';
import { navegar } from '../app.js';

export const tab = null;          // sin barra inferior
export const refrescar = false;   // tiene un formulario: no repintar sola

/** "17:30" + 60 -> "18:30" */
function sumar(hora, minutos) {
  const [h, m] = hora.split(':').map(Number);
  const t = (h * 60 + m + minutos) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

export function render(contenedor) {
  const aviso = avisoAusencia();
  const { vuelta } = estadoAusencia();
  marcarAvisoVisto();

  const ahora = horaActual();
  const propuesta = vuelta ?? sumar(ahora, 60 - (Number(ahora.slice(3)) % 15));   // próxima hora "redonda"

  const intro = aviso
    ? `<div class="aviso aviso--alerta mt-24">
         <p class="subtitulo">¿Volvéis más tarde?</p>
         <p class="nota mt-8">Soléis llegar a las ${aviso.hora} y todavía no hay nadie en casa. Para no calentar
           una casa vacía, la calefacción ha vuelto al modo ahorro (${formatoTemperatura(ajustes.temperaturaAhorro)}).</p>
       </div>`
    : `<p class="texto secundario mt-8">Si hoy volvéis a otra hora, indicadla y RutinIA precalentará la casa para entonces.</p>`;

  contenedor.innerHTML = `
    <a class="titulo enlace-volver" href="#/inicio">← Hora de vuelta</a>
    ${intro}

    <div class="tarjeta mt-24">
      <label class="subtitulo" for="vuelta">¿A qué hora volvéis?</label>
      <input id="vuelta" class="campo mt-16" type="time" value="${propuesta}">
      <p class="nota alerta mt-8" id="error" hidden>Esa hora ya ha pasado.</p>
      <p class="nota secundario mt-8">Solo cambia hoy: mañana se sigue la rutina habitual.</p>
      <button class="boton mt-16" id="guardar" type="button">Guardar hora de vuelta</button>
    </div>

    <button class="boton boton--secundario mt-16" id="no-hoy" type="button">Hoy no volvemos</button>
    <p class="nota secundario mt-16">Si alguien llega antes, el sensor lo detectará y la casa volverá a la rutina.</p>`;

  contenedor.querySelector('#guardar').addEventListener('click', () => {
    const hora = contenedor.querySelector('#vuelta').value;
    if (!hora || hora <= horaActual()) {
      contenedor.querySelector('#error').hidden = false;
      return;
    }
    indicarHoraVuelta(hora);
    navegar('/inicio');
  });
  contenedor.querySelector('#no-hoy').addEventListener('click', () => {
    noVolvemosHoy();
    navegar('/inicio');
  });
}
