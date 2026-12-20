// Pantalla «Inicio» · ruta #/inicio · historias de Taiga: #4, #10, #11
// Estado de la casa: una tarjeta por habitación con su ocupación y temperatura.
// La ocupación se simula desde el panel ⚙ (casilla «Ocupada»).

import {
  habitaciones, temperaturaExterior, formatoTemperatura, objetivo,
  casaVacia, ajustes, horaActual, precalentamiento, precalentando, finCalentarAhora, enHoraPunta, consumoHoy,
  estadoAusencia, peticionRed, responderPeticionRed, hayHoraPunta, formatoPotencia, potenciaActual, diaSemana,
} from '../datos.js';
import { etiquetaCalefaccion, nombreDia } from '../componentes.js';

export const tab = 'inicio';

function cabecera() {
  const dia = nombreDia(diaSemana());
  return `
    <h1 class="titulo">RutinIA</h1>
    <p class="texto secundario mt-8">
      ${dia.charAt(0).toUpperCase() + dia.slice(1)}, ${horaActual()} · Exterior ${formatoTemperatura(temperaturaExterior())}
      · Previsión ${formatoTemperatura(ajustes.previsionExterior)}
      ${enHoraPunta() ? '· <span class="alerta">Hora punta</span>' : ''}
    </p>`;
}

function avisoRed() {
  const r = peticionRed();
  if (r?.activo) {
    return `
      <div class="aviso aviso--neutro mt-24">
        <p class="subtitulo">Ayudando a la red hasta las ${r.hasta}</p>
        <p class="nota secundario mt-8">Has aceptado retrasar ${r.minutos} min el encendido: los precalentamientos
          esperan hasta entonces. Las habitaciones ocupadas no se ven afectadas.</p>
      </div>`;
  }
  if (!r || r.estado !== 'pendiente') return '';
  return `
    <div class="aviso aviso--neutro mt-24">
      <p class="subtitulo">La red pide ayuda</p>
      <p class="nota secundario mt-8">Tu compañía eléctrica pide retrasar ${r.minutos} min el encendido de la
        calefacción porque ahora hay mucha demanda. <a class="destacado" href="#/aviso-red">Más información</a></p>
      <div class="notificacion__botones mt-16">
        <button class="chip chip--principal" data-red="si" type="button">Aceptar</button>
        <button class="chip" data-red="no" type="button">Ahora no</button>
      </div>
    </div>`;
}

function avisoEstado() {
  const ausencia = estadoAusencia();
  if (ausencia.aviso) {
    return `
      <div class="aviso aviso--alerta mt-24">
        <p class="subtitulo">Nadie ha vuelto a las ${ausencia.aviso.hora}</p>
        <p class="nota secundario mt-8">Para no calentar una casa vacía, la calefacción ha vuelto al modo ahorro.</p>
        <a class="boton mt-16" href="#/ausencia">¿Volvéis más tarde?</a>
      </div>`;
  }
  if (ausencia.modoAusencia) {
    return `
      <div class="aviso aviso--neutro mt-24">
        <p class="subtitulo">Modo ausencia · hoy no volvéis</p>
        <p class="nota secundario mt-8">Toda la casa se queda a ${formatoTemperatura(ajustes.temperaturaAhorro)}
          hasta que el sensor detecte que ha vuelto alguien.</p>
      </div>`;
  }
  const vuelta = ausencia.vuelta && casaVacia()
    ? `<p class="nota mt-8">Hoy volvéis a las <strong>${ausencia.vuelta}</strong>.</p>`
    : '';
  const otraHora = casaVacia() && !ausencia.vuelta
    ? '<a class="nota destacado enlace-nota mt-8" href="#/ausencia">¿Hoy volvéis a otra hora?</a>'
    : '';
  const calentando = habitaciones().filter(precalentando);
  if (casaVacia() && calentando.length) {
    const h = calentando[0];
    return `
      <div class="aviso mt-24">
        <p class="subtitulo">Casa vacía · precalentando ${h.nombre.toLowerCase()}</p>
        <p class="nota secundario mt-8">Estará a ${formatoTemperatura(h.confort)} a las ${precalentamiento(h).uso}
          (${precalentamiento(h).cambiadoHoy ? 'cuando volváis' : 'su hora de uso habitual'}). ${ajustes.prepararResto
            ? `El resto de la casa sube a ${formatoTemperatura(ajustes.temperaturaMantenimiento)}.`
            : 'El resto de la casa sigue en ahorro.'}</p>
        ${vuelta}${otraHora}
      </div>`;
  }
  if (casaVacia()) {
    return `
      <div class="aviso mt-24">
        <p class="subtitulo">Casa vacía · calefacción en modo ahorro</p>
        <p class="nota secundario mt-8">Todas las habitaciones bajan a ${formatoTemperatura(ajustes.temperaturaAhorro)}
          hasta que vuelva alguien.</p>
        ${vuelta}${otraHora}
      </div>`;
  }
  const ocupadas = habitaciones().filter((h) => h.ocupada).length;
  return `
    <div class="aviso aviso--neutro mt-24">
      <p class="subtitulo">Hay alguien en casa</p>
      <p class="nota secundario mt-8">${ocupadas} ${ocupadas === 1 ? 'habitación ocupada' : 'habitaciones ocupadas'}:
        la calefacción ${ocupadas === 1 ? 'la lleva' : 'las lleva'} a su temperatura de confort.</p>
    </div>`;
}

