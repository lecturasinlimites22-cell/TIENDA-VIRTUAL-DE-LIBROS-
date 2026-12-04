import express from 'express';
import request from 'supertest';
import { jest } from '@jest/globals';

jest.unstable_mockModule('../db.js', () => ({
  __esModule: true,
  default: { query: jest.fn() }
}));

const { default: pool } = await import('../db.js');
const { default: router } = await import('../RUTAS/MODULOS/pago.js');
const app = express();
app.use(express.json());
app.use('/pago', router);

const metodoPagoColumns = [
  { Field: 'idpago', Type: 'int', Key: 'PRI', Extra: 'auto_increment' },
  { Field: 'titulo', Type: 'varchar(100)', Key: '', Extra: '' },
    { Field: 'precio', Type: 'varchar(100)', Key: '', Extra: '' },
    { Field: 'stock', Type: 'int', Key: 'MUL', Extra: '' },
    { Field: 'idcategoria', Type: 'int', Key: 'MUL', Extra: '' },
    { Field: 'id_editorial', Type: 'int', Key: 'MUL', Extra: '' }
];

describe('Rutas de pagos', () => {
  beforeAll(async () => {
    pool.query
      .mockResolvedValueOnce([metodoPagoColumns])
      .mockResolvedValueOnce([[{ id: 1, titulo: 'pago de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/pago');
    expect(response.status).toBe(200);
    pool.query.mockReset();
  });

  beforeEach(() => {
    pool.query.mockReset();
  });

  test('GET /pago devuelve la lista paginada', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 1, titulo: 'pago de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/pago');

    expect(response.status).toBe(200);
    expect(response.body.pago).toEqual([
      { id: 1, titulo: 'pago de prueba' }
    ]);
    expect(response.body.pagination).toEqual({ page: 1, limit: 100, total: 1 });
    expect(pool.query).toHaveBeenCalledTimes(2);
  });

  test('GET /pago busca por columnas de texto', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 2, titulo: 'pago de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/pago?search=pago');

    expect(response.status).toBe(200);
    expect(pool.query).toHaveBeenNthCalledWith(
      1,
      'SELECT * FROM `pago` WHERE `titulo` LIKE ? LIMIT ? OFFSET ?',
      ['%pago%', 100, 0]
    );
    expect(response.body.pago).toEqual([
      { id: 2, titulo: 'pago de prueba' }
    ]);
  });

  test('GET /pago/:id devuelve el pago encontrado', async () => {
    pool.query.mockResolvedValueOnce([[
      { id: 1, titulo: 'pago de prueba' }
    ]]);

    const response = await request(app).get('/pago/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: 1,
      titulo: 'pago de prueba'
    });
    expect(pool.query).toHaveBeenCalledWith(
      'SELECT * FROM `pago` WHERE `idpago` = ?',
      ['1']
    );
  });

  test('GET /pago/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const response = await request(app).get('/pago/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'pago no encontrado' });
  });

  test('POST /pago rechaza campos que no pertenecen a la tabla', async () => {
    const response = await request(app)
      .post('/pago')
      .send({ documentoAutor: '123' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('POST /pago crea un pago e ignora campos desconocidos', async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 3 }]);

    const response = await request(app)
      .post('/pago')
      .send({ titulo: 'pago de prueba', campoDesconocido: 'ignorado' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ mensaje: 'pago creado', id: 3 });
    expect(pool.query).toHaveBeenCalledWith(
      'INSERT INTO `pago` (`titulo`) VALUES (?)',
      ['pago de prueba']
    );
  });

  test('POST /pago devuelve 409 si hay un valor duplicado', async () => {
    pool.query.mockRejectedValueOnce(Object.assign(new Error('Duplicado'), {
      code: 'ER_DUP_ENTRY'
    }));

    const response = await request(app)
      .post('/pago')
      .send({ titulo: 'pago duplicado' });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('ER_DUP_ENTRY');
  });

  test('PUT /pago/:id rechaza campos no actualizables', async () => {
    const response = await request(app)
      .put('/pago/1')
      .send({ idpago: 1, campoDesconocido: 'ignorado' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('PUT /pago/:id actualiza un pago', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app)
      .put('/pago/1')
      .send({ idpago: 1, titulo: 'Título actualizado' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'pago actualizado' });
    expect(pool.query).toHaveBeenCalledWith(
      'UPDATE `pago` SET `titulo` = ? WHERE `idpago` = ?',
      ['Título actualizado', '1']
    );
  });

  test('PUT /pago/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app)
      .put('/pago/999')
      .send({ titulo: 'Título actualizado' });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'pago no encontrado' });
  });

  test('DELETE /pago/:id elimina un pago', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app).delete('/pago/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'pago eliminado' });
  });

  test('DELETE /pago/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app).delete('/pago/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'pago no encontrado' });
  });

  test('GET /pago devuelve 500 si falla la base de datos', async () => {
    pool.query.mockRejectedValueOnce(new Error('Fallo de conexión'));

    const response = await request(app).get('/pago');

    expect(response.status).toBe(500);
    expect(response.body.error).toBe('No fue posible procesar la solicitud');
  });
});