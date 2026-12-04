import express from 'express';
import request from 'supertest';
import { jest } from '@jest/globals';

jest.unstable_mockModule('../db.js', () => ({
  __esModule: true,
  default: { query: jest.fn() }
}));

const { default: pool } = await import('../db.js');
const { default: router } = await import('../RUTAS/MODULOS/venta.js');

const app = express();
app.use(express.json());
app.use('/venta', router);

const ventaColumns = [
  { Field: 'idventa', Type: 'int', Key: 'PRI', Extra: 'auto_increment' },
  { Field: 'titulo', Type: 'varchar(100)', Key: '', Extra: '' },
    { Field: 'precio', Type: 'varchar(100)', Key: '', Extra: '' },
    { Field: 'stock', Type: 'int', Key: 'MUL', Extra: '' },
    { Field: 'idcategoria', Type: 'int', Key: 'MUL', Extra: '' },
    { Field: 'id_editorial', Type: 'int', Key: 'MUL', Extra: '' }
];

describe('Rutas de ventas', () => {
  beforeAll(async () => {
    pool.query
      .mockResolvedValueOnce([ventaColumns])
      .mockResolvedValueOnce([[{ id: 1, titulo: 'Venta de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/venta');
    expect(response.status).toBe(200);
    pool.query.mockReset();
  });

  beforeEach(() => {
    pool.query.mockReset();
  });

  test('GET /venta devuelve la lista paginada', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 1, titulo: 'Venta de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/venta');

    expect(response.status).toBe(200);
    expect(response.body.venta).toEqual([
      { id: 1, titulo: 'Venta de prueba' }
    ]);
    expect(response.body.pagination).toEqual({ page: 1, limit: 100, total: 1 });
    expect(pool.query).toHaveBeenCalledTimes(2);
  });

  test('GET /venta busca por columnas de texto', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 2, titulo: 'Venta de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/venta?search=Venta');

    expect(response.status).toBe(200);
    expect(pool.query).toHaveBeenNthCalledWith(
      1,
      'SELECT * FROM `venta` WHERE `titulo` LIKE ? LIMIT ? OFFSET ?',
      ['%Venta%', 100, 0]
    );
    expect(response.body.venta).toEqual([
      { id: 2, titulo: 'Venta de prueba' }
    ]);
  });

  test('GET /venta/:id devuelve la venta encontrada', async () => {
    pool.query.mockResolvedValueOnce([[
      { id: 1, titulo: 'Venta    de prueba' }
    ]]);

    const response = await request(app).get('/venta/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: 1,
      titulo: 'Venta    de prueba'
    });
    expect(pool.query).toHaveBeenCalledWith(
      'SELECT * FROM `venta` WHERE `idventa` = ?',
      ['1']
    );
  });

  test('GET /venta/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const response = await request(app).get('/venta/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'venta no encontrada' });
  });

  test('POST /venta rechaza campos que no pertenecen a la tabla', async () => {
    const response = await request(app)
      .post('/venta')
      .send({ documentoutor: '123' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('POST /venta crea una venta e ignora campos desconocidos', async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 3 }]);

    const response = await request(app)
      .post('/venta')
      .send({ titulo: 'Venta de prueba', campoDesconocido: 'ignorado' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ mensaje: 'venta creada', id: 3 });
    expect(pool.query).toHaveBeenCalledWith(
      'INSERT INTO `venta` (`titulo`) VALUES (?)',
      ['Venta de prueba']
    );
  });

  test('POST /venta devuelve 409 si hay un valor duplicado', async () => {
    pool.query.mockRejectedValueOnce(Object.assign(new Error('Duplicado'), {
      code: 'ER_DUP_ENTRY'
    }));

    const response = await request(app)
      .post('/venta')
      .send({ titulo: 'Venta de prueba ' });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('ER_DUP_ENTRY');
  });

  test('PUT /venta/:id rechaza campos no actualizables', async () => {
    const response = await request(app)
      .put('/venta/1')
      .send({ idVenta: 1, campoDesconocido: 'ignorado' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('PUT /venta/:id actualiza una venta', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app)
      .put('/venta/1')
      .send({ idVenta: 1, titulo: 'Título actualizado' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'venta actualizada' });
    expect(pool.query).toHaveBeenCalledWith(
      'UPDATE `venta` SET `titulo` = ? WHERE `idventa` = ?',
      ['Título actualizado', '1']
    );
  });

  test('PUT /venta/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app)
      .put('/venta/999')
      .send({ titulo: 'Título actualizado' });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'venta no encontrada' });
  });

  test('DELETE /venta/:id elimina una venta', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app).delete('/venta/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'venta eliminada' });
  });

  test('DELETE /venta/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app).delete('/venta/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'venta no encontrada' });
  });

  test('GET /venta devuelve 500 si falla la base de datos', async () => {
    pool.query.mockRejectedValueOnce(new Error('Fallo de conexión'));

    const response = await request(app).get('/venta');

    expect(response.status).toBe(500);
    expect(response.body.error).toBe('No fue posible procesar la solicitud');
  });
});