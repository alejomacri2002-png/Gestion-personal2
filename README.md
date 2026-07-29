# Libro — Gestor de Gastos Personales

Aplicación web para administrar las finanzas personales de un usuario:
registrar ingresos y gastos, organizarlos por categorías, y visualizar
el estado de las cuentas mediante reportes y estadísticas.

Todo el proyecto funciona **100% en el navegador**, sin backend ni
build step: se abre `index.html` y ya está.

## Módulos

- **Dashboard** — balance actual, ingresos/gastos del mes, gráfico de
  gasto por categoría y últimos movimientos.
- **Movimientos** — alta, edición, eliminación, búsqueda y filtrado de
  movimientos, con exportación a CSV.
- **Categorías** — gestión de categorías de ingreso y de gasto, cada
  una con un color identificador.
- **Reportes** — resumen mensual de ingresos, gastos y saldo.
- **Estadísticas** — tendencia de ingresos vs. gastos (últimos 6
  meses) y distribución histórica de gastos por categoría.
- **Configuración** — modo oscuro, símbolo de moneda y borrado de
  datos.

## Funcionalidades implementadas

| Código | Función                          |
|--------|-----------------------------------|
| F001   | Registrar ingreso                 |
| F002   | Registrar gasto                   |
| F003   | Editar movimiento                 |
| F004   | Eliminar movimiento                |
| F005   | Buscar movimiento (por descripción)|
| F006   | Filtrar movimientos (tipo, categoría, mes) |
| F007   | Exportar CSV                      |
| F008   | Mostrar gráficos (Chart.js)       |
| F009   | Calcular balance                  |
| F010   | Guardar datos en LocalStorage     |

## Tecnologías

- HTML5 semántico
- CSS3 (variables custom, grid, flexbox, tema claro/oscuro)
- JavaScript ES6 (sin frameworks)
- [Chart.js](https://www.chartjs.org/) para los gráficos (vía CDN)

## Estructura de archivos

```
index.html    Estructura y contenido de todas las vistas y modales
style.css     Sistema de diseño, layout responsive y tema claro/oscuro
storage.js    Persistencia en LocalStorage y lógica de datos (CRUD, cálculos, CSV)
charts.js     Renderizado de gráficos con Chart.js
script.js     Controlador de la app: navegación, formularios, eventos
README.md     Este archivo
```

`storage.js` no conoce el DOM (es la capa de datos), `charts.js` sólo
sabe dibujar gráficos a partir de datos ya calculados, y `script.js`
es el único que conecta ambos con la interfaz. Esta separación hace
que cada archivo se pueda leer y modificar de forma independiente.

## Datos y privacidad

Todos los datos (movimientos, categorías, configuración) se guardan
en el `LocalStorage` del navegador, bajo las claves:

- `gestorGastos.movimientos`
- `gestorGastos.categorias`
- `gestorGastos.configuracion`

Nada se envía a ningún servidor. Borrar los datos del sitio en el
navegador (o usar el botón "Borrar todo" en Configuración) elimina
toda la información guardada.

## Cómo usarlo

1. Descargá o cloná la carpeta del proyecto.
2. Abrí `index.html` en cualquier navegador moderno (Chrome, Firefox,
   Edge, Safari).
3. Empezá a registrar movimientos desde el botón **"+ Nuevo
   movimiento"**.

No requiere instalación, servidor ni conexión a internet — salvo la
primera carga, que trae Chart.js y las tipografías desde un CDN.

## Categorías por defecto

La aplicación arranca con un set de categorías predefinidas (Salario,
Freelance, Alimentación, Transporte, Vivienda, Salud, Entretenimiento,
Educación, entre otras), que se pueden editar, ampliar o eliminar
libremente desde el módulo **Categorías**.

## Diseño

El diseño toma como referencia visual el lenguaje de un libro
contable: tipografía serif de carácter (Fraunces) para los títulos,
una fuente monoespaciada (IBM Plex Mono) para los montos —como una
calculadora o una planilla— y una paleta cálida de papel y tinta con
un acento dorado, tipo sello. Incluye modo oscuro completo y es
responsive desde escritorio hasta mobile.
