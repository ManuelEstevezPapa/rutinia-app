// Pantalla «Detalle de habitación» · ruta #/habitacion/<id> · historias de Taiga: #12, #13, #14, #15, #19
// Esqueleto provisional: se sustituye en la tarea de implementación de esta pantalla.

export const tab = 'inicio';   // pestaña activa de la barra

export function render(contenedor, [id]) {
  contenedor.innerHTML = `
    <h1 class="titulo">Detalle de habitación</h1>
    <p class="texto secundario mt-8">Pantalla en construcción.</p>
    <p class="nota secundario mt-8">Habitación: ${id}</p>`;
}
