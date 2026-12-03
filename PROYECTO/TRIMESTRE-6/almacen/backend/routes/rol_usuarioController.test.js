import express from 'express';
import request from 'supertest';
import { jest } from '@jest/globals';

jest.unstable_mockModule('../db.js', () => ({
  __esModule: true,
  default: { query: jest.fn() }
}));

const { default: pool } = await import('../db.js');
const { default: router } = await import('../RUTAS/MODULOS/rol_usuario.js');



const app = express();
app.use(express.json());
app.use('/rol_usuario', router);

const rolUsuarioColumns = [
  { Field: 'id_rol', Type: 'int', Key: 'PRI', Extra: '' },
  { Field: 'id_usuario', Type: 'int', Key: 'PRI', Extra: '' },
  { Field: 'titulo', Type: 'varchar(100)', Key: '', Extra: '' },
  { Field: 'precio', Type: 'varchar(100)', Key: '', Extra: '' },
  { Field: 'stock', Type: 'int', Key: 'MUL', Extra: '' },
  { Field: 'idcategoria', Type: 'int', Key: 'MUL', Extra: '' },
  { Field: 'id_editorial', Type: 'int', Key: 'MUL', Extra: '' }
];

describe('Rutas de roles de usuario', () => {
  beforeAll(async () => {
    pool.query
      .mockResolvedValueOnce([rolUsuarioColumns])
      .mockResolvedValueOnce([[{ id_rol: 1, id_usuario: 2, titulo: 'Rol de usuario de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/rol_usuario');
    expect(response.status).toBe(200);
    pool.query.mockReset();
  });

  beforeEach(() => {
    pool.query.mockReset();
  });

  test('GET /rol_usuario devuelve la lista paginada', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id_rol: 1, id_usuario: 2, titulo: 'Rol de usuario de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/rol_usuario');

    expect(response.status).toBe(200);
    expect(response.body.rol_usuario).toEqual([
      { id_rol: 1, id_usuario: 2, titulo: 'Rol de usuario de prueba' }
    ]);
    expect(response.body.pagination).toEqual({ page: 1, limit: 100, total: 1 });
    expect(pool.query).toHaveBeenCalledTimes(2);
  });

  test('GET /rol_usuario busca por columnas de texto', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id_rol: 2, id_usuario: 3, titulo: 'Rol de usuario de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/rol_usuario?search=Rol');

    expect(response.status).toBe(200);
    expect(pool.query).toHaveBeenNthCalledWith(
      1,
      'SELECT * FROM `rol_usuario` WHERE `titulo` LIKE ? LIMIT ? OFFSET ?',
      ['%Rol%', 100, 0]
    );
    expect(response.body.rol_usuario).toEqual([
      { id_rol: 2, id_usuario: 3, titulo: 'Rol de usuario de prueba' }
    ]);
  });

  test('GET /rol_usuario/:id_rol/:id_usuario devuelve el rol de usuario encontrado', async () => {
    pool.query.mockResolvedValueOnce([[
      { id_rol: 1, id_usuario: 2, titulo: 'Rol de usuario de prueba' }
    ]]);

    const response = await request(app).get('/rol_usuario/1/2');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id_rol: 1,
      id_usuario: 2,
      titulo: 'Rol de usuario de prueba'
    });
    expect(pool.query).toHaveBeenCalledWith(
      'SELECT * FROM `rol_usuario` WHERE `id_rol` = ? AND `id_usuario` = ?',
      ['1', '2']
    );
  });

  test('GET /rol_usuario/:id_rol/:id_usuario devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const response = await request(app).get('/rol_usuario/999/888');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'rol de usuario no encontrado' });
  });

  test('POST /rol_usuario rechaza campos que no pertenecen a la tabla', async () => {
    const response = await request(app)
      .post('/rol_usuario')
      .send({ documentoAutor: '123' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('POST /rol_usuario crea un rol de usuario e ignora campos desconocidos', async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 3 }]);

    const response = await request(app)
      .post('/rol_usuario')
      .send({ titulo: 'Rol de usuario de prueba', campoDesconocido: 'ignorado' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ mensaje: 'rol de usuario creado', id: 3 });
    expect(pool.query).toHaveBeenCalledWith(
      'INSERT INTO `rol_usuario` (`titulo`) VALUES (?)',
      ['Rol de usuario de prueba']
    );
  });

  test('POST /rol_usuario devuelve 409 si hay un valor duplicado', async () => {
    pool.query.mockRejectedValueOnce(Object.assign(new Error('Duplicado'), {
      code: 'ER_DUP_ENTRY'
    }));

    const response = await request(app)
      .post('/rol_usuario')
      .send({ titulo: 'Rol de usuario duplicado' });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('ER_DUP_ENTRY');
  });

  test('PUT /rol_usuario/:id_rol/:id_usuario rechaza campos no actualizables', async () => {
    const response = await request(app)
      .put('/rol_usuario/1/2')
      .send({ idRolUsuario: 1, campoDesconocido: 'ignorado' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('PUT /rol_usuario/:id_rol/:id_usuario actualiza un rol de usuario', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app)
      .put('/rol_usuario/1/2')
      .send({ id_rol: 1, id_usuario: 2, titulo: 'Título actualizado' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'rol de usuario actualizado' });
    expect(pool.query).toHaveBeenCalledWith(
      'UPDATE `rol_usuario` SET `titulo` = ? WHERE `id_rol` = ? AND `id_usuario` = ?',
      ['Título actualizado', '1', '2']
    );
  });

  test('PUT /rol_usuario/:id_rol/:id_usuario devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app)
      .put('/rol_usuario/999/888')
      .send({ titulo: 'Título actualizado' });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'rol de usuario no encontrado' });
  });

  test('DELETE /rol_usuario/:id_rol/:id_usuario elimina un rol de usuario', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app).delete('/rol_usuario/1/2');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'rol de usuario eliminado' });
  });

  test('DELETE /rol_usuario/:id_rol/:id_usuario devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app).delete('/rol_usuario/999/888');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'rol de usuario no encontrado' });
  });

  test('GET /rol_usuario devuelve 500 si falla la base de datos', async () => {
    pool.query.mockRejectedValueOnce(new Error('Fallo de conexión'));

    const response = await request(app).get('/rol_usuario');

    expect(response.status).toBe(500);
    expect(response.body.error).toBe('No fue posible procesar la solicitud');
  });
});