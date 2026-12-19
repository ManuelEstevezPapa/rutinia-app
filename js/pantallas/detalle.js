// Pantalla «Detalle de habitación» · ruta #/habitacion/<id> · historias de Taiga: #11, #13, #14, #15, #19
// Temperatura actual, temperatura de confort ajustable con − y +, botón «Calentar ahora»
// y tarjeta «¿Por qué se encenderá?» que explica la decisión de la calefacción.

import {
  habitacion, cambiarConfort, objetivo, formatoTemperatura, CONFORT_MIN, CONFORT_MAX, precalentamiento,
  calentarAhora, dejarDeCalentar, finCalentarAhora, ajustes, casaVacia, estadoAusencia, minutosPorFrio, hayHoraPunta,
} from '../datos.js';
import { etiquetaCalefaccion } from '../componentes.js';

export const tab = 'inicio';

const PASO_CONFORT = 0.5;

/** Frase corta bajo la temperatura de confort: qué está haciendo ahora la calefacción. */
function explicacion(h) {
  if (h.ocupada) return 'Está ocupada: la calefacción la lleva a su temperatura de confort.';
  if (h.manual > 0) return `La has encendido a mano: se mantiene a ${formatoTemperatura(h.confort)} hasta las ${finCalentarAhora(h)}.`;
  const p = precalentamiento(h);
  if (p?.fase === 'activo') {
    return `Se está precalentando: ${p.cambiadoHoy ? 'habéis indicado que volvéis' : 'soléis usarla'} a las ${p.uso}
      y estará a ${formatoTemperatura(h.confort)} para entonces.`;
  }
  return `Está vacía: la calefacción la mantiene a ${formatoTemperatura(objetivo(h))}.`;
}

/** Botón «Calentar ahora» o «Dejar de calentar». */
function botonCalentar(h) {
  if (h.ocupada || precalentamiento(h)?.fase === 'activo') return '';   // ya se está calentando sola
  if (h.manual > 0) {
    return `<button class="boton boton--secundario mt-16" data-accion="dejar" type="button">
              Dejar de calentar · hasta las ${finCalentarAhora(h)}</button>`;
  }
  return `<button class="boton mt-16" data-accion="calentar" type="button">
            Calentar ahora (${ajustes.duracionCalentarAhora} min)</button>`;
}

/** Tarjeta «¿Por qué se encenderá?»: los datos en los que se basa la decisión. */
function porQue(h) {
  const p = precalentamiento(h);
  let titulo;
  let motivos;

  if (h.ocupada) {
    titulo = '¿Por qué está encendida?';
    motivos = ['El sensor detecta a alguien en la habitación.'];
  } else if (h.manual > 0) {
    titulo = '¿Por qué está encendida?';
    motivos = [`Has pulsado «Calentar ahora». Termina a las ${finCalentarAhora(h)}.`];
  } else if (p?.fase === 'pausado') {
    const a = estadoAusencia();
    titulo = '¿Por qué no se enciende?';
    motivos = [p.porRed
      ? 'Has aceptado la petición de la red: el encendido se retrasa para ayudar cuando hay mucha demanda.'
      : a.modoAusencia
      ? 'Habéis indicado que hoy no volvéis. Se encenderá cuando el sensor detecte a alguien.'
      : `Nadie ha vuelto a la hora habitual (${a.aviso?.hora}). Está en pausa hasta que indiquéis
         <a class="destacado" href="#/ausencia">a qué hora volvéis</a> o llegue alguien.`];
  } else if (!p || p.fase === 'terminado') {
    titulo = '¿Por qué no se encenderá?';
    motivos = [
      p ? `Su hora de uso habitual (${p.uso}) ya pasó hoy.` : 'Según la rutina aprendida, hoy no se suele usar.',
      `Se mantiene a ${formatoTemperatura(objetivo(h))} porque ${casaVacia() ? 'no hay nadie en casa' : 'hay gente en otras habitaciones'}.`,
    ];
  } else {
    titulo = p.fase === 'activo' ? '¿Por qué está encendida?' : '¿Por qué se encenderá?';
    const punta = `${ajustes.horaPuntaInicio}–${ajustes.horaPuntaFin}`;
    motivos = [
      p.cambiadoHoy
        ? `Hoy habéis indicado que volvéis a las <strong>${p.uso}</strong>.`
        : `Según la rutina aprendida, soléis usarla a las <strong>${p.uso}</strong>.`,
      `Pasar de ${formatoTemperatura(ajustes.temperaturaAhorro)} a ${formatoTemperatura(h.confort)} tarda unos
        <strong>${p.minutos} min</strong> (incluye ${ajustes.margen} min de margen${minutosPorFrio()
          ? ` y ${minutosPorFrio()} min más porque la previsión es de ${formatoTemperatura(ajustes.previsionExterior)}`
          : ''}).`,
    ];
    if (p.ajuste === 'adelantado') {
      motivos.push(`Lo normal sería encenderla a las ${p.normal}, pero coincide con la
        <span class="alerta">hora punta (${punta})</span>, cuando la electricidad es más cara. Se adelanta para que
        esté caliente a las ${p.listo}, antes de la punta, y allí solo se mantiene.`);
    } else if (p.ajuste === 'retrasado') {
      motivos.push(`Lo normal sería encenderla a las ${p.normal}, pero es
        <span class="alerta">hora punta (${punta})</span>. Se espera a que termine: estará lista a las ${p.listo}.`);
    } else if (p.ajuste === 'enPunta') {
      motivos.push(`Coincide con la <span class="alerta">hora punta (${punta})</span>, pero adelantarlo obligaría a
        mantener la habitación caliente más de ${ajustes.maxAdelantoPunta} min con la casa vacía, así que se enciende a su hora.`);
    } else if (ajustes.evitarHoraPunta && !hayHoraPunta()) {
      motivos.push('Hoy es fin de semana: no hay hora punta.');
    } else if (ajustes.evitarHoraPunta) {
      motivos.push(`No coincide con la hora punta (${punta}).`);
    }
    motivos.push(p.fase === 'activo'
      ? (p.cambiadoHoy
        ? 'Por eso se ha encendido en cuanto habéis indicado la hora de vuelta.'
        : `Por eso se encendió a las <strong>${p.encendido}</strong>.`)
      : `Por eso se encenderá a las <strong>${p.encendido}</strong>.`);
  }

  return `
    <div class="tarjeta mt-24">
      <p class="subtitulo">${titulo}</p>
      <ul class="lista-motivos mt-8">
        ${motivos.map((m) => `<li class="nota">${m}</li>`).join('')}
      </ul>
    </div>`;
}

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
    <p class="centrado mt-8">${etiquetaCalefaccion(h)}</p>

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
    <p class="nota secundario mt-8">${explicacion(h)}</p>

    ${botonCalentar(h)}
    ${porQue(h)}`;

  for (const boton of contenedor.querySelectorAll('[data-confort]')) {
    boton.addEventListener('click', () => cambiarConfort(h.id, Number(boton.dataset.confort) * PASO_CONFORT));
  }
  contenedor.querySelector('[data-accion="calentar"]')?.addEventListener('click', () => calentarAhora(h.id));
  contenedor.querySelector('[data-accion="dejar"]')?.addEventListener('click', () => dejarDeCalentar(h.id));
}
