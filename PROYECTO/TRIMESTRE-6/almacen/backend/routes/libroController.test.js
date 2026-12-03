import express from 'express';
import request from 'supertest';
import { jest } from '@jest/globals';

jest.unstable_mockModule('../db.js', () => ({
  __esModule: true,
  default: { query: jest.fn() }
}));

const { default: pool } = await import('../db.js');
const { default: router } = await import('../RUTAS/MODULOS/libro.js');

const app = express();
app.use(express.json());
app.use('/libro', router);

const libroColumns = [
  { Field: 'idlibro', Type: 'int', Key: 'PRI', Extra: 'auto_increment' },
  { Field: 'titulo', Type: 'varchar(100)', Key: '', Extra: '' },
    { Field: 'precio', Type: 'varchar(100)', Key: '', Extra: '' },
    { Field: 'stock', Type: 'int', Key: 'MUL', Extra: '' },
    { Field: 'idcategoria', Type: 'int', Key: 'MUL', Extra: '' },
    { Field: 'id_editorial', Type: 'int', Key: 'MUL', Extra: '' }
];

describe('Rutas de libros', () => {
  beforeAll(async () => {
    pool.query
      .mockResolvedValueOnce([libroColumns])
      .mockResolvedValueOnce([[{ id: 1, titulo: 'Libro de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/libro');
    expect(response.status).toBe(200);
    pool.query.mockReset();
  });

  beforeEach(() => {
    pool.query.mockReset();
  });

  test('GET /libro devuelve la lista paginada', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 1, titulo: 'Libro de prueba' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/libro');

    expect(response.status).toBe(200);
    expect(response.body.libro).toEqual([
      { id: 1, titulo: 'Libro de prueba' }
    ]);
    expect(response.body.pagination).toEqual({ page: 1, limit: 100, total: 1 });
    expect(pool.query).toHaveBeenCalledTimes(2);
  });

  test('GET /libro busca por columnas de texto', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 2, titulo: 'Isabel Allende' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const response = await request(app).get('/libro?search=Isabel');

    expect(response.status).toBe(200);
    expect(pool.query).toHaveBeenNthCalledWith(
      1,
      'SELECT * FROM `libro` WHERE `titulo` LIKE ? LIMIT ? OFFSET ?',
      ['%Isabel%', 100, 0]
    );
    expect(response.body.libro).toEqual([
      { id: 2, titulo: 'Isabel Allende' }
    ]);
  });

  test('GET /libro/:id devuelve el libro encontrado', async () => {
    pool.query.mockResolvedValueOnce([[
      { id: 1, titulo: 'Libro de prueba' }
    ]]);

    const response = await request(app).get('/libro/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: 1,
      titulo: 'Libro de prueba'
    });
    expect(pool.query).toHaveBeenCalledWith(
      'SELECT * FROM `libro` WHERE `idlibro` = ?',
      ['1']
    );
  });

  test('GET /libro/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const response = await request(app).get('/libro/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'libro no encontrado' });
  });

  test('POST /libro rechaza campos que no pertenecen a la tabla', async () => {
    const response = await request(app)
      .post('/libro')
      .send({ documentoAutor: '123' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('POST /libro crea un libro e ignora campos desconocidos', async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 3 }]);

    const response = await request(app)
      .post('/libro')
      .send({ titulo: 'Libro de prueba', campoDesconocido: 'ignorado' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ mensaje: 'libro creado', id: 3 });
    expect(pool.query).toHaveBeenCalledWith(
      'INSERT INTO `libro` (`titulo`) VALUES (?)',
      ['Libro de prueba']
    );
  });

  test('POST /libro devuelve 409 si hay un valor duplicado', async () => {
    pool.query.mockRejectedValueOnce(Object.assign(new Error('Duplicado'), {
      code: 'ER_DUP_ENTRY'
    }));

    const response = await request(app)
      .post('/libro')
      .send({ titulo: 'Libro duplicado' });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('ER_DUP_ENTRY');
  });

  test('PUT /libro/:id rechaza campos no actualizables', async () => {
    const response = await request(app)
      .put('/libro/1')
      .send({ idLibro: 1, campoDesconocido: 'ignorado' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No se enviaron campos válidos' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('PUT /libro/:id actualiza un libro', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app)
      .put('/libro/1')
      .send({ idLibro: 1, titulo: 'Título actualizado' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'libro actualizado' });
    expect(pool.query).toHaveBeenCalledWith(
      'UPDATE `libro` SET `titulo` = ? WHERE `idlibro` = ?',
      ['Título actualizado', '1']
    );
  });

  test('PUT /libro/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app)
      .put('/libro/999')
      .send({ titulo: 'Título actualizado' });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'libro no encontrado' });
  });

  test('DELETE /libro/:id elimina un libro', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app).delete('/libro/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensaje: 'libro eliminado' });
  });

  test('DELETE /libro/:id devuelve 404 si no existe', async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app).delete('/libro/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'libro no encontrado' });
  });

  test('GET /libro devuelve 500 si falla la base de datos', async () => {
    pool.query.mockRejectedValueOnce(new Error('Fallo de conexión'));

    const response = await request(app).get('/libro');

    expect(response.status).toBe(500);
    expect(response.body.error).toBe('No fue posible procesar la solicitud');
  });
});