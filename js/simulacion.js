// =====================================================================
// RutinIA · Panel de simulación (botón ⚙ arriba a la derecha)
// No forma parte de la app real: sirve para cambiar las variables de la
// simulación y comprobar que todo funciona (y para la demo de la Review).
// El panel está fuera de #pantalla, así que no se borra al repintar.
// =====================================================================

import {
  ajustes, habitaciones, horaActual, temperaturaExterior, formatoTemperatura, objetivo,
  precalentamiento, alternarOcupacion, adelantarReloj, cambiarAjuste, ponerHora,
  ponerTemperaturaExterior, ponerTemperatura, ponerHoraUso, reiniciar, consumoHoy, reiniciarConsumo, enHoraPunta, hayHoraPunta,
  horaUso, diaSemana, estadoAusencia, simularNoVuelven, quitarAusencia, generarHistorial, simularPeticionRed, mesAnterior, ponerConsumoMesAnterior, peticionRed, estadoCalefaccion, formatoPotencia, potenciaActual,
} from './datos.js';
import { nombreDia } from './componentes.js';

let diaElegido = null;   // día que se edita en «Rutina aprendida» (null = hoy)
const diaRutina = () => diaElegido ?? diaSemana();

const kwh = (n) => `${n.toFixed(2).replace('.', ',')} kWh`;

const VELOCIDADES = [
  { ms: 0,    texto: 'En pausa' },
  { ms: 2000, texto: '1 min cada 2 s' },
  { ms: 500,  texto: '1 min cada 0,5 s' },
  { ms: 100,  texto: '1 min cada 0,1 s' },
];

// Campo numérico de una variable de `ajustes`
function numero(clave, texto, paso) {
  return `
    <label class="panel-sim__fila">
      <span class="nota">${texto}</span>
      <input type="number" step="${paso}" data-ajuste="${clave}" value="${ajustes[clave]}">
    </label>`;
}

// Casilla de una variable booleana de `ajustes`
function casilla(clave, texto) {
  return `
    <label class="panel-sim__fila">
      <span class="nota">${texto}</span>
      <input type="checkbox" data-casilla="${clave}" ${ajustes[clave] ? 'checked' : ''}>
    </label>`;
}

// Sección plegable (las de uso frecuente empiezan abiertas)
function seccion(titulo, contenido, abierta = false) {
  return `
    <details class="panel-sim__grupo" ${abierta ? 'open' : ''}>
      <summary class="panel-sim__seccion">${titulo}</summary>
      ${contenido}
    </details>`;
}

const boton = document.createElement('button');
boton.className = 'boton-sim';
boton.type = 'button';
boton.setAttribute('aria-label', 'Panel de simulación');
boton.textContent = '⚙';

const panel = document.createElement('aside');
panel.className = 'panel-sim';
panel.hidden = true;

document.getElementById('app').append(boton, panel);
boton.addEventListener('click', () => {
  panel.hidden = !panel.hidden;
  if (!panel.hidden) construir();
});

function fase(h) {
  const p = precalentamiento(h);
  if (h.ocupada) return '<span class="destacado">ocupada</span>';
  if (h.manual > 0) return `<span class="destacado">a mano</span> (quedan ${h.manual} min)`;
  if (!p) return 'sin uso hoy';
  if (p.fase === 'pausado') return `<span class="alerta">en pausa (${p.porRed ? 'petición de la red' : 'ausencia'})</span>`;
  if (p.fase === 'activo') return `<span class="destacado">precalentando</span> (${p.minutos} min)`;
  const ajuste = { adelantado: ', adelantado', retrasado: ', retrasado', enPunta: ', en punta' }[p.ajuste] ?? '';
  if (p.fase === 'pendiente') return `enciende ${p.encendido} (${p.minutos} min${ajuste})`;
  return 'terminado';
}

