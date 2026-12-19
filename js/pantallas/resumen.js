// Pantalla «Resumen mensual» · ruta #/resumen · historias de Taiga: #18 (tarea #47)
// Consumo del mes en curso (un día por barra, del 1 a hoy), separado en fuera y dentro de la
// hora punta, ahorro frente a un programador de horario fijo y comparación con el mes anterior.

import { historialConsumo, consumoHoy, ajustes, fechaSimulada, mesAnterior } from '../datos.js';

export const tab = 'resumen';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre'];
const kwh = (n, d = 1) => `${n.toFixed(d).replace('.', ',')} kWh`;

/** Días del mes hasta hoy: los del historial y el de hoy (en curso). */
function dias() {
  const { diaMes } = fechaSimulada();
  return [...historialConsumo().map((d) => ({ ...d, hoy: false })), { ...consumoHoy(), diaMes, hoy: true }];
}

function grafico(lista, diasMes) {
  const fijo = ajustes.consumoHorarioFijo;
  const maximo = Math.max(fijo, ...lista.map((d) => d.total)) * 1.1;
  const alto = (v) => `${(v / maximo) * 100}%`;
  // Huecos para los días que faltan del mes, para que el ancho de las barras no cambie
  const huecos = Array.from({ length: diasMes - lista.length }, () => '<div class="grafico__columna"></div>').join('');
  const etiqueta = (d) => (d.diaMes === 1 || d.diaMes % 5 === 0 || d.hoy ? (d.hoy ? 'Hoy' : d.diaMes) : '');
  return `
    <div class="grafico grafico--mes">
      <div class="grafico__area">
        <div class="grafico__fijo" style="bottom:${alto(fijo)}"><span class="nota">Horario fijo ${kwh(fijo, 0)}/día</span></div>
        ${lista.map((d) => `
          <div class="grafico__columna" tabindex="0"
               data-tip="${d.hoy ? 'Hoy (en curso)' : `Día ${d.diaMes}`}: ${kwh(d.total)}">
            <div class="grafico__barra ${d.hoy ? 'grafico__barra--hoy' : ''}" style="height:${alto(d.total)}">
              <div class="grafico__punta" style="height:${d.total ? (d.punta / d.total) * 100 : 0}%"></div>
            </div>
          </div>`).join('')}
        ${huecos}
      </div>
      <div class="grafico__etiquetas">
        ${lista.map((d) => `<span class="nota secundario">${etiqueta(d)}</span>`).join('')}
        ${Array.from({ length: diasMes - lista.length }, () => '<span></span>').join('')}
      </div>
    </div>`;
}

export function render(contenedor) {
  const { diaMes, mes, diasMes } = fechaSimulada();
  const nombreMes = MESES[mes];
  const nombreAnterior = MESES[(mes + 11) % 12];
  const lista = dias();
  const completos = lista.filter((d) => !d.hoy);

  const consumoMes = completos.reduce((s, d) => s + d.total, 0);
  const fijo = ajustes.consumoHorarioFijo * completos.length;
  const ahorro = fijo > 0 ? Math.round(((fijo - consumoMes) / fijo) * 100) : 0;
  const punta = completos.reduce((s, d) => s + d.punta, 0);
  const fuera = consumoMes > 0 ? Math.round(((consumoMes - punta) / consumoMes) * 100) : 100;

  const media = completos.length ? consumoMes / completos.length : 0;
  const anterior = mesAnterior();
  const cambio = anterior.media > 0 ? Math.round(((media - anterior.media) / anterior.media) * 100) : 0;

  const ahorroTexto = completos.length
    ? `<p class="titulo ${ahorro >= 0 ? 'destacado' : 'alerta'} mt-8">${Math.abs(ahorro)} % ${ahorro >= 0 ? 'menos' : 'más'}</p>
       <p class="nota secundario mt-8">${kwh(consumoMes)} en ${completos.length} ${completos.length === 1 ? 'día' : 'días'},
         frente a ${kwh(fijo)} con un programador que calienta siempre a las mismas horas.</p>`
    : '<p class="nota secundario mt-8">El mes acaba de empezar: todavía no hay días completos.</p>';

  contenedor.innerHTML = `
    <h1 class="titulo">Resumen de ${nombreMes}</h1>
    <p class="texto secundario mt-8">Consumo de calefacción del 1 al ${diaMes} de ${nombreMes} (hoy, en curso).</p>

    <div class="aviso mt-24">
      <p class="nota secundario">Ahorro frente a un horario fijo este mes</p>
      ${ahorroTexto}
    </div>

    <div class="tarjeta mt-16">
      <p class="subtitulo">Consumo diario</p>
      ${grafico(lista, diasMes)}
      <p class="nota secundario mt-8">
        <span class="leyenda leyenda--uso"></span> Fuera de hora punta
        <span class="leyenda leyenda--punta"></span> En hora punta (${ajustes.horaPuntaInicio}–${ajustes.horaPuntaFin})
      </p>
    </div>

    <div class="tarjeta mt-16">
      <div class="tarjeta-habitacion__fila">
        <span class="texto">Media diaria de ${nombreMes}</span>
        <span class="subtitulo">${kwh(media)}</span>
      </div>
      <div class="tarjeta-habitacion__fila mt-8">
        <span class="nota secundario">${nombreAnterior.charAt(0).toUpperCase() + nombreAnterior.slice(1)}:
          ${kwh(anterior.media)}/día (${kwh(anterior.total, 0)} en total)</span>
        ${completos.length && anterior.media > 0
          ? `<span class="nota ${cambio <= 0 ? 'destacado' : 'alerta'}">${cambio <= 0 ? '' : '+'}${cambio} %</span>`
          : ''}
      </div>
    </div>

    <div class="tarjeta mt-16 tarjeta-habitacion__fila">
      <span class="texto">Consumo fuera de la hora punta</span>
      <span class="subtitulo destacado">${fuera} %</span>
    </div>
    <p class="nota secundario mt-8">Hoy va por ${kwh(lista.at(-1).total)} (día en curso, no cuenta en las cifras del mes).</p>`;
}
