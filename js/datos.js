// =====================================================================
// RutinIA · Servicio de datos simulados
// No hay sensores reales: el estado de la casa vive aquí y las pantallas lo
// leen con estas funciones. Cada cambio avisa a la app con el evento
// 'datos-actualizados' para que la pantalla visible se repinte.
// Las variables de la simulación se pueden cambiar desde el panel ⚙
// (js/simulacion.js).
// =====================================================================

// Variables de la simulación (editables desde el panel ⚙)
export const ajustes = {
  temperaturaAhorro: 16,          // °C con toda la casa vacía
  temperaturaMantenimiento: 18,   // °C de una habitación vacía con gente en casa
  velocidad: 0.1,                 // °C que sube la temperatura por minuto simulado al calentar
  perdidas: 0.005,                // k: al enfriarse baja k × (interior − exterior) °C por minuto
  margen: 5,                      // minutos de más al precalentar, para llegar con holgura
  espera: 30,                     // minutos que se mantiene el confort si no llega nadie
  duracionCalentarAhora: 60,      // minutos que dura el botón «Calentar ahora»
  diasAprendidos: 9,              // días de datos que lleva el aprendizaje de la rutina
  diasNecesarios: 14,             // días que necesita para dar la rutina por aprendida
  consumoHorarioFijo: 11,         // kWh/día que gastaría la casa con un programador de horario fijo (referencia)
  retrasoRed: 30,                 // minutos que pide la red retrasar el encendido
  toleranciaAusencia: 15,         // minutos de retraso tras la hora de uso antes de avisar de la ausencia
  // Red eléctrica (datos que vendrían de la comercializadora)
  horaPuntaInicio: '18:00',       // franja en la que la electricidad es más cara
  horaPuntaFin: '22:00',
  puntaSoloLaborables: true,      // como en la tarifa doméstica 2.0TD: sábados y domingos no hay hora punta
  evitarHoraPunta: true,          // mover el precalentamiento fuera de la hora punta
  // Contador de consumo (lo que mediría el contador inteligente)
  potenciaCalentar: 2.0,          // kW mientras una habitación sube de temperatura
  potenciaMantener: 0.035,        // kW por cada °C de diferencia con el exterior al mantener la temperatura
                                  // (21 °C dentro y 4 °C fuera -> 0,6 kW)
  prepararResto: true,            // al precalentar, subir también el resto de la casa a mantenimiento
  // Previsión del tiempo (dato externo, p. ej. AEMET)
  previsionExterior: 2,           // °C previstos para las próximas horas
  cambioExterior: 0.02,           // °C por minuto que la temperatura exterior se acerca a la previsión
  maxAdelantoPunta: 60,           // si adelantar por la hora punta obliga a mantener el calor más de estos minutos, no se adelanta
  frioReferencia: 10,             // °C por debajo de los cuales se precalienta antes
  minutosPorGrado: 2,             // minutos de más por cada °C de previsión por debajo de la referencia
  msPorMinuto: 2000,              // milisegundos reales por minuto simulado (0 = en pausa)
};

// horario: rutina aprendida, hora a la que se empieza a usar la habitación cada día de la
// semana [domingo, lunes, …, sábado] (null si ese día no se usa). Es la hora a la que debe estar caliente.
// manual: minutos que quedan de «Calentar ahora» (0 = no se ha pulsado).
const HOY = new Date();

/** Días que tiene un mes (mes de 0 a 11). */
function diasDelMes(mes, anio) {
  return new Date(anio, mes + 1, 0).getDate();
}

/** Consumo inventado pero estable (no cambia al recargar) para el día n del mes. */
function consumoInventado(n, media = 10.5) {
  const total = media * (0.88 + 0.12 * Math.sin(n * 1.7) + 0.06 * Math.cos(n * 3.1));
  const punta = total * (0.08 + 0.05 * Math.sin(n * 2.3));
  return { fuera: +(total - punta).toFixed(1), punta: +punta.toFixed(1) };
}

