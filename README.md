# RutinIA – Prototipo de interfaz

Prototipo funcional de la aplicación móvil de **RutinIA**, un sistema IoT que aprende la rutina
de la familia con un radar mmWave y precalienta la vivienda con la antelación justa.
Los datos de los sensores son **simulados**.

Proyecto de la asignatura *Innovación y Emprendimiento en IoT* (Máster en IoT, USC, 2026/27).
Equipo: Manuel Estévez, Federico Mahy.

## Ejecutar en local
Abrir `index.html` con un servidor local, por ejemplo:

    python3 -m http.server 8000

y visitar http://localhost:8000 (usar la vista móvil del navegador: F12 → Ctrl+Shift+M).

## Versión publicada
https://manuelestevezpapa.github.io/rutinia-app/

## Flujo de trabajo
- Una rama por tarea de Taiga: `tarea/TG-<número>-<descripción>`.
- Mensajes de commit que empiezan por la referencia de Taiga: `TG-34 Aviso de casa vacía`.
- Todo entra en `main` mediante pull request revisada por el otro miembro.

## Estructura del código
| Archivo | Qué hace |
|---|---|
| `index.html` | Página única: contenedor `#pantalla` y barra de navegación inferior |
| `css/estilos.css` | Colores y tipografía del mockup (variables CSS) y clases reutilizables |
| `js/app.js` | Navegación: cada ruta `#/...` muestra una pantalla de `js/pantallas/` |
| `js/datos.js` | Servicio de datos simulados |
| `js/pantallas/*.js` | Una pantalla por archivo |
| `manifest.json`, `service-worker.js`, `icons/` | PWA: app instalable en el móvil |

### Rutas
| Ruta | Pantalla | Pestaña activa |
|---|---|---|
| `#/inicio` | `inicio.js` | Inicio |
| `#/rutina` | `rutina.js` | Rutina |
| `#/privacidad` | `privacidad.js` | Privacidad |
| `#/resumen` | `resumen.js` | Resumen |
| `#/habitacion/<id>` | `detalle.js` | Inicio |
| `#/ausencia` | `ausencia.js` | — (sin barra) |
| `#/aviso-red` | `avisoRed.js` | Inicio |

### Cómo se hace una pantalla
Cada archivo de `js/pantallas/` exporta:

```js
export const tab = 'inicio';            // pestaña activa, o null para ocultar la barra
export const refrescar = false;         // opcional: no repintar al cambiar los datos

export function render(contenedor, params) {
  contenedor.innerHTML = `<h1 class="titulo">…</h1>`;
  // después, añadir los listeners de los botones:
  // contenedor.querySelector('#mi-boton').addEventListener('click', …);
}
```

- Para ir a otra pantalla: un enlace `<a href="#/habitacion/salon">` o `navegar('/habitacion/salon')` (importado de `js/app.js`).
- Clases disponibles: `titulo`, `subtitulo`, `texto`, `nota`, `secundario`, `destacado`, `alerta`, `tarjeta`, `aviso`, `boton`, `boton--secundario`, `boton--peligro`, `punto`, `punto--ocupada`, `pila`, `mt-8`, `mt-16`, `mt-24`.
- Cuando `js/datos.js` cambie los datos, debe lanzar `window.dispatchEvent(new Event('datos-actualizados'))`: la pantalla visible se repinta sola.
- Si se añade un archivo nuevo, hay que añadirlo también a `ARCHIVOS` en `service-worker.js` y subir su `VERSION`.