function notaPrecalentamiento(h) {
  const p = precalentamiento(h);
  if (h.manual > 0) return `<span class="destacado">Calentando a mano hasta las ${finCalentarAhora(h)}</span>`;
  if (!p || p.fase === 'terminado') return 'Sin más encendidos previstos hoy';
  if (h.ocupada) return `Uso habitual: ${p.uso}`;
  if (p.fase === 'pausado' && p.porRed) return 'En pausa: petición de la red';
  if (p.fase === 'pausado') return estadoAusencia().modoAusencia ? 'En pausa: hoy no volvéis' : 'En pausa: nadie ha vuelto';
  if (p.fase === 'activo') return `<span class="destacado">Precalentando para las ${p.uso}</span>`;
  if (p.ajuste === 'adelantado' || p.ajuste === 'retrasado') {
    return `Encendido previsto: ${p.encendido} (${p.ajuste} por la hora punta)`;
  }
  return `Encendido previsto: ${p.encendido} (para las ${p.uso})`;
}

function tarjetaConsumo() {
  const c = consumoHoy();
  const kwh = (n) => `${n.toFixed(1).replace('.', ',')} kWh`;
  return `
    <div class="tarjeta">
      <div class="tarjeta-habitacion__fila">
        <span class="subtitulo">Consumo de hoy <span class="nota secundario">· ahora ${formatoPotencia(potenciaActual())}</span></span>
        <span class="titulo">${kwh(c.total)}</span>
      </div>
      <p class="nota mt-8"><span class="destacado">${c.porcentajeFuera} % fuera de la hora punta</span>
        <span class="secundario">(${hayHoraPunta() ? `${ajustes.horaPuntaInicio}–${ajustes.horaPuntaFin}` : 'hoy no hay hora punta'})</span></p>
      <p class="nota secundario mt-8">${kwh(c.fuera)} fuera · ${kwh(c.punta)} en hora punta</p>
    </div>`;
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
        ${etiquetaCalefaccion(h)}
      </div>
      <p class="nota secundario mt-8">Objetivo: ${formatoTemperatura(objetivo(h))} · ${nota}</p>
    </a>`;
}

export function render(contenedor) {
  contenedor.innerHTML = `
    ${cabecera()}
    ${avisoRed()}
    ${avisoEstado()}
    <section class="pila mt-16">
      ${habitaciones().map(tarjeta).join('')}
      ${tarjetaConsumo()}
    </section>`;
  for (const b of contenedor.querySelectorAll('[data-red]')) {
    b.addEventListener('click', () => responderPeticionRed(b.dataset.red === 'si'));
  }
}