const estado = {
  minutos: 16 * 60,        // reloj simulado: minutos desde medianoche (16:00)
  dia: HOY.getDay(),       // día de la semana simulado (0 = domingo); empieza en el día real
  fecha: { diaMes: HOY.getDate(), mes: HOY.getMonth(), anio: HOY.getFullYear() },   // fecha simulada
  consumo: { fuera: 4.2, punta: 0 },   // kWh de calefacción de hoy, fuera y dentro de la hora punta
  // Ausencia (se reinicia cada día)
  ausencia: null,          // aviso pendiente: { habitacion, nombre, hora: "17:30", visto }
  vueltaHoy: null,         // hora de vuelta indicada hoy por la familia (minutos), o null
  modoAusencia: false,     // la familia ha dicho que hoy no vuelve
  peticionRed: null,       // petición de la red: { estado: 'pendiente' | 'aceptada' | 'rechazada' | 'caducada', minutos, hasta (minutos) }
  avisados: [],            // avisos ya lanzados hoy ("salon@1050"), para no repetirlos
  // Consumo (kWh) de los días anteriores de este mes, del día 1 a ayer (lo que guardó el contador)
  historial: Array.from({ length: HOY.getDate() - 1 }, (_, i) => consumoInventado(i + 1)),
  // Consumo total del mes anterior (kWh) y cuántos días tuvo
  mesAnterior: {
    total: 9.6 * diasDelMes((HOY.getMonth() + 11) % 12, HOY.getFullYear() - (HOY.getMonth() === 0 ? 1 : 0)),
    dias: diasDelMes((HOY.getMonth() + 11) % 12, HOY.getFullYear() - (HOY.getMonth() === 0 ? 1 : 0)),
  },
  // Datos guardados en el miniservidor (pantalla Privacidad). Los más nuevos primero.
  registro: [
    { id: 4, dia: HOY.getDay(), diaMes: HOY.getDate(), hora: '08:40', tipo: 'presencia', texto: 'Salida · Cocina' },
    { id: 3, dia: HOY.getDay(), diaMes: HOY.getDate(), hora: '08:15', tipo: 'presencia', texto: 'Entrada · Cocina' },
    { id: 2, dia: HOY.getDay(), diaMes: HOY.getDate(), hora: '07:50', tipo: 'presencia', texto: 'Salida · Dormitorios' },
    { id: 1, dia: HOY.getDay(), diaMes: HOY.getDate(), hora: '07:10', tipo: 'temperatura', texto: 'Temperatura de confort · Dormitorios: 20,0 °C' },
  ],
  temperaturaExterior: 4,
  habitaciones: [
    { id: 'salon',       nombre: 'Salón',       ocupada: false, temperatura: 17.0, confort: 21, manual: 0,
      horario: ['13:00', '17:30', '17:30', '17:30', '17:30', '16:00', '17:30'] },
    { id: 'dormitorios', nombre: 'Dormitorios', ocupada: false, temperatura: 16.5, confort: 20, manual: 0,
      horario: ['22:00', '22:30', '22:30', '22:30', '22:30', '23:30', '23:30'] },
    { id: 'despacho',    nombre: 'Despacho',    ocupada: false, temperatura: 16.0, confort: 21, manual: 0,
      horario: [null, '09:00', '09:00', null, '09:00', '09:00', null] },
    { id: 'cocina',      nombre: 'Cocina',      ocupada: false, temperatura: 17.5, confort: 20, manual: 0,
      horario: ['14:00', '20:30', '20:30', '20:30', '20:30', '21:00', '20:30'] },
  ],
};

// Copia del estado inicial para poder reiniciar la simulación
const INICIAL = JSON.stringify({ ajustes, estado });

// Límites de la temperatura de confort que puede elegir la familia (°C)
export const CONFORT_MIN = 15;
export const CONFORT_MAX = 25;

const MAX_REGISTRO = 100;
let siguienteId = 5;

