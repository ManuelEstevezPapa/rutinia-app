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
