describe('Módulo de libros', () => {
  const books = [
    { id_libro: 1, titulo: 'El principito', precio: 25000, stock: 8, id_categoria: 1, id_editorial: 1 },
    { id_libro: 2, titulo: 'Cien años de soledad', precio: 30000, stock: 5, id_categoria: 1, id_editorial: 1 },
    { id_libro: 3, titulo: 'Don Quijote de la Mancha', precio: 35000, stock: 4, id_categoria: 1, id_editorial: 1 },
  ];
  const references = {
    categoria: [{ id_categoria: 1, nombre: 'Novelas' }],
    editorial: [{ id_editorial: 1, nombre: 'Planeta' }],
  };

  beforeEach(() => {
    cy.stubModuleApi('libro', books, ['id_libro'], references);
    cy.visit('/#/modulos/libro');
    cy.wait('@getModule').its('response.statusCode').should('eq', 200);
    cy.wait('@getcategoria').its('response.statusCode').should('eq', 200);
    cy.wait('@geteditorial').its('response.statusCode').should('eq', 200);
    cy.get('tbody tr').should('have.length', books.length);
  });

  it('muestra la tabla de libros recibida de la API', () => {
    cy.contains('h1', 'Libros').should('be.visible');
    cy.contains('tr', 'El principito').should('be.visible');
    cy.contains('tr', 'Cien años de soledad').should('be.visible');
    cy.contains('tr', 'Don Quijote de la Mancha').should('be.visible');
  });

  it('crea un libro', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('label', 'Título').find('input').type('Harry Potter');
    cy.contains('label', 'Precio').find('input').type('45000');
    cy.contains('label', 'Existencias').find('input').type('10');
    cy.contains('label', 'Categoría').find('select').select('1');
    cy.contains('label', 'Editorial').find('select').select('1');
    cy.contains('button', 'Guardar').click();

    cy.wait('@createModule').its('response.statusCode').should('eq', 201);
    cy.contains('tr', 'Harry Potter').should('be.visible');
  });

  it('no crea un libro sin completar los campos requeridos', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('button', 'Guardar').click();

    cy.get('@createModule.all').should('have.length', 0);
    cy.contains('button', 'Guardar').should('be.visible');
  });

  it('edita un libro', () => {
    cy.contains('tr', 'El principito').within(() => cy.contains('button', 'Editar').click());
    cy.contains('label', 'Título').find('input').clear().type('Harry Potter y la piedra filosofal');
    cy.contains('label', 'Precio').find('input').clear().type('45000');
    cy.contains('label', 'Existencias').find('input').clear().type('10');
    cy.contains('label', 'Categoría').find('select').select('1');
    cy.contains('label', 'Editorial').find('select').select('1');
    cy.contains('button', 'Guardar').click();

    cy.wait('@updateModule').its('response.statusCode').should('eq', 200);
    cy.contains('tr', 'Harry Potter y la piedra filosofal').should('be.visible');
    cy.contains('tr', 'El principito').should('not.exist');
  });

  it('elimina un libro', () => {
    cy.contains('tr', 'El principito').within(() => cy.contains('button', 'Eliminar').click());

    cy.wait('@deleteModule').its('response.statusCode').should('eq', 200);
    cy.contains('tr', 'El principito').should('not.exist');
  });
});
