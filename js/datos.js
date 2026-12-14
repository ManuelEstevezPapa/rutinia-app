// =====================================================================
// RutinIA · Servicio de datos simulados
// No hay sensores reales: el estado de la casa vive aquí y las pantallas lo
// leen con estas funciones. Cada cambio avisa a la app con el evento
// 'datos-actualizados' para que la pantalla visible se repinte.
// =====================================================================

const estado = {
  temperaturaExterior: 4,
  habitaciones: [
    { id: 'salon',       nombre: 'Salón',       ocupada: false, temperatura: 17.0, confort: 21, proximoEncendido: '16:40' },
    { id: 'dormitorios', nombre: 'Dormitorios', ocupada: false, temperatura: 16.5, confort: 20, proximoEncendido: '22:00' },
    { id: 'despacho',    nombre: 'Despacho',    ocupada: false, temperatura: 16.0, confort: 21, proximoEncendido: null },
    { id: 'cocina',      nombre: 'Cocina',      ocupada: false, temperatura: 17.5, confort: 20, proximoEncendido: '20:30' },
  ],
};

// Temperaturas objetivo cuando no se usa una habitación (°C)
export const TEMPERATURA_MANTENIMIENTO = 18;   // habitación vacía, pero hay alguien en casa
export const TEMPERATURA_AHORRO = 16;          // toda la casa vacía

// Simulación física muy simple: cada PASO_MS la temperatura se acerca
// VARIACION grados a su objetivo.
const PASO_MS = 2000;
const VARIACION = 0.1;

function avisar() {
  window.dispatchEvent(new Event('datos-actualizados'));
}

/** Temperatura exterior simulada (°C). */
export function temperaturaExterior() {
  return estado.temperaturaExterior;
}

/** Lista de habitaciones. */
export function habitaciones() {
  return estado.habitaciones;
}

/** Una habitación por su id, o undefined si no existe. */
export function habitacion(id) {
  return estado.habitaciones.find((h) => h.id === id);
}

/** Simula que alguien entra o sale de la habitación (lo detectaría el radar). */
export function alternarOcupacion(id) {
  const h = habitacion(id);
  if (!h) return;
  h.ocupada = !h.ocupada;
  avisar();
}

// Límites de la temperatura de confort que puede elegir la familia (°C)
export const CONFORT_MIN = 15;
export const CONFORT_MAX = 25;

/** Sube (+0,5) o baja (-0,5) la temperatura de confort de una habitación. */
export function cambiarConfort(id, incremento) {
  const h = habitacion(id);
  if (!h) return;
  h.confort = Math.min(CONFORT_MAX, Math.max(CONFORT_MIN, h.confort + incremento));
  avisar();
}

/** true si no hay nadie en ninguna habitación. */
export function casaVacia() {
  return estado.habitaciones.every((h) => !h.ocupada);
}

/**
 * Temperatura a la que la calefacción lleva la habitación:
 * ocupada -> su confort; vacía con gente en casa -> mantenimiento;
 * casa vacía -> ahorro.
 */
export function objetivo(h) {
  if (h.ocupada) return h.confort;
  return casaVacia() ? TEMPERATURA_AHORRO : TEMPERATURA_MANTENIMIENTO;
}

// Bucle de simulación: acerca cada habitación a su objetivo
setInterval(() => {
  let cambios = false;
  for (const h of estado.habitaciones) {
    const diferencia = objetivo(h) - h.temperatura;
    if (Math.abs(diferencia) < 0.05) continue;
    const paso = Math.sign(diferencia) * Math.min(VARIACION, Math.abs(diferencia));
    h.temperatura = Math.round((h.temperatura + paso) * 10) / 10;
    cambios = true;
  }
  if (cambios) avisar();
}, PASO_MS);

/** 17.0 -> "17,0 °C" */
export function formatoTemperatura(grados) {
  return `${grados.toFixed(1).replace('.', ',')} °C`;
}
