import express from 'express';
import request from 'supertest';
import { jest } from '@jest/globals';

jest.unstable_mockModule('../db.js', () => ({
  __esModule: true,
  default: { query: jest.fn() }
}));

const { default: pool } = await import('../db.js');
const { default: router } = await import('../RUTAS/MODULOS/metodo_pago.js');



const app = express();
app.use(express.json());
app.use('/metodo_pago', router);

const metodoPagoColumns = [
  { Field: 'idmetodo_pago', Type: 'int', Key: 'PRI', Extra: 'auto_increment' },
  { Field: 'titulo', Type: 'varchar(100)', Key: '', Extra: '' },
    { Field: 'precio', Type: 'varchar(100)', Key: '', Extra: '' },
    { Field: 'stock', Type: 'int', Key: 'MUL', Extra: '' },
    { Field: 'idcategoria', Type: 'int', Key: 'MUL', Extra: '' },
    { Field: 'id_editorial', Type: 'int', Key: 'MUL', Extra: '' }
];

describe('Rutas de métodos de pago', () => {
  beforeAll(async () => {
    pool.query
      .mockResolvedValueOnce([metodoPagoColumns])
      .mockResolvedValueOnce([[{ id: 1, titulo: 'Método de pago de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/metodo_pago');
    expect(response.status).toBe(200);
    pool.query.mockReset();
  });

  beforeEach(() => {
    pool.query.mockReset();
  });

  test('GET /metodo_pago devuelve la lista paginada', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 1, titulo: 'Método de pago de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/metodo_pago');

    expect(response.status).toBe(200);
    expect(response.body.metodo_pago).toEqual([
      { id: 1, titulo: 'Método de pago de prueba' }
    ]);
    expect(response.body.pagination).toEqual({ page: 1, limit: 100, total: 1 });
    expect(pool.query).toHaveBeenCalledTimes(2);
  });

  test('GET /metodo_pago busca por columnas de texto', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 2, titulo: 'Método de pago de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/metodo_pago?search=Método');

    expect(response.status).toBe(200);
    expect(pool.query).toHaveBeenNthCalledWith(
      1,
      'SELECT * FROM `metodo_pago` WHERE `titulo` LIKE ? LIMIT ? OFFSET ?',
      ['%Método%', 100, 0]
    );
    expect(response.body.metodo_pago).toEqual([
      { id: 2, titulo: 'Método de pago de prueba' }
    ]);
  });

  test('GET /metodo_pago/:id devuelve el método de pago encontrado', async () => {
    pool.query.mockResolvedValueOnce([[
      { id: 1, titulo: 'Método de pago de prueba' }
    ]]);

    const response = await request(app).get('/metodo_pago/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: 1,
      titulo: 'Método de pago de prueba'
    });
    expect(pool.query).toHaveBeenCalledWith(
      'SELECT * FROM `metodo_pago` WHERE `idmetodo_pago` = ?',
      ['1']
    );
  });

  test('GET /metodo_pago/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const response = await request(app).get('/metodo_pago/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'método de pago no encontrado' });
  });

  test('POST /metodo_pago rechaza campos que no pertenecen a la tabla', async () => {
    const response = await request(app)
      .post('/metodo_pago')
      .send({ documentoAutor: '123' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('POST /metodo_pago crea un método de pago e ignora campos desconocidos', async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 3 }]);

    const response = await request(app)
      .post('/metodo_pago')
      .send({ titulo: 'Método de pago de prueba', campoDesconocido: 'ignorado' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ mensaje: 'método de pago creado', id: 3 });
    expect(pool.query).toHaveBeenCalledWith(
      'INSERT INTO `metodo_pago` (`titulo`) VALUES (?)',
      ['Método de pago de prueba']
    );
  });

  test('POST /metodo_pago devuelve 409 si hay un valor duplicado', async () => {
    pool.query.mockRejectedValueOnce(Object.assign(new Error('Duplicado'), {
      code: 'ER_DUP_ENTRY'
    }));

    const response = await request(app)
      .post('/metodo_pago')
      .send({ titulo: 'Método de pago duplicado' });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('ER_DUP_ENTRY');
  });

  test('PUT /metodo_pago/:id rechaza campos no actualizables', async () => {
    const response = await request(app)
      .put('/metodo_pago/1')
      .send({ idMetodoPago: 1, campoDesconocido: 'ignorado' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('PUT /metodo_pago/:id actualiza un método de pago', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app)
      .put('/metodo_pago/1')
      .send({ idMetodoPago: 1, titulo: 'Título actualizado' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'método de pago actualizado' });
    expect(pool.query).toHaveBeenCalledWith(
      'UPDATE `metodo_pago` SET `titulo` = ? WHERE `idmetodo_pago` = ?',
      ['Título actualizado', '1']
    );
  });

  test('PUT /metodo_pago/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app)
      .put('/metodo_pago/999')
      .send({ titulo: 'Título actualizado' });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'método de pago no encontrado' });
  });

  test('DELETE /metodo_pago/:id elimina un método de pago', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app).delete('/metodo_pago/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'método de pago eliminado' });
  });

  test('DELETE /metodo_pago/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app).delete('/metodo_pago/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'método de pago no encontrado' });
  });

  test('GET /metodo_pago devuelve 500 si falla la base de datos', async () => {
    pool.query.mockRejectedValueOnce(new Error('Fallo de conexión'));

    const response = await request(app).get('/metodo_pago');

    expect(response.status).toBe(500);
    expect(response.body.error).toBe('No fue posible procesar la solicitud');
  });
});