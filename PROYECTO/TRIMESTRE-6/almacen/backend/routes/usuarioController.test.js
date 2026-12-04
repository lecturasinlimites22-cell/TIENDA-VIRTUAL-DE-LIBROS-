import express from 'express';
import request from 'supertest';
import { jest } from '@jest/globals';

jest.unstable_mockModule('../db.js', () => ({
  __esModule: true,
  default: { query: jest.fn() }
}));

const { default: pool } = await import('../db.js');
const { default: router } = await import('../RUTAS/MODULOS/usuario.js');



const app = express();
app.use(express.json());
app.use('/usuario', router);

const usuarioColumns = [
  { Field: 'idusuario', Type: 'int', Key: 'PRI', Extra: 'auto_increment' },
  { Field: 'nombre', Type: 'varchar(100)', Key: '', Extra: '' },
    { Field: 'email', Type: 'varchar(100)', Key: '', Extra: '' },
    { Field: 'stock', Type: 'int', Key: 'MUL', Extra: '' },
    { Field: 'idcategoria', Type: 'int', Key: 'MUL', Extra: '' },
    { Field: 'id_editorial', Type: 'int', Key: 'MUL', Extra: '' }
];

describe('Rutas de usuarios', () => {
  beforeAll(async () => {
    pool.query
      .mockResolvedValueOnce([usuarioColumns])
      .mockResolvedValueOnce([[{ id: 1, nombre: 'Usuario de prueba', email: 'usuario@example.com' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/usuario');
    expect(response.status).toBe(200);
    pool.query.mockReset();
  });

  beforeEach(() => {
    pool.query.mockReset();
  });

  test('GET /usuario devuelve la lista paginada', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 1, nombre: 'Usuario de prueba', email: 'usuario@example.com' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/usuario');

    expect(response.status).toBe(200);
    expect(response.body.usuario).toEqual([
      { id: 1, nombre: 'Usuario de prueba', email: 'usuario@example.com' }
    ]);
    expect(response.body.pagination).toEqual({ page: 1, limit: 100, total: 1 });
    expect(pool.query).toHaveBeenCalledTimes(2);
  });

  test('GET /usuario busca por columnas de texto', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 2, nombre: 'Usuario de prueba', email: 'usuario@example.com' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/usuario?search=Usuario');

    expect(response.status).toBe(200);
    expect(pool.query).toHaveBeenNthCalledWith(
      1,
      'SELECT * FROM `usuario` WHERE `nombre` LIKE ? LIMIT ? OFFSET ?',
      ['%Usuario%', 100, 0]
    );
    expect(response.body.usuario).toEqual([
      { id: 2, nombre: 'Usuario de prueba', email: 'usuario@example.com' }
    ]);
  });

  test('GET /usuario/:id devuelve el usuario encontrado', async () => {
    pool.query.mockResolvedValueOnce([[
      { id: 1, nombre: 'Usuario de prueba', email: 'usuario@example.com'}
    ]]);

    const response = await request(app).get('/usuario/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: 1,
      nombre: 'Usuario de prueba',
      email: 'usuario@example.com'
    });
    expect(pool.query).toHaveBeenCalledWith(
      'SELECT * FROM `usuario` WHERE `idusuario` = ?',
      ['1']
    );
  });

  test('GET /usuario/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const response = await request(app).get('/usuario/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'usuario no encontrado' });
  });

  test('POST /usuario rechaza campos que no pertenecen a la tabla', async () => {
    const response = await request(app)
      .post('/usuario')
      .send({ documentoAutor: '123' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('POST /usuario crea un usuario e ignora campos desconocidos', async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 3 }]);

    const response = await request(app)
      .post('/usuario')
      .send({ nombre: 'Usuario de prueba', email: 'usuario@example.com',campoDesconocido: 'ignorado' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ mensaje: 'usuario creado', id: 3 });
    expect(pool.query).toHaveBeenCalledWith(
      'INSERT INTO `usuario` (`nombre`, `email`) VALUES (?, ?)',
      ['Usuario de prueba', 'usuario@example.com']
    );
  });

  test('POST /usuario devuelve 409 si hay un valor duplicado', async () => {
    pool.query.mockRejectedValueOnce(Object.assign(new Error('Duplicado'), {
      code: 'ER_DUP_ENTRY'
    }));

    const response = await request(app)
      .post('/usuario')
      .send({ nombre: 'Usuario de prueba', email: 'usuario@example.com', documentoAutor: '123' });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('ER_DUP_ENTRY');
  });

  test('PUT /usuario/:id rechaza campos no actualizables', async () => {
    const response = await request(app)
      .put('/usuario/1')
      .send({ id: 1, campoDesconocido: 'ignorado' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('PUT /usuario/:id actualiza un usuario', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app)
      .put('/usuario/1')
      .send({ id: 1, nombre: 'Usuario actualizado', email: 'usuario.actualizado@example.com' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'usuario actualizado' });
    expect(pool.query).toHaveBeenCalledWith(
      'UPDATE `usuario` SET `nombre` = ?, `email` = ? WHERE `idusuario` = ?',
      ['Usuario actualizado', 'usuario.actualizado@example.com', '1']
    );
  });

  test('PUT /usuario/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app)
      .put('/usuario/999')
      .send({ nombre: 'Usuario actualizado', email: 'usuario.actualizado@example.com' });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'usuario no encontrado' });
  });

  test('DELETE /usuario/:id elimina un usuario', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app).delete('/usuario/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'usuario eliminado' });
  });

  test('DELETE /usuario/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app).delete('/usuario/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'usuario no encontrado' });
  });

  test('GET /usuario devuelve 500 si falla la base de datos', async () => {
    pool.query.mockRejectedValueOnce(new Error('Fallo de conexión'));

    const response = await request(app).get('/usuario');

    expect(response.status).toBe(500);
    expect(response.body.error).toBe('No fue posible procesar la solicitud');
  });
});