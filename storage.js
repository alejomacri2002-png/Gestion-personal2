/* =========================================================
   storage.js
   Capa de persistencia: LocalStorage + operaciones sobre
   movimientos y categorías. No conoce nada del DOM: sólo
   guarda, lee y calcula datos.
   ========================================================= */

const STORAGE_KEYS = {
  MOVEMENTS: 'gestorGastos.movimientos',
  CATEGORIES: 'gestorGastos.categorias',
  SETTINGS: 'gestorGastos.configuracion',
};

/** Paleta de colores sugeridos para categorías nuevas. */
const CATEGORY_COLORS = [
  '#A8752B', '#3E6B52', '#AA4A34', '#4C6E8C',
  '#7A5C99', '#B08968', '#5C8374', '#C2703D',
  '#6B6155', '#8A9A5B',
];

/** Categorías por defecto para que la app no arranque vacía. */
const DEFAULT_CATEGORIES = [
  { id: 'cat-salario', nombre: 'Salario', tipo: 'ingreso', color: '#3E6B52' },
  { id: 'cat-freelance', nombre: 'Freelance', tipo: 'ingreso', color: '#4C6E8C' },
  { id: 'cat-inversiones', nombre: 'Inversiones', tipo: 'ingreso', color: '#7A5C99' },
  { id: 'cat-otros-ing', nombre: 'Otros ingresos', tipo: 'ingreso', color: '#8A9A5B' },

  { id: 'cat-alimentacion', nombre: 'Alimentación', tipo: 'gasto', color: '#AA4A34' },
  { id: 'cat-transporte', nombre: 'Transporte', tipo: 'gasto', color: '#C2703D' },
  { id: 'cat-vivienda', nombre: 'Vivienda', tipo: 'gasto', color: '#A8752B' },
  { id: 'cat-salud', nombre: 'Salud', tipo: 'gasto', color: '#B08968' },
  { id: 'cat-entretenimiento', nombre: 'Entretenimiento', tipo: 'gasto', color: '#7A5C99' },
  { id: 'cat-educacion', nombre: 'Educación', tipo: 'gasto', color: '#4C6E8C' },
  { id: 'cat-otros-gasto', nombre: 'Otros gastos', tipo: 'gasto', color: '#6B6155' },
];

const DEFAULT_SETTINGS = {
  tema: 'claro',
  moneda: '$',
};

/* ---------------------------------------------------------
   Utilidades internas
   --------------------------------------------------------- */

