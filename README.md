# Resolvedor de investigación — Thaumcraft 4

Una pequeña herramienta web para resolver conexiones de aspectos en la mesa de investigación de Thaumcraft 4.

La app genera un tablero hexagonal, permite bloquear celdas que no existen en tu mesa, ubicar aspectos fijos y calcular combinaciones válidas para completar la ruta de investigación.

## ¿Qué hace?

- Genera tableros hexagonales con el radio que quieras.
- Permite bloquear o desbloquear celdas del tablero.
- Arrastrás aspectos a las celdas para fijarlos.
- Resuelve conexiones entre aspectos fijos usando el árbol de combinaciones del juego.
- Muestra resultados alternativos y permite navegar entre ellos.
- Incluye un árbol visual de aspectos y compatibilidad con aspectos extra de mods.
- Funciona como PWA para uso sencillo en navegador.

## Capturas

- `screenshot1.png`
- `screenshot2.png`

## Requisitos

- Navegador moderno con soporte para JavaScript.
- Para cargar `aspects.json` correctamente, conviene servir el proyecto desde un servidor local en vez de abrir el archivo estático directamente.

## Inicio rápido

Desde la raíz del proyecto, ejecutá:

```bash
python -m http.server 8000
```

Luego abrí en el navegador:

```text
http://localhost:8000
```

También podés usar cualquier otro servidor HTTP estático si preferís.

## Estructura del proyecto

```text
.
├── app.js                # lógica del resolvedor y del árbol de aspectos
├── aspects.json          # definiciones de aspectos y combinaciones
├── aspects/              # íconos SVG/PNG de aspectos
├── index.html            # interfaz principal
├── styles.css            # estilos visuales
├── manifest.json         # configuración PWA
├── service-worker.js     # cache del sitio
├── screenshot1.png
├── screenshot2.png
├── icon-256.png
├── icon-512.png
└── README.md
```

## Cómo usarlo

1. Ajustá el radio del tablero.
2. Marcá las celdas que no estén en tu mesa.
3. Arrastrá los aspectos hasta las celdas que correspondan.
4. Las conexiones se recalculan automáticamente cada vez que modificás el tablero.
5. Revisá los resultados y navegá entre soluciones.
6. En la pestaña “Árbol de aspectos”, podés ver cómo se componen los elementos.

## Personalización

El archivo `aspects.json` define el grafo de combinaciones. Si necesitás agregar un aspecto extra o un mod adicional, podés editar la sección `extraAspects`:

```json
"NombreDelAspecto": {
  "comps": ["AspectoA", "AspectoB"],
  "mod": "Nombre del mod"
}
```

Esto permite ampliar la base de aspectos sin cambiar la lógica del solver.

## Notas

- La aplicación está pensada para uso local y no requiere build ni dependencias externas de Node.
- El sitio se comporta como una app ligera y portable, ideal para consultar al jugar.

## Licencia

Este proyecto se distribuye como código de uso libre para fines personales y de utilidad en el juego. Revisá el repositorio y los archivos del proyecto para ver el alcance exacto del uso permitido.
