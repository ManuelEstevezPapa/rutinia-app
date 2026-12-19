// Pantalla «Resumen» · ruta #/resumen · historias de Taiga: #18 (tarea #47)
// Consumo de los últimos 7 días (6 del historial + hoy en curso), separado en fuera y dentro
// de la hora punta, y ahorro frente a un programador de horario fijo.

import { historialConsumo, consumoHoy, ajustes, diaSemana } from '../datos.js';

export const tab = 'resumen';

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const kwh = (n, d = 1) => `${n.toFixed(d).replace('.', ',')} kWh`;

function dias() {
  const hoy = diaSemana();
  const anteriores = historialConsumo().map((d, i, lista) => ({
    ...d, etiqueta: DIAS[(hoy - (lista.length - i) + 7) % 7], hoy: false,
  }));
  return [...anteriores, { ...consumoHoy(), etiqueta: 'Hoy', hoy: true }];
}

function grafico(lista) {
  const fijo = ajustes.consumoHorarioFijo;
  const maximo = Math.max(fijo, ...lista.map((d) => d.total)) * 1.1;
  const alto = (v) => `${(v / maximo) * 100}%`;
  return `
    <div class="grafico">
      <div class="grafico__area">
        <div class="grafico__fijo" style="bottom:${alto(fijo)}"><span class="nota">Horario fijo ${kwh(fijo, 0)}</span></div>
        ${lista.map((d) => `
          <div class="grafico__columna" title="${d.etiqueta}: ${kwh(d.total)}">
            <span class="grafico__valor nota" style="bottom:${alto(d.total)}">${d.total.toFixed(0)}</span>
            <div class="grafico__barra ${d.hoy ? 'grafico__barra--hoy' : ''}" style="height:${alto(d.total)}">
              <div class="grafico__punta" style="height:${d.total ? (d.punta / d.total) * 100 : 0}%"></div>
            </div>
          </div>`).join('')}
      </div>
      <div class="grafico__etiquetas">
        ${lista.map((d) => `<span class="nota secundario">${d.etiqueta}</span>`).join('')}
      </div>
    </div>`;
}

export function render(contenedor) {
  const lista = dias();
  const anteriores = lista.filter((d) => !d.hoy);
  const semana = anteriores.reduce((s, d) => s + d.total, 0);
  const fijo = ajustes.consumoHorarioFijo * anteriores.length;
  const ahorro = fijo > 0 ? Math.round(((fijo - semana) / fijo) * 100) : 0;
  const punta = anteriores.reduce((s, d) => s + d.punta, 0);
  const fuera = semana > 0 ? Math.round(((semana - punta) / semana) * 100) : 100;

  contenedor.innerHTML = `
    <h1 class="titulo">Resumen</h1>
    <p class="texto secundario mt-8">Consumo de calefacción de los últimos 7 días.</p>

    <div class="aviso mt-24">
      <p class="nota secundario">Ahorro frente a un horario fijo</p>
      <p class="titulo ${ahorro >= 0 ? 'destacado' : 'alerta'} mt-8">${Math.abs(ahorro)} % ${ahorro >= 0 ? 'menos' : 'más'}</p>
      <p class="nota secundario mt-8">${kwh(semana)} en 6 días, frente a ${kwh(fijo)} con un programador
        que calienta siempre a las mismas horas.</p>
    </div>

    <div class="tarjeta mt-16">
      <p class="subtitulo">Consumo diario</p>
      ${grafico(lista)}
      <p class="nota secundario mt-8">
        <span class="leyenda leyenda--uso"></span> Fuera de hora punta
        <span class="leyenda leyenda--punta"></span> En hora punta (${ajustes.horaPuntaInicio}–${ajustes.horaPuntaFin})
      </p>
    </div>

    <div class="tarjeta mt-16 tarjeta-habitacion__fila">
      <span class="texto">Consumo fuera de la hora punta</span>
      <span class="subtitulo destacado">${fuera} %</span>
    </div>
    <p class="nota secundario mt-8">Hoy va por ${kwh(lista.at(-1).total)} (día en curso, no cuenta en el ahorro).</p>`;
}