function generarId(prefijo) {
  return `${prefijo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function leerJSON(clave, valorPorDefecto) {
  try {
    const crudo = localStorage.getItem(clave);
    if (!crudo) return valorPorDefecto;
    const parseado = JSON.parse(crudo);
    return parseado ?? valorPorDefecto;
  } catch (error) {
    console.error(`No se pudo leer "${clave}" de LocalStorage:`, error);
    return valorPorDefecto;
  }
}

function guardarJSON(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
    return true;
  } catch (error) {
    console.error(`No se pudo guardar "${clave}" en LocalStorage:`, error);
    return false;
  }
}

/* ---------------------------------------------------------
   API pública: objeto Storage
   --------------------------------------------------------- */

const Storage = {

  /* ----- Inicialización ----- */

  init() {
    if (localStorage.getItem(STORAGE_KEYS.CATEGORIES) === null) {
      guardarJSON(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES);
    }
    if (localStorage.getItem(STORAGE_KEYS.MOVEMENTS) === null) {
      guardarJSON(STORAGE_KEYS.MOVEMENTS, []);
    }
    if (localStorage.getItem(STORAGE_KEYS.SETTINGS) === null) {
      guardarJSON(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    }
  },

  /* ----- Movimientos (F001, F002, F003, F004) ----- */

  obtenerMovimientos() {
    return leerJSON(STORAGE_KEYS.MOVEMENTS, []);
  },

  obtenerMovimientoPorId(id) {
    return this.obtenerMovimientos().find((m) => m.id === id) || null;
  },

  /** Registra un ingreso o gasto nuevo (F001 / F002). */
  agregarMovimiento({ tipo, descripcion, monto, fecha, categoriaId }) {
    const movimientos = this.obtenerMovimientos();
    const nuevo = {
      id: generarId('mov'),
      tipo,               // 'ingreso' | 'gasto'
      descripcion: descripcion.trim(),
      monto: Number(monto),
      fecha,               // 'YYYY-MM-DD'
      categoriaId,
      creadoEn: new Date().toISOString(),
    };
    movimientos.push(nuevo);
    guardarJSON(STORAGE_KEYS.MOVEMENTS, movimientos);
    return nuevo;
  },

  /** Edita un movimiento existente (F003). */
  editarMovimiento(id, cambios) {
    const movimientos = this.obtenerMovimientos();
    const indice = movimientos.findIndex((m) => m.id === id);
    if (indice === -1) return null;
    movimientos[indice] = {
      ...movimientos[indice],
      ...cambios,
      monto: cambios.monto !== undefined ? Number(cambios.monto) : movimientos[indice].monto,
    };
    guardarJSON(STORAGE_KEYS.MOVEMENTS, movimientos);
    return movimientos[indice];
  },

  /** Elimina un movimiento (F004). */
  eliminarMovimiento(id) {
    const movimientos = this.obtenerMovimientos().filter((m) => m.id !== id);
    guardarJSON(STORAGE_KEYS.MOVEMENTS, movimientos);
  },

  /**
   * Busca y filtra movimientos (F005, F006).
   * @param {object} opciones - { texto, tipo, categoriaId, mes }
   */
  buscarMovimientos({ texto = '', tipo = 'todos', categoriaId = 'todas', mes = '' } = {}) {
    const textoNormalizado = texto.trim().toLowerCase();

    return this.obtenerMovimientos()
      .filter((m) => {
        const coincideTexto = !textoNormalizado || m.descripcion.toLowerCase().includes(textoNormalizado);
        const coincideTipo = tipo === 'todos' || m.tipo === tipo;
        const coincideCategoria = categoriaId === 'todas' || m.categoriaId === categoriaId;
        const coincideMes = !mes || m.fecha.startsWith(mes); // mes en formato 'YYYY-MM'
        return coincideTexto && coincideTipo && coincideCategoria && coincideMes;
      })
      .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  },

  /* ----- Categorías ----- */

  obtenerCategorias() {
    return leerJSON(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES);
  },

  obtenerCategoriaPorId(id) {
    return this.obtenerCategorias().find((c) => c.id === id) || null;
  },

  obtenerCategoriasPorTipo(tipo) {
    return this.obtenerCategorias().filter((c) => c.tipo === tipo);
  },

  agregarCategoria({ nombre, tipo, color }) {
    const categorias = this.obtenerCategorias();
    const nueva = {
      id: generarId('cat'),
      nombre: nombre.trim(),
      tipo,
      color: color || CATEGORY_COLORS[categorias.length % CATEGORY_COLORS.length],
    };
    categorias.push(nueva);
    guardarJSON(STORAGE_KEYS.CATEGORIES, categorias);
    return nueva;
  },

  eliminarCategoria(id) {
    const categorias = this.obtenerCategorias().filter((c) => c.id !== id);
    guardarJSON(STORAGE_KEYS.CATEGORIES, categorias);
    // Los movimientos que usaban esta categoría quedan como "Sin categoría".
  },

  /* ----- Configuración ----- */

  obtenerConfiguracion() {
    return leerJSON(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  },

  guardarConfiguracion(cambios) {
    const actual = this.obtenerConfiguracion();
    const nueva = { ...actual, ...cambios };
    guardarJSON(STORAGE_KEYS.SETTINGS, nueva);
    return nueva;
  },

  /* ----- Cálculos (F009) ----- */

  /** Balance total: todos los ingresos menos todos los gastos. */
  calcularBalance(movimientos = this.obtenerMovimientos()) {
    return movimientos.reduce((total, m) => {
      return total + (m.tipo === 'ingreso' ? m.monto : -m.monto);
    }, 0);
  },

  /** Suma de ingresos o gastos dentro de una lista de movimientos. */
  calcularTotalPorTipo(movimientos, tipo) {
    return movimientos
      .filter((m) => m.tipo === tipo)
      .reduce((total, m) => total + m.monto, 0);
  },

  /** Movimientos cuyo mes (YYYY-MM) coincide con el indicado. */
  filtrarPorMes(mes, movimientos = this.obtenerMovimientos()) {
    return movimientos.filter((m) => m.fecha.startsWith(mes));
  },

  /** Agrupa el gasto (o ingreso) por categoría dentro de una lista dada. */
  agruparPorCategoria(movimientos, tipo) {
    const categorias = this.obtenerCategorias();
    const totales = new Map();

    movimientos
      .filter((m) => m.tipo === tipo)
      .forEach((m) => {
        totales.set(m.categoriaId, (totales.get(m.categoriaId) || 0) + m.monto);
      });

    return Array.from(totales.entries()).map(([categoriaId, total]) => {
      const categoria = categorias.find((c) => c.id === categoriaId);
      return {
        categoriaId,
        nombre: categoria ? categoria.nombre : 'Sin categoría',
        color: categoria ? categoria.color : '#999999',
        total,
      };
    }).sort((a, b) => b.total - a.total);
  },

  /** Resumen ingresos/gastos/saldo agrupado por mes (para Reportes). */
  resumenMensual(movimientos = this.obtenerMovimientos()) {
    const porMes = new Map();

    movimientos.forEach((m) => {
      const mes = m.fecha.slice(0, 7); // 'YYYY-MM'
      if (!porMes.has(mes)) porMes.set(mes, { ingresos: 0, gastos: 0 });
      const acumulado = porMes.get(mes);
      if (m.tipo === 'ingreso') acumulado.ingresos += m.monto;
      else acumulado.gastos += m.monto;
    });

    return Array.from(porMes.entries())
      .map(([mes, { ingresos, gastos }]) => ({
        mes,
        ingresos,
        gastos,
        saldo: ingresos - gastos,
      }))
      .sort((a, b) => (a.mes < b.mes ? 1 : -1));
  },

  /* ----- Exportar CSV (F007) ----- */

  generarCSV(movimientos) {
    const categorias = this.obtenerCategorias();
    const encabezado = ['Fecha', 'Descripcion', 'Categoria', 'Tipo', 'Monto'];

    const filas = movimientos.map((m) => {
      const categoria = categorias.find((c) => c.id === m.categoriaId);
      const escapar = (valor) => `"${String(valor).replace(/"/g, '""')}"`;
      return [
        m.fecha,
        escapar(m.descripcion),
        escapar(categoria ? categoria.nombre : 'Sin categoría'),
        m.tipo === 'ingreso' ? 'Ingreso' : 'Gasto',
        m.monto.toFixed(2),
      ].join(',');
    });

    return [encabezado.join(','), ...filas].join('\n');
  },

  /* ----- Borrar todo ----- */

  borrarTodo() {
    localStorage.removeItem(STORAGE_KEYS.MOVEMENTS);
    localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
    this.init();
  },
};