/** Guarda un dato en el registro local (lo que se ve en Privacidad). */
function registrar(tipo, texto) {
  const hora = aHora(estado.minutos);
  const { diaMes } = estado.fecha;
  const ultimo = estado.registro[0];
  // Varios cambios seguidos de la misma cosa en el mismo minuto: se guarda solo el último
  if (ultimo && ultimo.diaMes === diaMes && ultimo.hora === hora && ultimo.tipo === tipo
      && ultimo.texto.split(':')[0] === texto.split(':')[0]) {
    ultimo.texto = texto;
    return;
  }
  estado.registro.unshift({ id: siguienteId++, dia: estado.dia, diaMes, hora, tipo, texto });
  estado.registro.length = Math.min(estado.registro.length, MAX_REGISTRO);
}

/** Datos guardados en casa, del más nuevo al más antiguo. */
export function registro() {
  return estado.registro;
}

/** Borra un dato del registro. */
export function borrarDato(id) {
  estado.registro = estado.registro.filter((d) => d.id !== id);
  avisar();
}

/** Borra todos los datos del registro. */
export function borrarTodosLosDatos() {
  estado.registro = [];
  avisar();
}

function avisar() {
  window.dispatchEvent(new Event('datos-actualizados'));
}

// ---------- Lectura ----------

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

/** true si no hay nadie en ninguna habitación. */
export function casaVacia() {
  return estado.habitaciones.every((h) => !h.ocupada);
}

// ---------- Acciones de la familia ----------

/** Simula que alguien entra o sale de la habitación (lo detectaría el radar). */
export function alternarOcupacion(id) {
  const h = habitacion(id);
  if (!h) return;
  h.ocupada = !h.ocupada;
  registrar('presencia', `${h.ocupada ? 'Entrada' : 'Salida'} · ${h.nombre}`);
  if (h.ocupada) llegaAlguien();
  avisar();
}

/** Alguien ha vuelto: se olvida el aviso y el modo ausencia; la casa vuelve a la rutina. */
function llegaAlguien() {
  estado.ausencia = null;
  estado.modoAusencia = false;
  estado.vueltaHoy = null;
}

/** Sube (+0,5) o baja (-0,5) la temperatura de confort de una habitación. */
export function cambiarConfort(id, incremento) {
  const h = habitacion(id);
  if (!h) return;
  h.confort = Math.min(CONFORT_MAX, Math.max(CONFORT_MIN, h.confort + incremento));
  registrar('temperatura', `Temperatura de confort · ${h.nombre}: ${formatoTemperatura(h.confort)}`);
  avisar();
}

/** Botón «Calentar ahora»: lleva la habitación a su confort durante un rato, aunque esté vacía. */
export function calentarAhora(id) {
  const h = habitacion(id);
  if (!h) return;
  h.manual = ajustes.duracionCalentarAhora;
  registrar('ajuste', `Calentar ahora · ${h.nombre}`);
  avisar();
}

/** Cancela «Calentar ahora». */
export function dejarDeCalentar(id) {
  const h = habitacion(id);
  if (!h) return;
  h.manual = 0;
  avisar();
}

