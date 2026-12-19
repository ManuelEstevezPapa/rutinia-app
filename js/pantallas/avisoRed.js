// Pantalla «Aviso de la red» · ruta #/aviso-red · historias de Taiga: #27 (tareas #28, #29, #50, #51)
// Explica la petición de la compañía eléctrica y permite aceptarla o rechazarla.

import { peticionRed, responderPeticionRed } from '../datos.js';
import { navegar } from '../app.js';

export const tab = 'inicio';

export function render(contenedor) {
  const r = peticionRed();
  if (!r) {
    contenedor.innerHTML = `
      <a class="titulo enlace-volver" href="#/inicio">← Aviso de la red</a>
      <p class="texto secundario mt-16">No hay ninguna petición de la red.</p>`;
    return;
  }
  const estado = {
    pendiente: 'Pendiente de respuesta',
    aceptada: `Aceptada: encendido retrasado hasta las ${r.hasta}`,
    rechazada: 'Rechazada: la calefacción sigue su horario',
    caducada: 'Caducada: no se respondió a tiempo',
  }[r.estado];

  contenedor.innerHTML = `
    <a class="titulo enlace-volver" href="#/inicio">← Aviso de la red</a>
    <div class="aviso mt-24">
      <p class="subtitulo">La red pide retrasar ${r.minutos} min</p>
      <p class="nota secundario mt-8">En momentos de mucha demanda, la compañía eléctrica pide a algunos hogares
        que retrasen un poco el consumo. Si aceptas, RutinIA espera ${r.minutos} minutos antes de encender la
        calefacción. Las habitaciones ocupadas no se ven afectadas.</p>
    </div>
    <p class="nota secundario mt-16">Estado: <strong>${estado}</strong></p>
    ${r.estado === 'pendiente' ? `
      <button class="boton mt-16" data-red="si" type="button">Aceptar</button>
      <button class="boton boton--secundario mt-16" data-red="no" type="button">Ahora no</button>` : ''}`;

  for (const b of contenedor.querySelectorAll('[data-red]')) {
    b.addEventListener('click', () => { responderPeticionRed(b.dataset.red === 'si'); navegar('/inicio'); });
  }
}