/** Pinta el panel entero (solo al abrirlo o al reiniciar). */
function construir() {
  const reloj = `
    <div class="panel-sim__fila">
      <span class="titulo" data-vivo="hora">${horaActual()}</span>
      <input type="time" data-accion="hora" value="${horaActual()}" aria-label="Poner hora">
    </div>
    <div class="panel-sim__fila">
      <select data-accion="velocidad" aria-label="Velocidad del reloj">
        ${VELOCIDADES.map((v) => `<option value="${v.ms}" ${v.ms === ajustes.msPorMinuto ? 'selected' : ''}>${v.texto}</option>`).join('')}
      </select>
      <button class="chip" data-adelantar="15" type="button">+15 min</button>
      <button class="chip" data-adelantar="60" type="button">+1 h</button>
    </div>`;

  const sensores = habitaciones().map((h) => `
    <div class="panel-sim__habitacion">
      <div class="panel-sim__fila">
        <span class="subtitulo">${h.nombre}</span>
        <span class="texto" data-vivo="temp-${h.id}"></span>
      </div>
      <div class="panel-sim__fila">
        <label class="nota">Ocupada <input type="checkbox" data-ocupada="${h.id}" ${h.ocupada ? 'checked' : ''}></label>
        <label class="nota">Poner a <input type="number" step="0.5" data-temp="${h.id}" placeholder="°C"></label>
      </div>
      <p class="nota secundario" data-vivo="fase-${h.id}"></p>
    </div>`).join('');

  const familia = `
    <p class="nota" data-vivo="ausencia"></p>
    <div class="panel-sim__fila">
      <button class="chip" data-accion="noVuelven" type="button">Simular que no vuelven a su hora</button>
      <button class="chip" data-accion="quitarAusencia" type="button">Quitar ausencia</button>
    </div>
    ${numero('toleranciaAusencia', 'Retraso antes del aviso (min)', 5)}`;

  const tiempo = `
    <label class="panel-sim__fila">
      <span class="nota">Temperatura exterior ahora (°C)</span>
      <input type="number" step="1" data-accion="exterior" value="${temperaturaExterior().toFixed(1)}">
    </label>
    ${numero('previsionExterior', 'Previsión para las próximas horas (°C)', 1)}
    ${numero('cambioExterior', 'Velocidad a la que el exterior va hacia la previsión (°C/min)', 0.01)}`;

  const red = `
    <div class="panel-sim__fila">
      <span class="nota">Hora punta <span data-vivo="punta"></span></span>
      <span>
        <input type="time" data-ajuste-hora="horaPuntaInicio" value="${ajustes.horaPuntaInicio}" aria-label="Inicio de la hora punta">
        <input type="time" data-ajuste-hora="horaPuntaFin" value="${ajustes.horaPuntaFin}" aria-label="Fin de la hora punta">
      </span>
    </div>
    <div class="panel-sim__fila">
      <span class="nota" data-vivo="red"></span>
      <button class="chip" data-accion="peticionRed" type="button">Simular petición</button>
    </div>
    ${casilla('puntaSoloLaborables', 'Hora punta solo de lunes a viernes')}
    ${numero('retrasoRed', 'Retraso que pide la red (min)', 5)}`;

  const contador = `
    <div class="panel-sim__fila">
      <span class="nota" data-vivo="consumo"></span>
      <button class="chip" data-accion="consumoCero" type="button">Poner a 0</button>
    </div>
    <div class="panel-sim__fila">
      <span class="nota">Inventar los días anteriores de este mes con una media de
        <input type="number" step="0.5" value="9.5" data-media-historial> kWh/día</span>
      <button class="chip" data-accion="historial" type="button">Generar</button>
    </div>
    <label class="panel-sim__fila">
      <span class="nota">Consumo total del mes anterior (kWh)</span>
      <input type="number" step="5" data-accion="mesAnterior" value="${mesAnterior().total.toFixed(0)}">
    </label>
    ${numero('consumoHorarioFijo', 'Consumo con horario fijo, para comparar (kWh/día)', 0.5)}`;

  const casa = `
    ${numero('velocidad', 'Calentamiento (°C por minuto)', 0.05)}
    ${numero('perdidas', 'Pérdidas de calor hacia el exterior, k (por minuto)', 0.001)}
    ${numero('potenciaCalentar', 'Potencia al calentar (kW por habitación)', 0.1)}
    ${numero('potenciaMantener', 'Potencia al mantener (kW por °C de diferencia con el exterior)', 0.005)}`;

  const rutina = `
    <label class="panel-sim__fila">
      <span class="nota">Día que se edita</span>
      <select data-accion="diaRutina">
        ${[1, 2, 3, 4, 5, 6, 0].map((d) => `<option value="${d}" ${d === diaRutina() ? 'selected' : ''}>${nombreDia(d)}${d === diaSemana() ? ' (hoy)' : ''}</option>`).join('')}
      </select>
    </label>
    ${habitaciones().map((h) => `
      <label class="panel-sim__fila">
        <span class="nota">Hora de uso · ${h.nombre}</span>
        <input type="time" data-uso="${h.id}" value="${horaUso(h, diaRutina()) ?? ''}">
      </label>`).join('')}
    ${numero('diasAprendidos', 'Días con datos', 1)}
    ${numero('diasNecesarios', 'Días necesarios para completar el aprendizaje', 1)}`;

  const decisiones = `
    ${numero('temperaturaAhorro', 'Temperatura con la casa vacía (°C)', 0.5)}
    ${numero('temperaturaMantenimiento', 'Habitación vacía con gente en casa (°C)', 0.5)}
    ${casilla('prepararResto', 'Al precalentar, subir también el resto de la casa a mantenimiento')}
    ${numero('margen', 'Margen al precalentar (min)', 1)}
    ${numero('frioReferencia', 'Precalentar antes si la previsión baja de (°C)', 1)}
    ${numero('minutosPorGrado', 'Minutos de más por cada °C por debajo', 0.5)}
    ${casilla('evitarHoraPunta', 'Evitar la hora punta al precalentar')}
    ${numero('maxAdelantoPunta', 'Máximo a mantener el calor si se adelanta por la punta (min)', 15)}
    ${numero('espera', 'Mantener el confort si no llega nadie (min)', 5)}
    ${numero('duracionCalentarAhora', 'Duración de «Calentar ahora» (min)', 15)}`;

  panel.innerHTML = `
    <div class="panel-sim__cabecera">
      <p class="subtitulo">Simulación</p>
      <button class="chip" data-accion="cerrar" type="button">Cerrar</button>
    </div>
    ${seccion('Reloj', reloj, true)}
    ${seccion('Sensores de presencia y temperatura', sensores, true)}
    ${seccion('Familia', familia, true)}
    ${seccion('Tiempo exterior y previsión', tiempo)}
    ${seccion('Red eléctrica', red)}
    ${seccion('Contador de consumo', contador)}
    ${seccion('Rutina aprendida', rutina)}
    ${seccion('La casa (física)', casa)}
    ${seccion('Decisiones de RutinIA', decisiones)}
    <button class="boton boton--secundario mt-16" data-accion="reiniciar" type="button">Reiniciar simulación</button>`;
  conectar();
  actualizar();
}

