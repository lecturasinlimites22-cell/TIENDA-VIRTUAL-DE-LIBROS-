import pool from '../../db.js';

const metadataCache = new Map();

function sendDatabaseError(res, error) {
  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'Ya existe un registro con ese valor único', code: error.code });
  }
  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ error: 'Selecciona un registro relacionado que exista en la base de datos', code: error.code });
  }
  if (error.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({ error: 'No se puede eliminar porque el registro tiene relaciones activas', code: error.code });
  }
  if (['ER_BAD_NULL_ERROR', 'ER_DATA_TOO_LONG', 'ER_TRUNCATED_WRONG_VALUE'].includes(error.code)) {
    return res.status(400).json({ error: 'Revisa los campos obligatorios y el formato de los datos', code: error.code });
  }
  const unavailable = ['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'PROTOCOL_CONNECTION_LOST'].includes(error.code);
  if (unavailable) console.error('Error de base de datos:', error.code);
  res.status(unavailable ? 503 : 500).json({
    error: unavailable ? 'No fue posible conectar con la base de datos' : 'No fue posible procesar la solicitud',
    code: error.code || 'DATABASE_ERROR'
  });
}

function tableName(table) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(table)) throw new Error('Nombre de tabla no válido');
  return `\`${table}\``;
}

function humanizeTableName(table) {
  const map = {
    libro: 'libro',
    metodo_pago: 'método de pago',
    pago: 'pago',
    rol: 'rol',
    rol_usuario: 'rol de usuario',
    usuario: 'usuario',
    venta: 'venta',
    categoria: 'categoría',
    cliente: 'cliente',
    editorial: 'editorial',
    empleado: 'empleado',
    detalle_venta: 'detalle de venta',
    autor: 'autor',
    libro_autor: 'libro por autor',
    producto: 'producto'
  };

  return map[table] || table;
}

function messageFor(table, action) {
  const label = humanizeTableName(table);
  const feminine = new Set(['venta']);
  const suffix = {
    created: feminine.has(table) ? 'creada' : 'creado',
    updated: feminine.has(table) ? 'actualizada' : 'actualizado',
    deleted: feminine.has(table) ? 'eliminada' : 'eliminado',
    notFound: feminine.has(table) ? 'no encontrada' : 'no encontrado'
  };

  return `${label} ${suffix[action]}`;
}

async function metadata(table) {
  if (!metadataCache.has(table)) {
    const [columns] = await pool.query(`SHOW COLUMNS FROM ${tableName(table)}`);
    const primaryKeys = columns.filter((column) => column.Key === 'PRI').map((column) => column.Field);
    if (!primaryKeys.length) throw new Error(`La tabla ${table} no tiene llave primaria`);
    metadataCache.set(table, { columns, primaryKeys });
  }
  return metadataCache.get(table);
}

function recordFilter(req, primaryKeys) {
  const values = primaryKeys.length === 1 ? [req.params.id] : primaryKeys.map((key) => req.params[key]);
  if (values.some((value) => value === undefined)) {
    const error = new Error(`Se requieren las llaves: ${primaryKeys.join(', ')}`);
    error.statusCode = 400;
    throw error;
  }
  return { where: primaryKeys.map((key) => `\`${key}\` = ?`).join(' AND '), values };
}

function handlerError(res, error) {
  if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
  return sendDatabaseError(res, error);
}

function validBody(req) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    const error = new Error('El cuerpo debe ser un objeto JSON');
    error.statusCode = 400;
    throw error;
  }
  return req.body;
}

function preferredTextColumns(columns) {
  const preferredFields = ['titulo', 'nombre', 'descripcion'];
  const preferred = columns.filter((column) => preferredFields.includes(column.Field));
  if (preferred.length) return preferred.slice(0, 1);
  return columns.filter((column) => /char|text|varchar/i.test(column.Type));
}

export function createHandlers(table) {
  const safeTable = tableName(table);

  const listar = async (req, res) => {
    try {
      const { columns } = await metadata(table);
      const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
      const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 100, 1), 100);
      const search = String(req.query.search || '').trim();
      const textColumns = preferredTextColumns(columns);
      const where = search && textColumns.length ? ` WHERE ${textColumns.map((column) => `\`${column.Field}\` LIKE ?`).join(' OR ')}` : '';
      const params = where ? textColumns.map(() => `%${search}%`) : [];
      const [rows] = await pool.query(`SELECT * FROM ${safeTable}${where} LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]);
      const [count] = await pool.query(`SELECT COUNT(*) AS total FROM ${safeTable}${where}`, params);
      res.json({ [table]: rows, pagination: { page, limit, total: count[0].total } });
    } catch (error) { handlerError(res, error); }
  };

  const obtener = async (req, res) => {
    try {
      const { primaryKeys } = await metadata(table);
      const filter = recordFilter(req, primaryKeys);
      const [rows] = await pool.query(`SELECT * FROM ${safeTable} WHERE ${filter.where}`, filter.values);
      if (!rows.length) return res.status(404).json({ error: messageFor(table, 'notFound') });
      res.json(rows[0]);
    } catch (error) { handlerError(res, error); }
  };

  const crear = async (req, res) => {
    try {
      const { columns } = await metadata(table);
      const body = validBody(req);
      const valid = new Set(columns.filter((column) => column.Extra !== 'auto_increment').map((column) => column.Field));
      const fields = Object.keys(body).filter((field) => valid.has(field));
      if (!fields.length) return res.status(400).json({ error: 'No se enviaron campos válidos' });
      const [result] = await pool.query(`INSERT INTO ${safeTable} (${fields.map((field) => `\`${field}\``).join(', ')}) VALUES (${fields.map(() => '?').join(', ')})`, fields.map((field) => body[field]));
      res.status(201).json({ mensaje: messageFor(table, 'created'), id: result.insertId || undefined });
    } catch (error) { handlerError(res, error); }
  };

  const actualizar = async (req, res) => {
    try {
      const { columns, primaryKeys } = await metadata(table);
      const body = validBody(req);
      const valid = new Set(columns.map((column) => column.Field));
      const fields = Object.keys(body).filter((field) => valid.has(field) && !primaryKeys.includes(field));
      if (!fields.length) return res.status(400).json({ error: 'No se enviaron campos válidos' });
      const filter = recordFilter(req, primaryKeys);
      const [result] = await pool.query(`UPDATE ${safeTable} SET ${fields.map((field) => `\`${field}\` = ?`).join(', ')} WHERE ${filter.where}`, [...fields.map((field) => body[field]), ...filter.values]);
      if (!result.affectedRows) return res.status(404).json({ error: messageFor(table, 'notFound') });
      res.json({ mensaje: messageFor(table, 'updated') });
    } catch (error) { handlerError(res, error); }
  };

  const eliminar = async (req, res) => {
    try {
      const { primaryKeys } = await metadata(table);
      const filter = recordFilter(req, primaryKeys);
      const [result] = await pool.query(`DELETE FROM ${safeTable} WHERE ${filter.where}`, filter.values);
      if (!result.affectedRows) return res.status(404).json({ error: messageFor(table, 'notFound') });
      res.json({ mensaje: messageFor(table, 'deleted') });
    } catch (error) { handlerError(res, error); }
  };

  return { listar, obtener, crear, actualizar, eliminar };
}
