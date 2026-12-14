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

/** 17.0 -> "17,0 °C" */
export function formatoTemperatura(grados) {
  return `${grados.toFixed(1).replace('.', ',')} °C`;
}
