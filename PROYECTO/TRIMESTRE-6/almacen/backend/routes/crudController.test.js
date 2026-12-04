import express from 'express';
import request from 'supertest';
import { jest } from '@jest/globals';

jest.unstable_mockModule('../db.js', () => ({
  __esModule: true,
  default: { query: jest.fn() }
}));

const { default: pool } = await import('../db.js');
const { createHandlers } = await import('../RUTAS/CONTROLADORES/crudController.js');

const columns = (fields) => fields.map(([Field, Type, Key = '', Extra = '']) => ({
  Field,
  Type,
  Key,
  Extra
}));

function appFor(table, definitions = [['id', 'int', 'PRI', 'auto_increment']]) {
  const handlers = createHandlers(table);
  const app = express();
  app.use(express.json());
  app.get('/', handlers.listar);
  app.get('/:id_rol/:id_usuario', handlers.obtener);
  app.get('/:id', handlers.obtener);
  app.post('/', handlers.crear);
  app.put('/:id_rol/:id_usuario', handlers.actualizar);
  app.put('/:id', handlers.actualizar);
  app.delete('/:id', handlers.eliminar);

  return { app, definitions: columns(definitions) };
}

describe('Cobertura del controlador CRUD compartido', () => {
  beforeEach(() => {
    pool.query.mockReset();
  });

  test.each([
    ['ER_DUP_ENTRY', 409, 'Ya existe un registro con ese valor único'],
    ['ER_NO_REFERENCED_ROW_2', 400, 'Selecciona un registro relacionado que exista en la base de datos'],
    ['ER_ROW_IS_REFERENCED_2', 409, 'No se puede eliminar porque el registro tiene relaciones activas'],
    ['ER_BAD_NULL_ERROR', 400, 'Revisa los campos obligatorios y el formato de los datos'],
    ['ER_DATA_TOO_LONG', 400, 'Revisa los campos obligatorios y el formato de los datos'],
    ['ER_TRUNCATED_WRONG_VALUE', 400, 'Revisa los campos obligatorios y el formato de los datos']
  ])('responde adecuadamente al error de base de datos %s', async (code, status, message) => {
    const { app } = appFor(`error_${code.toLowerCase()}`);
    pool.query.mockRejectedValueOnce(Object.assign(new Error('Database error'), { code }));

    const response = await request(app).get('/');

    expect(response.status).toBe(status);
    expect(response.body).toEqual({ error: message, code });
  });

  test('informa indisponibilidad de base de datos y registra el error', async () => {
    const { app } = appFor('connection_error');
    const logger = jest.spyOn(console, 'error').mockImplementation(() => {});
    const error = Object.assign(new Error('Connection refused'), { code: 'ECONNREFUSED' });
    pool.query.mockRejectedValueOnce(error);

    const response = await request(app).get('/');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      error: 'No fue posible conectar con la base de datos',
      code: 'ECONNREFUSED'
    });
    expect(logger).toHaveBeenCalledWith('Error de base de datos:', 'ECONNREFUSED');
    logger.mockRestore();
  });

  test('usa un código genérico cuando un error no incluye código', async () => {
    const { app } = appFor('unknown_error');
    pool.query.mockRejectedValueOnce(new Error('Unexpected error'));

    const response = await request(app).get('/');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: 'No fue posible procesar la solicitud',
      code: 'DATABASE_ERROR'
    });
  });

  test('rechaza nombres de tabla no válidos', () => {
    expect(() => createHandlers('invalid-table')).toThrow('Nombre de tabla no válido');
  });

  test('responde con error si la tabla no tiene llave primaria', async () => {
    const { app } = appFor('without_primary_key');
    pool.query.mockResolvedValueOnce([columns([['nombre', 'varchar(100)']])]);

    const response = await request(app).get('/');

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('DATABASE_ERROR');
  });

  test('usa columnas de texto alternativas para buscar cuando no existe nombre o título', async () => {
    const { app, definitions } = appFor('search_fallback', [
      ['id', 'int', 'PRI', 'auto_increment'],
      ['email', 'varchar(100)'],
      ['notas', 'text']
    ]);
    pool.query
      .mockResolvedValueOnce([definitions])
      .mockResolvedValueOnce([[{ id: 1, email: 'test@example.com', notas: 'nota' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/?search=test');

    expect(response.status).toBe(200);
    expect(pool.query).toHaveBeenNthCalledWith(
      2,
      'SELECT * FROM `search_fallback` WHERE `email` LIKE ? OR `notas` LIKE ? LIMIT ? OFFSET ?',
      ['%test%', '%test%', 100, 0]
    );
  });

  test('no agrega un filtro de búsqueda si la tabla no tiene columnas de texto', async () => {
    const { app, definitions } = appFor('numeric_search', [
      ['id', 'int', 'PRI', 'auto_increment'],
      ['cantidad', 'int']
    ]);
    pool.query
      .mockResolvedValueOnce([definitions])
      .mockResolvedValueOnce([[{ id: 1, cantidad: 2 }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/?search=2');

    expect(response.status).toBe(200);
    expect(pool.query).toHaveBeenNthCalledWith(
      2,
      'SELECT * FROM `numeric_search` LIMIT ? OFFSET ?',
      [100, 0]
    );
  });

  test('limita el tamaño de página a 100 y calcula el desplazamiento', async () => {
    const { app, definitions } = appFor('pagination_limit', [
      ['id', 'int', 'PRI', 'auto_increment'],
      ['nombre', 'varchar(100)']
    ]);
    pool.query
      .mockResolvedValueOnce([definitions])
      .mockResolvedValueOnce([[]])
      .mockResolvedValueOnce([[{ total: 101 }]]);

    const response = await request(app).get('/?page=2&limit=200');

    expect(response.status).toBe(200);
    expect(response.body.pagination).toEqual({ page: 2, limit: 100, total: 101 });
    expect(pool.query).toHaveBeenNthCalledWith(
      2,
      'SELECT * FROM `pagination_limit` LIMIT ? OFFSET ?',
      [100, 100]
    );
  });

  test('rechaza cuerpos que no sean objetos JSON', async () => {
    const { app, definitions } = appFor('invalid_body', [
      ['id', 'int', 'PRI', 'auto_increment'],
      ['nombre', 'varchar(100)']
    ]);
    pool.query.mockResolvedValueOnce([definitions]);

    const response = await request(app)
      .post('/')
      .set('Content-Type', 'application/json')
      .send('[1,2,3]');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'El cuerpo debe ser un objeto JSON' });
  });

  test('responde con error si faltan las llaves de una clave primaria compuesta', async () => {
    const { app, definitions } = appFor('composite_key', [
      ['id_rol', 'int', 'PRI'],
      ['id_usuario', 'int', 'PRI'],
      ['nombre', 'varchar(100)']
    ]);
    pool.query.mockResolvedValueOnce([definitions]);

    const response = await request(app)
      .put('/1')
      .send({ nombre: 'Administrador' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Se requieren las llaves: id_rol, id_usuario'
    });
  });

  test('omite el identificador cuando MySQL no devuelve insertId', async () => {
    const { app, definitions } = appFor('no_insert_id', [
      ['id', 'int', 'PRI', 'auto_increment'],
      ['nombre', 'varchar(100)']
    ]);
    pool.query
      .mockResolvedValueOnce([definitions])
      .mockResolvedValueOnce([{ insertId: 0 }]);

    const response = await request(app)
      .post('/')
      .send({ nombre: 'Registro' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ mensaje: 'no_insert_id creado' });
  });

  test('responde con error cuando el registro actualizado o eliminado no existe', async () => {
    const { app, definitions } = appFor('missing_record', [
      ['id', 'int', 'PRI', 'auto_increment'],
      ['nombre', 'varchar(100)']
    ]);
    pool.query
      .mockResolvedValueOnce([definitions])
      .mockResolvedValueOnce([{ affectedRows: 0 }]);

    const updateResponse = await request(app)
      .put('/12')
      .send({ nombre: 'Actualizado' });

    expect(updateResponse.status).toBe(404);
    expect(updateResponse.body).toEqual({ error: 'missing_record no encontrado' });
  });

  test('responde con 404 al buscar o eliminar un registro inexistente', async () => {
    const { app, definitions } = appFor('missing_lookup', [
      ['id', 'int', 'PRI', 'auto_increment'],
      ['nombre', 'varchar(100)']
    ]);
    pool.query
      .mockResolvedValueOnce([definitions])
      .mockResolvedValueOnce([[]])
      .mockResolvedValueOnce([{ affectedRows: 0 }]);

    const lookupResponse = await request(app).get('/12');
    const deleteResponse = await request(app).delete('/12');

    expect(lookupResponse.status).toBe(404);
    expect(lookupResponse.body).toEqual({ error: 'missing_lookup no encontrado' });
    expect(deleteResponse.status).toBe(404);
    expect(deleteResponse.body).toEqual({ error: 'missing_lookup no encontrado' });
  });

  test('devuelve los registros encontrados y confirma su eliminación', async () => {
    const { app, definitions } = appFor('found_record', [
      ['id', 'int', 'PRI', 'auto_increment'],
      ['nombre', 'varchar(100)']
    ]);
    pool.query
      .mockResolvedValueOnce([definitions])
      .mockResolvedValueOnce([[{ id: 12, nombre: 'Registro' }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);

    const lookupResponse = await request(app).get('/12');
    const deleteResponse = await request(app).delete('/12');

    expect(lookupResponse.status).toBe(200);
    expect(lookupResponse.body).toEqual({ id: 12, nombre: 'Registro' });
    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body).toEqual({ mensaje: 'found_record eliminado' });
  });

  test('controla errores de lectura y eliminación del registro', async () => {
    const { app, definitions } = appFor('record_operation_error', [
      ['id', 'int', 'PRI', 'auto_increment'],
      ['nombre', 'varchar(100)']
    ]);
    pool.query.mockResolvedValueOnce([definitions]);
    pool.query.mockRejectedValueOnce(new Error('Read failed'));
    const lookupResponse = await request(app).get('/12');

    pool.query.mockRejectedValueOnce(new Error('Delete failed'));
    const deleteResponse = await request(app).delete('/12');

    expect(lookupResponse.status).toBe(500);
    expect(lookupResponse.body.error).toBe('No fue posible procesar la solicitud');
    expect(deleteResponse.status).toBe(500);
    expect(deleteResponse.body.error).toBe('No fue posible procesar la solicitud');
  });

  test('rechaza una actualización sin campos válidos', async () => {
    const { app, definitions } = appFor('invalid_update', [
      ['id', 'int', 'PRI', 'auto_increment'],
      ['nombre', 'varchar(100)']
    ]);
    pool.query.mockResolvedValueOnce([definitions]);

    const response = await request(app)
      .put('/12')
      .send({ desconocido: 'valor' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
  });
});
