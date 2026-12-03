import express from 'express';
import request from 'supertest';
import { jest } from '@jest/globals';

jest.unstable_mockModule('../db.js', () => ({
  __esModule: true,
  default: { query: jest.fn() }
}));

const { default: pool } = await import('../db.js');
const { default: router } = await import('../RUTAS/MODULOS/rol.js');



const app = express();
app.use(express.json());
app.use('/rol', router);

const rolColumns = [
  { Field: 'idrol', Type: 'int', Key: 'PRI', Extra: 'auto_increment' },
  { Field: 'titulo', Type: 'varchar(100)', Key: '', Extra: '' },
    { Field: 'descripcion', Type: 'varchar(255)', Key: '', Extra: '' },
    { Field: 'stock', Type: 'int', Key: 'MUL', Extra: '' },
    { Field: 'idcategoria', Type: 'int', Key: 'MUL', Extra: '' },
    { Field: 'id_editorial', Type: 'int', Key: 'MUL', Extra: '' }
];

describe('Rutas de roles', () => {
  beforeAll(async () => {
    pool.query
      .mockResolvedValueOnce([rolColumns])
      .mockResolvedValueOnce([[{ id: 1, titulo: 'Rol de usuario de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/rol');
    expect(response.status).toBe(200);
    pool.query.mockReset();
  });

  beforeEach(() => {
    pool.query.mockReset();
  });

  test('GET /rol devuelve la lista paginada', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 1, titulo: 'Rol de usuario de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/rol');

    expect(response.status).toBe(200);
    expect(response.body.rol).toEqual([
      { id: 1, titulo: 'Rol de usuario de prueba' }
    ]);
    expect(response.body.pagination).toEqual({ page: 1, limit: 100, total: 1 });
    expect(pool.query).toHaveBeenCalledTimes(2);
  });

  test('GET /rol busca por columnas de texto', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 2, titulo: 'Rol de usuario de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/rol?search=Rol');

    expect(response.status).toBe(200);
    expect(pool.query).toHaveBeenNthCalledWith(
      1,
      'SELECT * FROM `rol` WHERE `titulo` LIKE ? LIMIT ? OFFSET ?',
      ['%Rol%', 100, 0]
    );
    expect(response.body.rol).toEqual([
      { id: 2, titulo: 'Rol de usuario de prueba' }
    ]);
  });

  test('GET /rol/:id devuelve el rol encontrado', async () => {
    pool.query.mockResolvedValueOnce([[
      { id: 1, titulo: 'Rol de usuario de prueba' }
    ]]);

    const response = await request(app).get('/rol/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: 1,
      titulo: 'Rol de usuario de prueba'
    });
    expect(pool.query).toHaveBeenCalledWith(
      'SELECT * FROM `rol` WHERE `idrol` = ?',
      ['1']
    );
  });

  test('GET /rol/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const response = await request(app).get('/rol/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'rol no encontrado' });
  });

  test('POST /rol rechaza campos que no pertenecen a la tabla', async () => {
    const response = await request(app)
      .post('/rol')
      .send({ documentoAutor: '123' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('POST /rol crea un rol e ignora campos desconocidos', async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 3 }]);

    const response = await request(app)
      .post('/rol')
      .send({ titulo: 'Rol de usuario de prueba', campoDesconocido: 'ignorado' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ mensaje: 'rol creado', id: 3 });
    expect(pool.query).toHaveBeenCalledWith(
      'INSERT INTO `rol` (`titulo`) VALUES (?)',
      ['Rol de usuario de prueba']
    );
  });

  test('POST /rol devuelve 409 si hay un valor duplicado', async () => {
    pool.query.mockRejectedValueOnce(Object.assign(new Error('Duplicado'), {
      code: 'ER_DUP_ENTRY'
    }));

    const response = await request(app)
      .post('/rol')
      .send({ titulo: 'Rol de usuario de prueba' });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('ER_DUP_ENTRY');
  });

  test('PUT /rol/:id rechaza campos no actualizables', async () => {
    const response = await request(app)
      .put('/rol/1')
      .send({ idrol: 1, campoDesconocido: 'ignorado' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('PUT /rol/:id actualiza un rol', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app)
      .put('/rol/1')
      .send({ idrol: 1, titulo: 'Título actualizado' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'rol actualizado' });
    expect(pool.query).toHaveBeenCalledWith(
      'UPDATE `rol` SET `titulo` = ? WHERE `idrol` = ?',
      ['Título actualizado', '1']
    );
  });

  test('PUT /rol/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app)
      .put('/rol/999')
      .send({ titulo: 'Título actualizado' });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'rol no encontrado' });
  });

  test('DELETE /rol/:id elimina un rol', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app).delete('/rol/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'rol eliminado' });
  });

  test('DELETE /rol/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app).delete('/rol/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'rol no encontrado' });
  });

  test('GET /rol devuelve 500 si falla la base de datos', async () => {
    pool.query.mockRejectedValueOnce(new Error('Fallo de conexión'));

    const response = await request(app).get('/rol');

    expect(response.status).toBe(500);
    expect(response.body.error).toBe('No fue posible procesar la solicitud');
  });
});