/** Actualiza solo los textos que cambian solos (sin tocar los campos). */
function actualizar() {
  if (panel.hidden) return;
  panel.querySelector('[data-vivo="hora"]').textContent = horaActual();
  // Campos que pueden cambiar solos (exterior, días de aprendizaje…): se actualizan si no se están editando
  for (const input of panel.querySelectorAll('[data-ajuste]')) {
    if (input !== document.activeElement && Number(input.value) !== ajustes[input.dataset.ajuste]) {
      input.value = ajustes[input.dataset.ajuste];
    }
  }
  const campoHora = panel.querySelector('[data-accion="hora"]');
  if (campoHora !== document.activeElement) campoHora.value = horaActual();
  const anterior = panel.querySelector('[data-accion="mesAnterior"]');
  if (anterior !== document.activeElement) anterior.value = mesAnterior().total.toFixed(0);
  const exterior = panel.querySelector('[data-accion="exterior"]');
  if (exterior !== document.activeElement) exterior.value = temperaturaExterior().toFixed(1);
  panel.querySelector('[data-vivo="punta"]').innerHTML = enHoraPunta() ? '<span class="alerta">(ahora)</span>'
    : hayHoraPunta() ? '' : '(hoy no hay)';
  const a = estadoAusencia();
  panel.querySelector('[data-vivo="ausencia"]').innerHTML =
    a.aviso ? `<span class="alerta">Aviso de ausencia activo</span> (${a.aviso.nombre}, ${a.aviso.hora})`
    : a.modoAusencia ? '<span class="alerta">Modo ausencia</span>: hoy no vuelven'
    : a.vuelta ? `Hora de vuelta indicada hoy: ${a.vuelta}`
    : 'Sin avisos de ausencia';
  const r = peticionRed();
  panel.querySelector('[data-vivo="red"]').textContent = r ? `Petición ${r.estado} (hasta ${r.hasta})` : 'Sin peticiones';
  const c = consumoHoy();
  panel.querySelector('[data-vivo="consumo"]').textContent =
    `Ahora ${formatoPotencia(potenciaActual())} · Hoy: ${kwh(c.fuera)} fuera · ${kwh(c.punta)} en punta (${c.porcentajeFuera} % fuera)`;
  for (const h of habitaciones()) {
    panel.querySelector(`[data-vivo="temp-${h.id}"]`).innerHTML =
      `${formatoTemperatura(h.temperatura)} <span class="secundario">→ ${formatoTemperatura(objetivo(h))}
       · ${estadoCalefaccion(h).modo} ${formatoPotencia(estadoCalefaccion(h).kw)}</span>`;
    panel.querySelector(`[data-vivo="fase-${h.id}"]`).innerHTML = fase(h);
    const ocupada = panel.querySelector(`[data-ocupada="${h.id}"]`);
    if (ocupada.checked !== h.ocupada) ocupada.checked = h.ocupada;   // si cambia desde Inicio
  }
}

