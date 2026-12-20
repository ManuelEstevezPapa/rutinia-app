// =====================================================================
// RutinIA · Piezas de interfaz que usan varias pantallas
// =====================================================================

import { estadoCalefaccion, formatoPotencia } from './datos.js';

const TEXTO_MODO = { calentando: 'Calentando', manteniendo: 'Manteniendo', apagada: 'Apagada' };

/** Etiqueta con lo que hace la calefacción de la habitación y su consumo actual. */
export function etiquetaCalefaccion(h) {
  const { modo, kw } = estadoCalefaccion(h);
  return `<span class="estado-calefaccion estado-calefaccion--${modo}">${TEXTO_MODO[modo]} · ${formatoPotencia(kw)}</span>`;
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** 6 -> "sábado" */
export function nombreDia(numero) {
  return DIAS[((numero % 7) + 7) % 7];
}