/** Hora a la que termina «Calentar ahora», o null si no está activo. */
export function finCalentarAhora(h) {
  return h.manual > 0 ? aHora(estado.minutos + h.manual) : null;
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

// ---------- Calefacción de cada habitación ----------

const TOLERANCIA = 0.05;   // °C: por debajo se considera que ya está en el objetivo

/**
 * Qué está haciendo ahora la calefacción de una habitación y cuánto consume:
 *   { modo: 'calentando' | 'manteniendo' | 'apagada', kw }
 *   calentando  -> está por debajo del objetivo: potencia máxima
 *   manteniendo -> está en el objetivo: compensa las pérdidas hacia el exterior
 *   apagada     -> está por encima del objetivo y se enfría sola
 */
export function estadoCalefaccion(h) {
  const meta = objetivo(h);
  if (h.temperatura < meta - TOLERANCIA) return { modo: 'calentando', kw: ajustes.potenciaCalentar };
  if (h.temperatura > meta + TOLERANCIA) return { modo: 'apagada', kw: 0 };
  return { modo: 'manteniendo', kw: Math.max(0, ajustes.potenciaMantener * (meta - estado.temperaturaExterior)) };
}

/** Potencia total que consume ahora la calefacción de la casa (kW). */
export function potenciaActual() {
  return estado.habitaciones.reduce((total, h) => total + estadoCalefaccion(h).kw, 0);
}

/** 0.6 -> "0,6 kW" */
export function formatoPotencia(kw) {
  return `${kw.toFixed(1).replace('.', ',')} kW`;
}

// ---------- Petición de la red (comercializadora) ----------

/**
 * Petición de la red: { estado, minutos, hasta: "18:30", activo } o null.
 *   estado: 'pendiente' | 'aceptada' | 'rechazada' | 'caducada' (no se respondió a tiempo)
 *   hasta:  si está pendiente, hora a la que caduca; si se aceptó, hora a la que acaba el retraso
 *   activo: true si se aceptó y el retraso todavía está en vigor
 */
export function peticionRed() {
  const p = estado.peticionRed;
  return p && { ...p, hasta: aHora(p.hasta), activo: retrasoRedActivo() };
}

/** true si se ha aceptado la petición y todavía está en vigor. */
function retrasoRedActivo() {
  return estado.peticionRed?.estado === 'aceptada' && estado.minutos < estado.peticionRed.hasta;
}

/** Panel de simulación: la comercializadora pide retrasar el encendido. */
export function simularPeticionRed() {
  estado.peticionRed = { estado: 'pendiente', minutos: ajustes.retrasoRed, hasta: estado.minutos + ajustes.retrasoRed };
  registrar('red', `Petición de la red: retrasar ${ajustes.retrasoRed} min`);
  avisar();
}

/** La familia acepta o rechaza la petición de la red. */
export function responderPeticionRed(acepta) {
  if (!estado.peticionRed) return;
  estado.peticionRed.estado = acepta ? 'aceptada' : 'rechazada';
  estado.peticionRed.hasta = estado.minutos + estado.peticionRed.minutos;
  registrar('red', acepta ? 'Petición de la red aceptada' : 'Petición de la red rechazada');
  avisar();
}

// ---------- Historial de consumo del mes (pantalla Resumen) ----------

/** Fecha simulada: { diaMes, mes (0-11), anio, diasMes }. */
export function fechaSimulada() {
  const { diaMes, mes, anio } = estado.fecha;
  return { diaMes, mes, anio, diasMes: diasDelMes(mes, anio) };
}

/** Consumo de los días anteriores de este mes: [{ diaMes, fuera, punta, total }], del día 1 a ayer. */
export function historialConsumo() {
  return estado.historial.map((d, i) => ({ ...d, diaMes: i + 1, total: d.fuera + d.punta }));
}

/** Consumo del mes anterior: { total, dias, media }. */
export function mesAnterior() {
  const { total, dias } = estado.mesAnterior;
  return { total, dias, media: dias > 0 ? total / dias : 0 };
}

/** Panel de simulación: inventa los días anteriores de este mes alrededor de un valor medio (kWh/día). */
export function generarHistorial(media) {
  estado.historial = Array.from({ length: estado.fecha.diaMes - 1 }, () => {
    const total = media * (0.85 + Math.random() * 0.3);
    const punta = total * (0.05 + Math.random() * 0.12);
    return { fuera: +(total - punta).toFixed(1), punta: +punta.toFixed(1) };
  });
  avisar();
}

/** Panel de simulación: cambia el consumo total del mes anterior (kWh). */
export function ponerConsumoMesAnterior(total) {
  estado.mesAnterior.total = Math.max(0, total);
  avisar();
}

/** Pasa al día siguiente: el consumo de hoy va al historial y, si acaba el mes, empieza uno nuevo. */
function nuevoDia() {
  estado.historial.push({ ...estado.consumo });
  const f = estado.fecha;
  f.diaMes++;
  if (f.diaMes > diasDelMes(f.mes, f.anio)) {
    const total = estado.historial.reduce((s, d) => s + d.fuera + d.punta, 0);
    estado.mesAnterior = { total, dias: estado.historial.length };
    estado.historial = [];
    f.diaMes = 1;
    f.mes = (f.mes + 1) % 12;
    if (f.mes === 0) f.anio++;
  }
  estado.dia = (estado.dia + 1) % 7;
  Object.assign(estado, { consumo: { fuera: 0, punta: 0 }, ausencia: null, vueltaHoy: null, modoAusencia: false, avisados: [] });
  ajustes.diasAprendidos = Math.min(ajustes.diasNecesarios, ajustes.diasAprendidos + 1);   // un día más de datos
}

// ---------- Aprendizaje de la rutina ----------

/** Progreso del aprendizaje: { dias, total, porcentaje, aprendida }. */
export function aprendizaje() {
  const total = Math.max(1, ajustes.diasNecesarios);
  const dias = Math.min(total, Math.max(0, ajustes.diasAprendidos));
  return { dias, total, porcentaje: Math.round((dias / total) * 100), aprendida: dias >= total };
}

/** Día de la semana simulado (0 = domingo … 6 = sábado). */
export function diaSemana() {
  return estado.dia;
}

/** Minutos desde medianoche de la hora simulada actual. */
export function minutosActuales() {
  return estado.minutos;
}

// ---------- Hora punta y consumo ----------

/** true si ese día de la semana (por defecto, hoy) tiene hora punta. */
export function hayHoraPunta(dia = estado.dia) {
  return !(ajustes.puntaSoloLaborables && (dia === 0 || dia === 6));
}

/** true si la hora (por defecto, la actual) de ese día está dentro de la franja de hora punta. */
export function enHoraPunta(minutos = estado.minutos, dia = estado.dia) {
  return hayHoraPunta(dia)
    && minutos >= aMinutos(ajustes.horaPuntaInicio) && minutos < aMinutos(ajustes.horaPuntaFin);
}

/** Consumo de calefacción de hoy en kWh: { fuera, punta, total, porcentajeFuera }. */
export function consumoHoy() {
  const { fuera, punta } = estado.consumo;
  const total = fuera + punta;
  return { fuera, punta, total, porcentajeFuera: total > 0 ? Math.round((fuera / total) * 100) : 100 };
}

/** Pone a cero el contador de consumo de hoy. */
export function reiniciarConsumo() {
  estado.consumo = { fuera: 0, punta: 0 };
  avisar();
}

// ---------- Ausencia ----------

/** Aviso de ausencia pendiente ({ habitacion, nombre, hora, visto }) o null. */
export function avisoAusencia() {
  return estado.ausencia;
}

/** Resumen para el panel y las pantallas: { aviso, vuelta: "19:00" | null, modoAusencia }. */
export function estadoAusencia() {
  return {
    aviso: estado.ausencia,
    vuelta: estado.vueltaHoy == null ? null : aHora(estado.vueltaHoy),
    modoAusencia: estado.modoAusencia,
  };
}

/** La familia indica a qué hora vuelve hoy: se precalienta para esa hora. */
export function indicarHoraVuelta(hora) {
  estado.vueltaHoy = aMinutos(hora);
  registrar('ausencia', `Hora de vuelta indicada: ${hora}`);
  estado.ausencia = null;
  estado.modoAusencia = false;
  avisar();
}

/** La familia dice que hoy no vuelve: toda la casa en ahorro hasta que llegue alguien. */
export function noVolvemosHoy() {
  estado.modoAusencia = true;
  registrar('ausencia', 'Hoy no volvemos');
  estado.ausencia = null;
  avisar();
}

/** La familia ha visto la notificación (deja de mostrarse, pero el aviso sigue). */
export function marcarAvisoVisto() {
  if (estado.ausencia && !estado.ausencia.visto) {
    estado.ausencia.visto = true;
    avisar();
  }
}

/** Panel de simulación: borra el aviso, la hora de vuelta y el modo ausencia. */
export function quitarAusencia() {
  estado.ausencia = null;
  estado.modoAusencia = false;
  estado.vueltaHoy = null;
  avisar();
}

/**
 * Panel de simulación: nadie vuelve a su hora. Vacía la casa y avanza el reloj
 * hasta que salta el siguiente aviso. Devuelve false si hoy no queda ninguno.
 */
export function simularNoVuelven() {
  for (const h of estado.habitaciones) h.ocupada = false;
  estado.modoAusencia = false;
  let limite = null;
  for (const h of estado.habitaciones) {
    const uso = usoEfectivo(h);
    if (uso == null || estado.avisados.includes(`${h.id}@${uso}`)) continue;
    const l = uso + ajustes.toleranciaAusencia;
    if (l >= estado.minutos && (limite == null || l < limite)) limite = l;
  }
  if (limite == null) { avisar(); return false; }
  avanzar(Math.max(1, limite - estado.minutos));
  return true;
}

/** Cada minuto: si pasó la hora de uso (más la tolerancia) y la casa sigue vacía, lanza el aviso. */
function comprobarAusencia() {
  if (!casaVacia() || estado.ausencia || estado.modoAusencia) return;
  for (const h of estado.habitaciones) {
    const uso = usoEfectivo(h);
    if (uso == null) continue;
    const clave = `${h.id}@${uso}`;
    const limite = uso + ajustes.toleranciaAusencia;
    if (estado.avisados.includes(clave) || estado.minutos < limite || estado.minutos >= limite + 60) continue;
    estado.avisados.push(clave);
    estado.ausencia = { habitacion: h.id, nombre: h.nombre, hora: aHora(uso), visto: false };
    registrar('ausencia', `Aviso de ausencia: nadie volvió a las ${aHora(uso)}`);
    return;
  }
}

/** Hora de uso de hoy en minutos: la habitual, o la hora de vuelta indicada si es más tarde. */
function usoEfectivo(h) {
  if (!horaUso(h)) return null;
  const uso = aMinutos(horaUso(h));
  return estado.vueltaHoy != null && uso < estado.vueltaHoy ? estado.vueltaHoy : uso;
}

// ---------- Precalentamiento ----------

/** Hora de uso habitual de una habitación un día de la semana (por defecto, hoy), o null. */
export function horaUso(h, dia = estado.dia) {
  return h.horario[dia] ?? null;
}

/**
 * Minutos que tarda la habitación en llegar a su confort. Se calcula desde la
 * temperatura de ahorro (el peor caso) para que la hora de encendido sea estable
 * y no cambie mientras la habitación se va calentando.
 */
function antelacion(h) {
  const grados = Math.max(0, h.confort - ajustes.temperaturaAhorro);
  return Math.ceil(grados / Math.max(ajustes.velocidad, 0.01)) + ajustes.margen + minutosPorFrio();
}

/** Minutos de más que se precalienta por la previsión de frío (#37). */
export function minutosPorFrio() {
  return Math.round(Math.max(0, ajustes.frioReferencia - ajustes.previsionExterior) * ajustes.minutosPorGrado);
}

/**
 * Estado del precalentamiento de una habitación:
 *   null -> ese día no se usa
 *   dia: día de la semana (por defecto, hoy). Para otro día solo se calcula el plan (fase 'otroDia').
 *   {
 *     fase: 'pendiente' | 'activo' | 'terminado'
 *           | 'pausado' (estaba encendido y lo para un aviso de ausencia, el modo ausencia o la red)
 *           | 'otroDia' (plan de otro día de la semana),
 *     porRed: true si la pausa es por una petición de la red aceptada,
 *     encendido: "16:35",   hora a la que se enciende
 *     normal: "16:35",      hora a la que se encendería sin tener en cuenta la hora punta
 *     uso: "17:30",         hora de uso de hoy (la habitual o la hora de vuelta indicada)
 *     cambiadoHoy: false,   true si la hora de uso es la de vuelta indicada hoy
 *     listo: "17:30",       hora a la que estará a la temperatura de confort
 *     minutos: 55,          minutos que tarda en calentarse
 *     ajuste: null | 'adelantado' | 'retrasado' | 'enPunta'   (por la hora punta)
 *   }
 *
 * Si el precalentamiento coincide con la hora punta y ajustes.evitarHoraPunta está activo:
 *   - se encendería dentro de la punta y se usa después -> 'retrasado': se enciende al acabar la punta;
 *   - se usa como mucho ajustes.maxAdelantoPunta min después de empezar la punta -> 'adelantado':
 *     se calienta para estar listo al empezar la punta y allí solo se mantiene;
 *   - en otro caso -> 'enPunta': se enciende a su hora (adelantar obligaría a mantener el calor demasiado).
 */
export function precalentamiento(h, dia = estado.dia) {
  const base = horaUso(h, dia);
  if (!base) return null;
  const hoy = dia === estado.dia;
  const uso = hoy ? usoEfectivo(h) : aMinutos(base);
  const minutos = antelacion(h);
  const normal = uso - minutos;
  let encendido = normal;
  let listo = uso;
  let ajuste = null;

  if (ajustes.evitarHoraPunta && hayHoraPunta(dia)) {
    const inicio = aMinutos(ajustes.horaPuntaInicio);
    const fin = aMinutos(ajustes.horaPuntaFin);
    const solapa = normal < fin && uso > inicio;
    if (solapa && uso > fin && normal >= inicio) {
      encendido = fin;
      listo = fin + minutos;
      ajuste = 'retrasado';
    } else if (solapa && uso - inicio <= ajustes.maxAdelantoPunta) {
      // Se usa al principio de la punta: se calienta antes y solo se mantiene un rato
      encendido = inicio - minutos;
      listo = inicio;
      ajuste = 'adelantado';
    } else if (solapa) {
      // Adelantar obligaría a mantener el calor demasiado tiempo: se enciende a su hora
      ajuste = 'enPunta';
    }
  }

  let fase = 'pendiente';
  if (!hoy) fase = 'otroDia';
  else if (estado.minutos >= Math.max(uso, listo) + ajustes.espera) fase = 'terminado';
  else if (estado.minutos >= encendido) fase = 'activo';
  // Aviso de ausencia, modo ausencia o petición de la red: solo se pausa lo que ya estaba encendido
  const pausa = estado.ausencia || estado.modoAusencia || retrasoRedActivo();
  if (fase === 'activo' && pausa) fase = 'pausado';
  return {
    fase, ajuste, minutos, porRed: retrasoRedActivo(), uso: aHora(uso), cambiadoHoy: hoy && uso !== aMinutos(base),
    encendido: aHora(encendido), normal: aHora(normal), listo: aHora(listo),
  };
}

/** true si la habitación se está calentando antes de que llegue alguien. */
export function precalentando(h) {
  return !h.ocupada && precalentamiento(h)?.fase === 'activo';
}

/**
 * Temperatura a la que la calefacción lleva la habitación:
 *   ocupada, «Calentar ahora» o precalentando -> su confort
 *   vacía con gente en casa           -> mantenimiento
 *   casa vacía preparándose (opción)  -> mantenimiento
 *   casa vacía                        -> ahorro
 */
export function objetivo(h) {
  if (h.ocupada || h.manual > 0 || precalentando(h)) return h.confort;
  if (!casaVacia()) return ajustes.temperaturaMantenimiento;
  if (ajustes.prepararResto && estado.habitaciones.some(precalentando)) return ajustes.temperaturaMantenimiento;
  return ajustes.temperaturaAhorro;
}

// ---------- Bucle de simulación ----------

/** Avanza la simulación: el reloj y la temperatura de cada habitación. */
function avanzar(minutos) {
  for (let i = 0; i < minutos; i++) {
    estado.minutos = (estado.minutos + 1) % 1440;
    if (estado.minutos === 0) nuevoDia();
    // La temperatura exterior se acerca poco a poco a la previsión
    const haciaPrevision = ajustes.previsionExterior - estado.temperaturaExterior;
    estado.temperaturaExterior += Math.sign(haciaPrevision) * Math.min(ajustes.cambioExterior, Math.abs(haciaPrevision));
    // Una petición de la red sin responder caduca cuando pasa su tiempo
    if (estado.peticionRed?.estado === 'pendiente' && estado.minutos >= estado.peticionRed.hasta) {
      estado.peticionRed.estado = 'caducada';
    }
    comprobarAusencia();
    const franja = enHoraPunta() ? 'punta' : 'fuera';
    for (const h of estado.habitaciones) {
      if (h.manual > 0) h.manual--;
      const meta = objetivo(h);
      const diferencia = meta - h.temperatura;
      estado.consumo[franja] += estadoCalefaccion(h).kw / 60;   // kWh de este minuto

      if (diferencia > 0) {
        // Calentando: la calefacción la sube a velocidad fija hasta el objetivo
        h.temperatura += Math.min(ajustes.velocidad, diferencia);
      } else {
        // Enfriando (ley de Newton): pierde calor hacia el exterior, sin bajar del objetivo
        // (al llegar al objetivo la calefacción compensa las pérdidas y la mantiene)
        const perdida = Math.max(0, ajustes.perdidas * (h.temperatura - estado.temperaturaExterior));
        h.temperatura = Math.max(meta, h.temperatura - perdida);
      }
    }
  }
  avisar();
}

// 1 minuto simulado cada ajustes.msPorMinuto; en pausa solo se comprueba si se reanuda
function bucle() {
  if (ajustes.msPorMinuto > 0) {
    avanzar(1);
    setTimeout(bucle, ajustes.msPorMinuto);
  } else {
    setTimeout(bucle, 250);
  }
}
setTimeout(bucle, ajustes.msPorMinuto || 250);

// ---------- Cambios desde el panel de simulación ----------

/** Cambia una variable de `ajustes`. */
export function cambiarAjuste(clave, valor) {
  if (!(clave in ajustes)) return;
  ajustes[clave] = valor;
  avisar();
}

/**
 * Pone el reloj simulado en una hora del mismo día, p. ej. "17:30".
 * Hacia delante se simula minuto a minuto (temperaturas, consumo, avisos), como «+15 min».
 * Hacia atrás solo se mueve el reloj y se olvidan los avisos de ausencia, para poder repetir la demo.
 */
export function ponerHora(hora) {
  const destino = aMinutos(hora);
  if (destino > estado.minutos) {
    avanzar(destino - estado.minutos);
    return;
  }
  estado.minutos = destino;
  estado.avisados = [];
  estado.ausencia = null;
  avisar();
}

/** Cambia la temperatura exterior simulada. */
export function ponerTemperaturaExterior(grados) {
  estado.temperaturaExterior = grados;
  avisar();
}

/** Cambia la temperatura actual de una habitación. */
export function ponerTemperatura(id, grados) {
  const h = habitacion(id);
  if (!h) return;
  h.temperatura = Math.round(grados * 10) / 10;
  avisar();
}

/** Cambia la hora de uso de una habitación un día de la semana (por defecto, hoy). */
export function ponerHoraUso(id, hora, dia = estado.dia) {
  const h = habitacion(id);
  if (!h) return;
  h.horario[dia] = hora || null;
  avisar();
}

/** Vuelve al estado del principio. Avisa con 'simulacion-reiniciada' para que las pantallas vuelvan a hoy. */
export function reiniciar() {
  const copia = JSON.parse(INICIAL);
  Object.assign(ajustes, copia.ajustes);
  Object.assign(estado, copia.estado);
  window.dispatchEvent(new Event('simulacion-reiniciada'));
  avisar();
}

/** 17.0 -> "17,0 °C" */
export function formatoTemperatura(grados) {
  return `${grados.toFixed(1).replace('.', ',')} °C`;
}