function conectar() {
  const $ = (selector) => panel.querySelector(selector);

  $('[data-accion="cerrar"]').addEventListener('click', () => { panel.hidden = true; });
  $('[data-accion="hora"]').addEventListener('change', (e) => e.target.value && ponerHora(e.target.value));
  $('[data-accion="velocidad"]').addEventListener('change', (e) => cambiarAjuste('msPorMinuto', Number(e.target.value)));
  $('[data-accion="exterior"]').addEventListener('change', (e) => ponerTemperaturaExterior(Number(e.target.value)));
  for (const input of panel.querySelectorAll('[data-casilla]')) {
    input.addEventListener('change', () => cambiarAjuste(input.dataset.casilla, input.checked));
  }
  $('[data-accion="noVuelven"]').addEventListener('click', () => {
    if (!simularNoVuelven()) alert('Hoy ya no queda ninguna hora de uso para la que avisar.');
  });
  $('[data-accion="quitarAusencia"]').addEventListener('click', () => quitarAusencia());
  $('[data-accion="peticionRed"]').addEventListener('click', () => simularPeticionRed());
  $('[data-accion="historial"]').addEventListener('click', () =>
    generarHistorial(Number($('[data-media-historial]').value) || 9));
  $('[data-accion="consumoCero"]').addEventListener('click', () => reiniciarConsumo());
  $('[data-accion="mesAnterior"]').addEventListener('change', (e) => ponerConsumoMesAnterior(Number(e.target.value)));
  for (const input of panel.querySelectorAll('[data-ajuste-hora]')) {
    input.addEventListener('change', () => input.value && cambiarAjuste(input.dataset.ajusteHora, input.value));
  }
  $('[data-accion="reiniciar"]').addEventListener('click', () => { diaElegido = null; reiniciar(); construir(); });

  for (const b of panel.querySelectorAll('[data-adelantar]')) {
    b.addEventListener('click', () => adelantarReloj(Number(b.dataset.adelantar)));
  }
  for (const input of panel.querySelectorAll('[data-ajuste]')) {
    input.addEventListener('change', () => cambiarAjuste(input.dataset.ajuste, Number(input.value)));
  }
  for (const input of panel.querySelectorAll('[data-ocupada]')) {
    input.addEventListener('change', () => alternarOcupacion(input.dataset.ocupada));
  }
  for (const input of panel.querySelectorAll('[data-uso]')) {
    input.addEventListener('change', () => ponerHoraUso(input.dataset.uso, input.value, diaRutina()));
  }
  $('[data-accion="diaRutina"]').addEventListener('change', (e) => {
    diaElegido = Number(e.target.value);
    for (const input of panel.querySelectorAll('[data-uso]')) {
      input.value = horaUso(habitaciones().find((h) => h.id === input.dataset.uso), diaElegido) ?? '';
    }
  });
  for (const input of panel.querySelectorAll('[data-temp]')) {
    input.addEventListener('change', () => {
      if (input.value !== '') ponerTemperatura(input.dataset.temp, Number(input.value));
      input.value = '';
    });
  }
}

window.addEventListener('datos-actualizados', actualizar);
