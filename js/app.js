// =====================================================================
// RutinIA · Navegación entre pantallas (enrutado por #hash)
//
// Cada pantalla es un módulo de js/pantallas/ que exporta:
//   tab        -> pestaña activa de la barra ('inicio', 'rutina', 'privacidad',
//                 'resumen') o null para ocultar la barra.
//   render(contenedor, params) -> pinta la pantalla dentro de `contenedor`.
//                 `params` son los grupos capturados en la ruta (p. ej. [id]).
//   refrescar  -> (opcional) false si la pantalla NO debe repintarse sola
//                 cuando cambian los datos simulados (p. ej. tiene formularios).
// =====================================================================

import * as inicio from './pantallas/inicio.js';
import * as rutina from './pantallas/rutina.js';
import * as privacidad from './pantallas/privacidad.js';
import * as resumen from './pantallas/resumen.js';
import * as detalle from './pantallas/detalle.js';
import * as ausencia from './pantallas/ausencia.js';
import * as avisoRed from './pantallas/avisoRed.js';
import './avisos.js';       // notificaciones (aviso de ausencia)
import './simulacion.js';   // panel ⚙ para cambiar las variables de la simulación

const RUTAS = [
  { patron: /^\/inicio$/,                pantalla: inicio },
  { patron: /^\/rutina$/,                pantalla: rutina },
  { patron: /^\/privacidad$/,            pantalla: privacidad },
  { patron: /^\/resumen$/,               pantalla: resumen },
  { patron: /^\/habitacion\/([\w-]+)$/,  pantalla: detalle },
  { patron: /^\/ausencia$/,              pantalla: ausencia },
  { patron: /^\/aviso-red$/,             pantalla: avisoRed },
];
const RUTA_INICIAL = '/inicio';

const contenedor = document.getElementById('pantalla');
const barra = document.getElementById('barra');
let actual = null;   // { pantalla, params } de la ruta mostrada

/** Navega a una ruta, p. ej. navegar('/habitacion/salon'). */
export function navegar(ruta) {
  location.hash = '#' + ruta;
}

function mostrar({ subir = true } = {}) {
  const ruta = location.hash.slice(1) || RUTA_INICIAL;

  for (const { patron, pantalla } of RUTAS) {
    const coincidencia = ruta.match(patron);
    if (!coincidencia) continue;

    const tab = pantalla.tab ?? null;
    document.body.classList.toggle('sin-barra', !tab);
    for (const enlace of barra.querySelectorAll('a')) {
      enlace.classList.toggle('activa', enlace.dataset.tab === tab);
    }

    actual = { pantalla, params: coincidencia.slice(1) };
    pantalla.render(contenedor, actual.params);
    if (subir) window.scrollTo(0, 0);
    return;
  }

  navegar(RUTA_INICIAL);   // ruta desconocida
}

window.addEventListener('hashchange', () => mostrar());

// Cuando js/datos.js cambie los datos simulados, debe lanzar:
//   window.dispatchEvent(new Event('datos-actualizados'));
// y la pantalla visible se repinta sin moverse de sitio.
window.addEventListener('datos-actualizados', () => {
  if (actual && actual.pantalla.refrescar !== false) mostrar({ subir: false });
});

mostrar();

// PWA: permite instalar la app y abrirla sin conexión
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('service-worker.js'));
}
