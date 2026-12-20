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

## Qué hace el prototipo
Todo funciona en el navegador, sin backend: los sensores, la red eléctrica y el contador se simulan en `js/datos.js`.

| Pantalla | Qué muestra | Tareas de Taiga |
|---|---|---|
| Inicio | Estado de la casa, una tarjeta por habitación (ocupación, temperatura, objetivo, qué hace la calefacción y cuánto consume), avisos (casa vacía, precalentamiento, ausencia, petición de la red) y consumo de hoy | TG-33, TG-34, TG-35, TG-36, TG-31, TG-50 |
| Detalle de habitación | Temperatura, confort con − y +, «Calentar ahora» y «¿Por qué se encenderá?» | TG-38, TG-30, TG-41, TG-49, TG-40 |
| (lógica en `datos.js`) | Precalentamiento con previsión del tiempo, franja de hora punta y encendido fuera de la punta | TG-36, TG-37, TG-32, TG-39 |
| Rutina | Progreso del aprendizaje y línea de tiempo de 24 h con el horario de cada habitación, por día de la semana; al pasar por encima (o tocar) un punto se ve la hora | TG-48 |
| Privacidad | Datos guardados en casa, con borrado por fila o de todo | TG-42, TG-43 |
| Resumen (mensual) | Consumo del mes en curso día a día, ahorro frente a un horario fijo, comparación con el mes anterior y % fuera de la hora punta | TG-47 |
| Hora de vuelta (`#/ausencia`) | Indicar a qué hora se vuelve hoy o «Hoy no volvemos» | TG-44, TG-45, TG-46 |
| Aviso de la red (`#/aviso-red`) | Petición de la compañía eléctrica para retrasar el encendido | TG-28, TG-29, TG-51 |

## Modelo de la simulación (`js/datos.js`)
- **Reloj:** 1 minuto simulado cada 2 s reales (se puede pausar o acelerar).
- **Objetivo de cada habitación:** confort si está ocupada, con «Calentar ahora» o precalentando; mantenimiento (18 °C) si está vacía pero hay alguien en casa; ahorro (16 °C) si la casa está vacía.
- **Temperatura:** sube `velocidad` °C/min al calentar; al enfriarse baja `k × (interior − exterior)` °C/min (ley de Newton) sin bajar del objetivo.
- **Precalentamiento:** cada habitación tiene una hora de uso para cada día de la semana (`horario`, la «rutina aprendida»). Se enciende `(confort − ahorro) / velocidad + margen + minutos por frío` antes; los minutos por frío salen de la **previsión del tiempo** (2 min por cada °C previsto por debajo de 10 °C). Al precalentar, el resto de la casa sube a mantenimiento. Si cae en la hora punta se adelanta (para estar caliente al empezar la punta) o se retrasa (al acabar la punta).
- **Ausencia:** si pasa la hora de uso + tolerancia y la casa sigue vacía, salta el aviso y se pausa el precalentamiento hasta que se indique la hora de vuelta o llegue alguien.
- **Exterior:** se acerca poco a poco a la previsión (`cambioExterior` °C/min).
- **Hora punta:** solo de lunes a viernes (como en la tarifa doméstica 2.0TD), configurable en el panel. Se adelanta el encendido solo si la habitación se usa al principio de la punta (como mucho `maxAdelantoPunta` min de mantener); si no, se enciende a su hora.
- **Ausencia y petición de la red:** pausan solo los precalentamientos que ya estaban encendidos. Una petición sin responder caduca al pasar su tiempo.
- **Día de la semana:** simulado; empieza en el día real y avanza a medianoche.
- **Consumo:** calentando = potencia máxima; manteniendo = kW por °C de diferencia con el exterior; enfriándose = 0. Se reparte entre fuera y dentro de la hora punta y a medianoche pasa al historial del mes.
- **Fecha:** simulada; empieza en la fecha real y avanza a medianoche. Al acabar el mes, su consumo pasa a ser el «mes anterior» y el historial empieza de cero. Los días anteriores del mes en curso son inventados.

## Panel de simulación (botón ⚙)
No forma parte de la app real: sirve para cambiar todo lo que en la realidad vendría de sensores o del exterior. Está ordenado de lo que más se toca a lo que menos (las tres primeras secciones empiezan abiertas):
1. **Reloj:** hora, velocidad o pausa, +15 min, +1 h.
2. **Sensores de presencia y temperatura:** por habitación, ocupada, forzar temperatura y estado (precalentando, enciende a las…, en pausa…).
3. **Familia:** simular que no vuelven a su hora, quitar ausencia y retraso antes del aviso.
4. **Tiempo exterior y previsión:** temperatura exterior, previsión y velocidad a la que el exterior se acerca a ella.
5. **Red eléctrica:** franja de hora punta, «solo de lunes a viernes», simular una petición y minutos de retraso que pide.
6. **Contador de consumo:** consumo actual y de hoy, poner a 0, inventar los días anteriores del mes, consumo del mes anterior y consumo de referencia con horario fijo.
7. **Rutina aprendida:** día que se edita, hora de uso de cada habitación ese día y días de aprendizaje.
8. **La casa (física):** velocidad de calentamiento, pérdidas k y potencias.
9. **Decisiones de RutinIA:** temperaturas de ahorro y mantenimiento, margen, efecto de la previsión, evitar la hora punta, espera y «Calentar ahora».

Al final, **Reiniciar simulación**.

**Para una demo:** abrir ⚙, poner «En pausa» y avanzar con «+15 min» o escribir una hora: hacia delante se simula minuto a minuto; hacia atrás solo se mueve el reloj y se olvidan los avisos de ausencia, para poder repetir la demo.

## Supuestos y limitaciones
- Las reglas de `js/datos.js` (precalentamiento, hora punta, ausencia…) sustituyen a la IA que en el producto real aprendería la rutina y tomaría estas decisiones: aquí solo sirven para que la interfaz muestre casos creíbles.
- La calefacción se modela como **eléctrica** (kW, hora punta, peticiones de la red). Con caldera de gas o gasóleo la hora punta de la luz casi no afecta.
- Las horas que cruzan la medianoche (hora de uso o de vuelta después de las 00:00, hora punta tipo 22:00–02:00) no están contempladas.
- La pantalla visible se repinta cada minuto simulado; para pulsar con calma, poner el reloj en pausa.
- El tiempo de precalentamiento se calcula siempre desde la temperatura de ahorro (peor caso), aunque la habitación esté más caliente.

## Estructura del código
| Archivo | Qué hace |
|---|---|
| `index.html` | Página única: contenedor `#pantalla` y barra de navegación inferior |
| `css/estilos.css` | Colores y tipografía del mockup (variables CSS) y clases reutilizables |
| `js/app.js` | Navegación: cada ruta `#/...` muestra una pantalla de `js/pantallas/` |
| `js/datos.js` | Estado simulado de la casa, variables de la simulación (`ajustes`) y toda la lógica |
| `js/simulacion.js` | Panel ⚙ de simulación (no es parte de la app real) |
| `js/componentes.js` | Piezas de interfaz comunes (etiqueta de la calefacción, nombre del día) |
| `js/avisos.js` | Notificación del móvil simulada (aviso de ausencia) |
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
| `#/ausencia` | `ausencia.js` (Hora de vuelta) | — (sin barra) |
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
