// =====================================================================
// RutinIA · Servicio de datos simulados
// No hay sensores reales: el estado de la casa vive aquí y las pantallas lo
// leen con estas funciones. Cada cambio avisa a la app con el evento
// 'datos-actualizados' para que la pantalla visible se repinte.
// =====================================================================

// horaUso: hora a la que la rutina aprendida dice que se empieza a usar la
// habitación (null si hoy no se usa). Es la hora a la que debe estar caliente.
const estado = {
  minutos: 16 * 60 + 20,   // reloj simulado: minutos desde medianoche (16:20)
  temperaturaExterior: 4,
  habitaciones: [
    { id: 'salon',       nombre: 'Salón',       ocupada: false, temperatura: 17.0, confort: 21, horaUso: '17:30' },
    { id: 'dormitorios', nombre: 'Dormitorios', ocupada: false, temperatura: 16.5, confort: 20, horaUso: '22:30' },
    { id: 'despacho',    nombre: 'Despacho',    ocupada: false, temperatura: 16.0, confort: 21, horaUso: null },
    { id: 'cocina',      nombre: 'Cocina',      ocupada: false, temperatura: 17.5, confort: 20, horaUso: '20:30' },
  ],
};

// Temperaturas objetivo cuando no se usa una habitación (°C)
export const TEMPERATURA_MANTENIMIENTO = 18;   // habitación vacía, pero hay alguien en casa
export const TEMPERATURA_AHORRO = 16;          // toda la casa vacía

// Simulación: cada PASO_MS reales pasa 1 minuto simulado, y en cada minuto
// la temperatura se acerca VELOCIDAD grados a su objetivo.
const PASO_MS = 2000;
const VELOCIDAD = 0.1;            // °C por minuto simulado

// Precalentamiento
const MARGEN_PRECALENTAMIENTO = 5;   // minutos de más para llegar con holgura
const ESPERA_TRAS_HORA_USO = 30;     // minutos que se mantiene el confort si no llega nadie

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

// ---------- Reloj simulado ----------

/** "17:30" -> 1050 */
function aMinutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

/** 1050 -> "17:30" */
function aHora(minutos) {
  const m = ((minutos % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Hora simulada actual, p. ej. "16:20". */
export function horaActual() {
  return aHora(estado.minutos);
}

/** Adelanta el reloj simulado (y la temperatura de la casa) varios minutos. */
export function adelantarReloj(minutos) {
  avanzar(minutos);
}

// ---------- Precalentamiento ----------

/**
 * Minutos que tarda la habitación en llegar a su confort. Se calcula desde la
 * temperatura de ahorro (el peor caso) para que la hora de encendido sea estable
 * y no cambie mientras la habitación se va calentando.
 */
function antelacion(h) {
  return Math.ceil(Math.max(0, h.confort - TEMPERATURA_AHORRO) / VELOCIDAD) + MARGEN_PRECALENTAMIENTO;
}

/**
 * Estado del precalentamiento de una habitación:
 *   null        -> hoy no se usa (sin horaUso)
 *   { fase: 'pendiente' | 'activo' | 'terminado', encendido: "16:35", uso: "17:30" }
 */
export function precalentamiento(h) {
  if (!h.horaUso) return null;
  const uso = aMinutos(h.horaUso);
  const encendido = uso - antelacion(h);
  let fase = 'pendiente';
  if (estado.minutos >= uso + ESPERA_TRAS_HORA_USO) fase = 'terminado';
  else if (estado.minutos >= encendido) fase = 'activo';
  return { fase, encendido: aHora(encendido), uso: h.horaUso };
}

/** true si la habitación se está calentando antes de que llegue alguien. */
export function precalentando(h) {
  return !h.ocupada && precalentamiento(h)?.fase === 'activo';
}

/** true si no hay nadie en ninguna habitación. */
export function casaVacia() {
  return estado.habitaciones.every((h) => !h.ocupada);
}

/**
 * Temperatura a la que la calefacción lleva la habitación:
 * ocupada o precalentando -> su confort; vacía con gente en casa -> mantenimiento;
 * casa vacía -> ahorro.
 */
export function objetivo(h) {
  if (h.ocupada || precalentando(h)) return h.confort;
  return casaVacia() ? TEMPERATURA_AHORRO : TEMPERATURA_MANTENIMIENTO;
}

/** Avanza la simulación: el reloj y la temperatura de cada habitación. */
function avanzar(minutos) {
  for (let i = 0; i < minutos; i++) {
    estado.minutos = (estado.minutos + 1) % 1440;
    for (const h of estado.habitaciones) {
      const diferencia = objetivo(h) - h.temperatura;
      if (Math.abs(diferencia) < 0.05) continue;
      const paso = Math.sign(diferencia) * Math.min(VELOCIDAD, Math.abs(diferencia));
      h.temperatura = Math.round((h.temperatura + paso) * 10) / 10;
    }
  }
  avisar();
}

// Bucle de simulación: 1 minuto simulado cada PASO_MS
setInterval(() => avanzar(1), PASO_MS);

/** 17.0 -> "17,0 °C" */
export function formatoTemperatura(grados) {
  return `${grados.toFixed(1).replace('.', ',')} °C`;
}
