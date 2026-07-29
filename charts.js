/* =========================================================
   charts.js
   Renderizado de gráficos con Chart.js (F008).
   Cada función crea o actualiza una instancia de Chart y la
   guarda en el objeto Charts para poder destruirla/redibujarla
   cuando cambian los datos o el tema.
   ========================================================= */

const Charts = {
  instancias: {},

  /** Lee los colores actuales de tema desde las variables CSS. */
  obtenerColoresTema() {
    const estilos = getComputedStyle(document.documentElement);
    return {
      ink: estilos.getPropertyValue('--ink').trim(),
      inkSoft: estilos.getPropertyValue('--ink-soft').trim(),
      line: estilos.getPropertyValue('--line').trim(),
      paperRaised: estilos.getPropertyValue('--paper-raised').trim(),
      forest: estilos.getPropertyValue('--forest').trim(),
      brick: estilos.getPropertyValue('--brick').trim(),
      gold: estilos.getPropertyValue('--gold').trim(),
      fontBody: "Inter, sans-serif",
      fontMono: "'IBM Plex Mono', monospace",
    };
  },

  destruir(clave) {
    if (this.instancias[clave]) {
      this.instancias[clave].destroy();
      delete this.instancias[clave];
    }
  },

  /**
   * Dona de gasto por categoría.
   * @param {string} canvasId
   * @param {Array<{nombre:string, color:string, total:number}>} datos
   */
  renderizarDona(canvasId, datos, monedaFmt) {
    this.destruir(canvasId);
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const colores = this.obtenerColoresTema();

    if (!datos.length) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    this.instancias[canvasId] = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: datos.map((d) => d.nombre),
        datasets: [{
          data: datos.map((d) => d.total),
          backgroundColor: datos.map((d) => d.color),
          borderColor: colores.paperRaised,
          borderWidth: 2,
          hoverOffset: 6,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: colores.inkSoft,
              font: { family: colores.fontBody, size: 11 },
              padding: 12,
              usePointStyle: true,
              pointStyle: 'circle',
            },
          },
          tooltip: {
            callbacks: {
              label: (item) => ` ${item.label}: ${monedaFmt(item.raw)}`,
            },
          },
        },
      },
    });
  },

  /**
   * Barras/línea combinadas de ingresos vs. gastos por mes.
   * @param {string} canvasId
   * @param {Array<{mes:string, ingresos:number, gastos:number}>} datos
   */
  renderizarTendencia(canvasId, datos, monedaFmt) {
    this.destruir(canvasId);
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const colores = this.obtenerColoresTema();

    this.instancias[canvasId] = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: datos.map((d) => d.etiqueta),
        datasets: [
          {
            label: 'Ingresos',
            data: datos.map((d) => d.ingresos),
            backgroundColor: colores.forest,
            borderRadius: 4,
            maxBarThickness: 26,
          },
          {
            label: 'Gastos',
            data: datos.map((d) => d.gastos),
            backgroundColor: colores.brick,
            borderRadius: 4,
            maxBarThickness: 26,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: colores.inkSoft, font: { family: colores.fontMono, size: 11 } },
          },
          y: {
            grid: { color: colores.line },
            ticks: {
              color: colores.inkSoft,
              font: { family: colores.fontMono, size: 10 },
              callback: (valor) => monedaFmt(valor, true),
            },
          },
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: colores.inkSoft,
              font: { family: colores.fontBody, size: 11 },
              usePointStyle: true,
              pointStyle: 'circle',
            },
          },
          tooltip: {
            callbacks: {
              label: (item) => ` ${item.dataset.label}: ${monedaFmt(item.raw)}`,
            },
          },
        },
      },
    });
  },

  /** Vuelve a dibujar todos los gráficos activos (por ejemplo, al cambiar de tema). */
  redibujarActivos(callbackRedibujo) {
    if (typeof callbackRedibujo === 'function') callbackRedibujo();
  },
};
