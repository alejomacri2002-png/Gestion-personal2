/* =========================================================
   script.js
   Controlador principal de la aplicación: conecta Storage
   (datos) y Charts (visualización) con el DOM, maneja rutas
   entre vistas, formularios, filtros y eventos de UI.
   ========================================================= */

(function () {
  'use strict';

  let categoriaTipoActivo = 'gasto'; // usado en el modal de movimiento
  let catFormTipoActivo = 'gasto';   // usado en el modal de categoría
  let colorSeleccionado = '';
  let editandoMovimientoId = null;

  /* ---------------------------------------------------------
     Utilidades de formato
     --------------------------------------------------------- */

  function formatearMoneda(valor, compacto = false) {
    const config = Storage.obtenerConfiguracion();
    const simbolo = config.moneda || '$';
    const numero = Number(valor) || 0;

    if (compacto && Math.abs(numero) >= 1000) {
      return `${simbolo}${(numero / 1000).toFixed(1)}k`;
    }

    const formateado = numero.toLocaleString('es-AR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${simbolo}${formateado}`;
  }

  function formatearFechaCorta(fechaISO) {
    const [anio, mes, dia] = fechaISO.split('-');
    const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    return `${dia} ${meses[Number(mes) - 1]} ${anio}`;
  }

  function etiquetaMes(mesISO) {
    const [anio, mes] = mesISO.split('-');
    const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    return `${meses[Number(mes) - 1]} ${anio}`;
  }

  function mesActualISO() {
    const ahora = new Date();
    return `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`;
  }

  function hoyISO() {
    const ahora = new Date();
    const offset = ahora.getTimezoneOffset();
    const local = new Date(ahora.getTime() - offset * 60000);
    return local.toISOString().slice(0, 10);
  }

  function mostrarToast(mensaje) {
    const toast = document.getElementById('toast');
    toast.textContent = mensaje;
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    clearTimeout(mostrarToast._t);
    mostrarToast._t = setTimeout(() => {
      toast.classList.remove('is-visible');
      setTimeout(() => { toast.hidden = true; }, 220);
    }, 2400);
  }

  /* ---------------------------------------------------------
     Tema (claro / oscuro) — requisito "Modo oscuro"
     --------------------------------------------------------- */

  function aplicarTema(tema) {
    document.documentElement.setAttribute('data-theme', tema === 'oscuro' ? 'dark' : 'light');
    document.getElementById('theme-toggle-label').textContent = tema === 'oscuro' ? 'Modo claro' : 'Modo oscuro';
    document.getElementById('theme-toggle').setAttribute('aria-pressed', tema === 'oscuro');
    const interruptor = document.getElementById('settings-theme-switch');
    interruptor.setAttribute('aria-checked', tema === 'oscuro');
    const selectorMoneda = document.getElementById('settings-currency');
    if (selectorMoneda) selectorMoneda.value = Storage.obtenerConfiguracion().moneda;
  }

  function alternarTema() {
    const config = Storage.obtenerConfiguracion();
    const nuevoTema = config.tema === 'oscuro' ? 'claro' : 'oscuro';
    Storage.guardarConfiguracion({ tema: nuevoTema });
    aplicarTema(nuevoTema);
    renderizarVistaActiva(); // los gráficos necesitan releer los colores CSS del tema
  }

  /* ---------------------------------------------------------
     Navegación entre vistas
     --------------------------------------------------------- */

  function irAVista(nombreVista) {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.view === nombreVista);
    });
    document.querySelectorAll('.view').forEach((seccion) => {
      seccion.classList.toggle('is-active', seccion.dataset.viewPanel === nombreVista);
    });
    document.getElementById('sidebar').classList.remove('is-open');
    renderizarVistaActiva(nombreVista);
  }

  function vistaActivaNombre() {
    const activa = document.querySelector('.view.is-active');
    return activa ? activa.dataset.viewPanel : 'dashboard';
  }

  function renderizarVistaActiva(nombre) {
    const vista = nombre || vistaActivaNombre();
    if (vista === 'dashboard') renderizarDashboard();
    else if (vista === 'movimientos') renderizarMovimientos();
    else if (vista === 'categorias') renderizarCategorias();
    else if (vista === 'reportes') renderizarReportes();
    else if (vista === 'estadisticas') renderizarEstadisticas();
    else if (vista === 'configuracion') { /* estático, no requiere render */ }
  }

  /* ---------------------------------------------------------
     DASHBOARD
     --------------------------------------------------------- */

  function renderizarDashboard() {
    const mes = mesActualISO();
    const movimientos = Storage.obtenerMovimientos();
    const movimientosDelMes = Storage.filtrarPorMes(mes, movimientos);

    const balance = Storage.calcularBalance(movimientos);
    const ingresosMes = Storage.calcularTotalPorTipo(movimientosDelMes, 'ingreso');
    const gastosMes = Storage.calcularTotalPorTipo(movimientosDelMes, 'gasto');
    const cantIngresos = movimientosDelMes.filter((m) => m.tipo === 'ingreso').length;
    const cantGastos = movimientosDelMes.filter((m) => m.tipo === 'gasto').length;

    document.getElementById('stat-balance').textContent = formatearMoneda(balance);
    document.getElementById('stat-income').textContent = formatearMoneda(ingresosMes);
    document.getElementById('stat-expense').textContent = formatearMoneda(gastosMes);
    document.getElementById('stat-income-count').textContent = `${cantIngresos} movimiento${cantIngresos === 1 ? '' : 's'}`;
    document.getElementById('stat-expense-count').textContent = `${cantGastos} movimiento${cantGastos === 1 ? '' : 's'}`;
    document.getElementById('dash-month-label').textContent = etiquetaMes(mes).toLowerCase();

    const gastoPorCategoria = Storage.agruparPorCategoria(movimientosDelMes, 'gasto');
    Charts.renderizarDona('chart-dashboard-categories', gastoPorCategoria, formatearMoneda);

    const recientes = [...movimientos]
      .sort((a, b) => (a.fecha < b.fecha ? 1 : -1))
      .slice(0, 6);

    const lista = document.getElementById('dash-recent-list');
    if (!recientes.length) {
      lista.innerHTML = '<p class="empty-state">Todavía no registraste ningún movimiento.</p>';
    } else {
      lista.innerHTML = recientes.map((m) => plantillaItemLedger(m)).join('');
    }
  }

  function plantillaItemLedger(movimiento) {
    const categoria = Storage.obtenerCategoriaPorId(movimiento.categoriaId);
    const color = categoria ? categoria.color : '#999';
    const signo = movimiento.tipo === 'ingreso' ? '+' : '−';
    const claseMonto = movimiento.tipo === 'ingreso' ? 'amount-in' : 'amount-out';
    return `
      <li class="ledger-item">
        <div class="ledger-item-left">
          <span class="cat-dot" style="background:${color}"></span>
          <div class="ledger-item-text">
            <span class="ledger-item-desc">${escaparHTML(movimiento.descripcion)}</span>
            <span class="ledger-item-meta">${categoria ? escaparHTML(categoria.nombre) : 'Sin categoría'} · ${formatearFechaCorta(movimiento.fecha)}</span>
          </div>
        </div>
        <span class="ledger-item-amount ${claseMonto}">${signo} ${formatearMoneda(movimiento.monto)}</span>
      </li>`;
  }

  function escaparHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
  }

  /* ---------------------------------------------------------
     MOVIMIENTOS
     --------------------------------------------------------- */

  function poblarSelectCategoriasFiltro() {
    const select = document.getElementById('mov-filter-category');
    const seleccionActual = select.value;
    const categorias = Storage.obtenerCategorias();
    select.innerHTML = '<option value="todas">Todas las categorías</option>' +
      categorias.map((c) => `<option value="${c.id}">${escaparHTML(c.nombre)}</option>`).join('');
    if ([...select.options].some((o) => o.value === seleccionActual)) select.value = seleccionActual;
  }

  function obtenerFiltrosMovimientos() {
    return {
      texto: document.getElementById('mov-search').value,
      tipo: document.getElementById('mov-filter-type').value,
      categoriaId: document.getElementById('mov-filter-category').value,
      mes: document.getElementById('mov-filter-month').value,
    };
  }

  function renderizarMovimientos() {
    poblarSelectCategoriasFiltro();
    const filtros = obtenerFiltrosMovimientos();
    const resultados = Storage.buscarMovimientos(filtros);
    const cuerpo = document.getElementById('mov-table-body');
    const vacio = document.getElementById('mov-empty-state');

    if (!resultados.length) {
      cuerpo.innerHTML = '';
      vacio.hidden = false;
      return;
    }
    vacio.hidden = true;

    cuerpo.innerHTML = resultados.map((m) => {
      const categoria = Storage.obtenerCategoriaPorId(m.categoriaId);
      const esIngreso = m.tipo === 'ingreso';
      return `
        <tr>
          <td class="cell-date">${formatearFechaCorta(m.fecha)}</td>
          <td>${escaparHTML(m.descripcion)}</td>
          <td>
            <span class="cat-tag">
              <span class="cat-dot" style="background:${categoria ? categoria.color : '#999'}"></span>
              ${categoria ? escaparHTML(categoria.nombre) : 'Sin categoría'}
            </span>
          </td>
          <td><span class="pill ${esIngreso ? 'pill-in' : 'pill-out'}">${esIngreso ? 'Ingreso' : 'Gasto'}</span></td>
          <td class="cell-amount ${esIngreso ? 'amount-in' : 'amount-out'}">${esIngreso ? '+' : '−'} ${formatearMoneda(m.monto)}</td>
          <td>
            <div class="row-actions">
              <button class="icon-btn" data-editar-movimiento="${m.id}" type="button" aria-label="Editar">✎</button>
              <button class="icon-btn icon-danger" data-eliminar-movimiento="${m.id}" type="button" aria-label="Eliminar">🗑</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function exportarCSV() {
    const filtros = obtenerFiltrosMovimientos();
    const resultados = Storage.buscarMovimientos(filtros);
    if (!resultados.length) {
      mostrarToast('No hay movimientos para exportar.');
      return;
    }
    const csv = Storage.generarCSV(resultados);
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `movimientos_${hoyISO()}.csv`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
    mostrarToast('CSV exportado correctamente.');
  }

  /* ---------------------------------------------------------
     MODAL: MOVIMIENTO (crear / editar)
     --------------------------------------------------------- */

  function poblarSelectCategoriaModal(tipo) {
    const select = document.getElementById('mov-category');
    const categorias = Storage.obtenerCategoriasPorTipo(tipo);
    select.innerHTML = categorias.map((c) => `<option value="${c.id}">${escaparHTML(c.nombre)}</option>`).join('');
  }

  function setTipoMovimientoActivo(tipo) {
    categoriaTipoActivo = tipo;
    document.querySelectorAll('#form-movimiento .type-toggle-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.type === tipo);
    });
    poblarSelectCategoriaModal(tipo);
  }

  function abrirModalMovimiento(movimiento = null) {
    const form = document.getElementById('form-movimiento');
    form.reset();
    editandoMovimientoId = movimiento ? movimiento.id : null;

    const tipo = movimiento ? movimiento.tipo : 'gasto';
    setTipoMovimientoActivo(tipo);

    document.getElementById('modal-movimiento-title').textContent = movimiento ? 'Editar movimiento' : 'Nuevo movimiento';
    document.getElementById('mov-id').value = movimiento ? movimiento.id : '';
    document.getElementById('mov-description').value = movimiento ? movimiento.descripcion : '';
    document.getElementById('mov-amount').value = movimiento ? movimiento.monto : '';
    document.getElementById('mov-date').value = movimiento ? movimiento.fecha : hoyISO();
    if (movimiento) document.getElementById('mov-category').value = movimiento.categoriaId;

    abrirModal('modal-movimiento');
  }

  function manejarSubmitMovimiento(evento) {
    evento.preventDefault();
    const datos = {
      tipo: categoriaTipoActivo,
      descripcion: document.getElementById('mov-description').value,
      monto: document.getElementById('mov-amount').value,
      fecha: document.getElementById('mov-date').value,
      categoriaId: document.getElementById('mov-category').value,
    };

    if (!datos.descripcion.trim() || !datos.monto || !datos.fecha || !datos.categoriaId) {
      mostrarToast('Completá todos los campos.');
      return;
    }

    if (editandoMovimientoId) {
      Storage.editarMovimiento(editandoMovimientoId, datos);
      mostrarToast('Movimiento actualizado.');
    } else {
      Storage.agregarMovimiento(datos);
      mostrarToast('Movimiento registrado.');
    }

    cerrarModal('modal-movimiento');
    renderizarVistaActiva();
  }

  /* ---------------------------------------------------------
     CATEGORÍAS
     --------------------------------------------------------- */

  function renderizarCategorias() {
    ['ingreso', 'gasto'].forEach((tipo) => {
      const lista = document.getElementById(`cat-list-${tipo}`);
      const categorias = Storage.obtenerCategoriasPorTipo(tipo);
      if (!categorias.length) {
        lista.innerHTML = '<p class="empty-state">No hay categorías de este tipo todavía.</p>';
        return;
      }
      lista.innerHTML = categorias.map((c) => `
        <li class="cat-list-item">
          <span class="cat-list-left">
            <span class="cat-dot" style="background:${c.color}"></span>
            ${escaparHTML(c.nombre)}
          </span>
          <button class="icon-btn icon-danger" data-eliminar-categoria="${c.id}" type="button" aria-label="Eliminar categoría">🗑</button>
        </li>`).join('');
    });
  }

  function construirSwatchesColor() {
    const contenedor = document.getElementById('cat-color-row');
    contenedor.innerHTML = CATEGORY_COLORS.map((color, indice) => `
      <button type="button" class="swatch ${indice === 0 ? 'is-selected' : ''}"
        style="background:${color}" data-color="${color}" aria-label="Color ${color}"></button>
    `).join('');
    colorSeleccionado = CATEGORY_COLORS[0];
    document.getElementById('cat-color').value = colorSeleccionado;
  }

  function setTipoCategoriaActivo(tipo) {
    catFormTipoActivo = tipo;
    document.querySelectorAll('#form-categoria .type-toggle-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.catType === tipo);
    });
  }

  function abrirModalCategoria() {
    document.getElementById('form-categoria').reset();
    setTipoCategoriaActivo('gasto');
    construirSwatchesColor();
    abrirModal('modal-categoria');
  }

  function manejarSubmitCategoria(evento) {
    evento.preventDefault();
    const nombre = document.getElementById('cat-name').value;
    if (!nombre.trim()) {
      mostrarToast('Ingresá un nombre para la categoría.');
      return;
    }
    Storage.agregarCategoria({ nombre, tipo: catFormTipoActivo, color: colorSeleccionado });
    mostrarToast('Categoría creada.');
    cerrarModal('modal-categoria');
    renderizarVistaActiva();
  }

  /* ---------------------------------------------------------
     REPORTES
     --------------------------------------------------------- */

  function renderizarReportes() {
    const resumen = Storage.resumenMensual();
    const cuerpo = document.getElementById('report-table-body');
    const vacio = document.getElementById('report-empty-state');

    if (!resumen.length) {
      cuerpo.innerHTML = '';
      vacio.hidden = false;
      return;
    }
    vacio.hidden = true;

    cuerpo.innerHTML = resumen.map((fila) => `
      <tr>
        <td>${etiquetaMes(fila.mes)}</td>
        <td class="cell-amount amount-in">${formatearMoneda(fila.ingresos)}</td>
        <td class="cell-amount amount-out">${formatearMoneda(fila.gastos)}</td>
        <td class="cell-amount">${formatearMoneda(fila.saldo)}</td>
      </tr>`).join('');
  }

  /* ---------------------------------------------------------
     ESTADÍSTICAS
     --------------------------------------------------------- */

  function renderizarEstadisticas() {
    const movimientos = Storage.obtenerMovimientos();
    const resumen = Storage.resumenMensual(movimientos).slice(0, 6).reverse();

    const datosTendencia = resumen.map((fila) => ({
      etiqueta: etiquetaMes(fila.mes),
      ingresos: fila.ingresos,
      gastos: fila.gastos,
    }));
    Charts.renderizarTendencia('chart-stats-trend', datosTendencia, formatearMoneda);

    const gastoPorCategoria = Storage.agruparPorCategoria(movimientos, 'gasto');
    Charts.renderizarDona('chart-stats-categories', gastoPorCategoria, formatearMoneda);
  }

  /* ---------------------------------------------------------
     MODALES: apertura / cierre genéricos
     --------------------------------------------------------- */

  function abrirModal(id) {
    document.getElementById(id).hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function cerrarModal(id) {
    document.getElementById(id).hidden = true;
    document.body.style.overflow = '';
  }

  /* ---------------------------------------------------------
     CONFIGURACIÓN
     --------------------------------------------------------- */

  function inicializarConfiguracion() {
    const config = Storage.obtenerConfiguracion();
    document.getElementById('settings-currency').value = config.moneda;

    document.getElementById('settings-currency').addEventListener('change', (evento) => {
      Storage.guardarConfiguracion({ moneda: evento.target.value });
      mostrarToast('Moneda actualizada.');
      renderizarVistaActiva();
    });

    document.getElementById('settings-theme-switch').addEventListener('click', alternarTema);

    document.getElementById('settings-clear-data').addEventListener('click', () => {
      const confirmado = confirm('¿Seguro que querés borrar todos los movimientos y categorías? Esta acción no se puede deshacer.');
      if (!confirmado) return;
      Storage.borrarTodo();
      mostrarToast('Todos los datos fueron borrados.');
      renderizarVistaActiva();
    });
  }

  /* ---------------------------------------------------------
     Eventos globales (delegación)
     --------------------------------------------------------- */

  function inicializarEventos() {
    // Navegación
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => irAVista(btn.dataset.view));
    });
    document.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => irAVista(btn.dataset.goto));
    });

    // Menú móvil
    const btnMovil = document.getElementById('mobile-nav-btn');
    btnMovil.addEventListener('click', () => {
      const sidebar = document.getElementById('sidebar');
      const abierto = sidebar.classList.toggle('is-open');
      btnMovil.setAttribute('aria-expanded', abierto);
    });

    // Tema
    document.getElementById('theme-toggle').addEventListener('click', alternarTema);

    // Abrir modales
    document.querySelectorAll('[data-open-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cual = btn.dataset.openModal;
        if (cual === 'movimiento') abrirModalMovimiento();
        if (cual === 'categoria') abrirModalCategoria();
      });
    });

    // Cerrar modales
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const overlay = btn.closest('.modal-overlay');
        cerrarModal(overlay.id);
      });
    });
    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (evento) => {
        if (evento.target === overlay) cerrarModal(overlay.id);
      });
    });
    document.addEventListener('keydown', (evento) => {
      if (evento.key === 'Escape') {
        document.querySelectorAll('.modal-overlay').forEach((overlay) => {
          if (!overlay.hidden) cerrarModal(overlay.id);
        });
      }
    });

    // Toggle tipo movimiento (ingreso/gasto) dentro del modal
    document.querySelectorAll('#form-movimiento .type-toggle-btn').forEach((btn) => {
      btn.addEventListener('click', () => setTipoMovimientoActivo(btn.dataset.type));
    });

    // Toggle tipo categoría dentro del modal
    document.querySelectorAll('#form-categoria .type-toggle-btn').forEach((btn) => {
      btn.addEventListener('click', () => setTipoCategoriaActivo(btn.dataset.catType));
    });

    // Selección de color de categoría (delegado porque se regenera)
    document.getElementById('cat-color-row').addEventListener('click', (evento) => {
      const swatch = evento.target.closest('.swatch');
      if (!swatch) return;
      colorSeleccionado = swatch.dataset.color;
      document.getElementById('cat-color').value = colorSeleccionado;
      document.querySelectorAll('#cat-color-row .swatch').forEach((s) => s.classList.toggle('is-selected', s === swatch));
    });

    // Formularios
    document.getElementById('form-movimiento').addEventListener('submit', manejarSubmitMovimiento);
    document.getElementById('form-categoria').addEventListener('submit', manejarSubmitCategoria);

    // Filtros y búsqueda de movimientos (F005, F006)
    ['mov-search', 'mov-filter-type', 'mov-filter-category', 'mov-filter-month'].forEach((id) => {
      const el = document.getElementById(id);
      const evento = el.tagName === 'INPUT' ? 'input' : 'change';
      el.addEventListener(evento, renderizarMovimientos);
    });

    // Exportar CSV (F007)
    document.getElementById('mov-export-csv').addEventListener('click', exportarCSV);

    // Acciones sobre filas de la tabla (editar / eliminar) — delegación de eventos
    document.getElementById('mov-table-body').addEventListener('click', (evento) => {
      const btnEditar = evento.target.closest('[data-editar-movimiento]');
      const btnEliminar = evento.target.closest('[data-eliminar-movimiento]');

      if (btnEditar) {
        const movimiento = Storage.obtenerMovimientoPorId(btnEditar.dataset.editarMovimiento);
        if (movimiento) abrirModalMovimiento(movimiento);
      }
      if (btnEliminar) {
        const confirmado = confirm('¿Eliminar este movimiento?');
        if (!confirmado) return;
        Storage.eliminarMovimiento(btnEliminar.dataset.eliminarMovimiento);
        mostrarToast('Movimiento eliminado.');
        renderizarVistaActiva();
      }
    });

    // Eliminar categoría — delegación
    document.querySelectorAll('.cat-list').forEach((lista) => {
      lista.addEventListener('click', (evento) => {
        const btn = evento.target.closest('[data-eliminar-categoria]');
        if (!btn) return;
        const confirmado = confirm('¿Eliminar esta categoría? Los movimientos asociados quedarán sin categoría.');
        if (!confirmado) return;
        Storage.eliminarCategoria(btn.dataset.eliminarCategoria);
        mostrarToast('Categoría eliminada.');
        renderizarVistaActiva();
      });
    });
  }

  /* ---------------------------------------------------------
     Arranque de la aplicación
     --------------------------------------------------------- */

  function iniciar() {
    Storage.init();

    const config = Storage.obtenerConfiguracion();
    aplicarTema(config.tema);

    inicializarEventos();
    inicializarConfiguracion();
    renderizarDashboard();
  }

  // Red de seguridad: si algo falla en tiempo de ejecución, que se vea
  // en pantalla en vez de fallar en silencio (evita bugs "invisibles").
  window.addEventListener('error', (evento) => {
    console.error('Error en la aplicación:', evento.error || evento.message);
    mostrarToast('Ocurrió un error inesperado. Revisá la consola (F12).');
  });

  document.addEventListener('DOMContentLoaded', iniciar);
})();
