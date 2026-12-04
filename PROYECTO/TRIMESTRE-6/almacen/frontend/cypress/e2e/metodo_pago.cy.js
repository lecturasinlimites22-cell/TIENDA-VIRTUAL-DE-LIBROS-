describe('Módulo de métodos de pago', () => {
  const paymentMethods = [
    { id_metodo_pago: 1, nombre: 'Efectivo' },
    { id_metodo_pago: 2, nombre: 'Tarjeta' },
    { id_metodo_pago: 3, nombre: 'Transferencia' },
  ];

  beforeEach(() => {
    cy.stubModuleApi('metodo_pago', paymentMethods, ['id_metodo_pago']);
    cy.visit('/#/modulos/metodo_pago');
    cy.wait('@getModule').its('response.statusCode').should('eq', 200);
    cy.get('tbody tr').should('have.length', paymentMethods.length);
  });

  it('muestra la tabla de métodos de pago recibida de la API', () => {
    cy.contains('h1', 'Métodos de pago').should('be.visible');
    cy.contains('tr', 'Efectivo').should('be.visible');
    cy.contains('tr', 'Tarjeta').should('be.visible');
    cy.contains('tr', 'Transferencia').should('be.visible');
  });

  it('crea un método de pago', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('label', 'Nombre').find('select').select('Nequi');
    cy.contains('button', 'Guardar').click();

    cy.wait('@createModule').its('response.statusCode').should('eq', 201);
    cy.contains('tr', 'Nequi').should('be.visible');
  });

  it('no crea un método sin seleccionar el nombre', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('button', 'Guardar').click();

    cy.get('@createModule.all').should('have.length', 0);
    cy.contains('button', 'Guardar').should('be.visible');
  });

  it('edita un método de pago', () => {
    cy.contains('tr', 'Efectivo').within(() => cy.contains('button', 'Editar').click());
    cy.contains('label', 'Nombre').find('select').select('Nequi');
    cy.contains('button', 'Guardar').click();

    cy.wait('@updateModule').its('response.statusCode').should('eq', 200);
    cy.contains('tr', 'Nequi').should('be.visible');
    cy.contains('tr', 'Efectivo').should('not.exist');
  });

  it('elimina un método de pago', () => {
    cy.contains('tr', 'Efectivo').within(() => cy.contains('button', 'Eliminar').click());

    cy.wait('@deleteModule').its('response.statusCode').should('eq', 200);
    cy.contains('tr', 'Efectivo').should('not.exist');
  });
});
