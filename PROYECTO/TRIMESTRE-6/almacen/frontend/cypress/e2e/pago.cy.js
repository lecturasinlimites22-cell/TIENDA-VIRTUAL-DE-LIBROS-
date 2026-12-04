describe('Módulo de pagos', () => {
  const payments = [
    { id_pago: 1, id_venta: 10, id_metodo_pago: 1, monto: 25000, fecha_pago: '2026-10-01T09:00' },
    { id_pago: 2, id_venta: 11, id_metodo_pago: 2, monto: 40000, fecha_pago: '2026-10-02T10:00' },
  ];
  const references = {
    venta: [{ id_venta: 10, total: 25000 }, { id_venta: 11, total: 40000 }],
    metodo_pago: [{ id_metodo_pago: 1, nombre: 'Efectivo' }, { id_metodo_pago: 2, nombre: 'Tarjeta' }],
  };

  beforeEach(() => {
    cy.stubModuleApi('pago', payments, ['id_pago'], references);
    cy.visit('/#/modulos/pago');
    cy.wait('@getModule').its('response.statusCode').should('eq', 200);
    cy.wait('@getventa').its('response.statusCode').should('eq', 200);
    cy.wait('@getmetodo_pago').its('response.statusCode').should('eq', 200);
    cy.get('tbody tr').should('have.length', payments.length);
  });

  it('muestra la tabla de pagos recibida de la API', () => {
    cy.contains('h1', 'Pagos').should('be.visible');
    cy.contains('tr', 'Efectivo').should('be.visible');
    cy.contains('tr', 'Tarjeta').should('be.visible');
  });

  it('crea un pago con venta, método, monto y fecha', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('label', 'Venta').find('select').select('10');
    cy.contains('label', 'Método de pago').find('select').select('1');
    cy.contains('label', 'Monto').find('input').type('30000');
    cy.contains('label', 'Fecha y hora de pago').find('input').type('2026-10-19T12:00');
    cy.contains('button', 'Guardar').click();

    cy.wait('@createModule').its('response.statusCode').should('eq', 201);
    cy.contains('tr', 'Efectivo').should('be.visible');
    cy.contains('tr', '30.000').should('be.visible');
  });

  it('no crea un pago si faltan campos obligatorios', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('label', 'Método de pago').find('select').select('1');
    cy.contains('button', 'Guardar').click();

    cy.get('@createModule.all').should('have.length', 0);
    cy.contains('button', 'Guardar').should('be.visible');
  });

  it('edita un pago existente', () => {
    cy.contains('tr', 'Efectivo').within(() => cy.contains('button', 'Editar').click());
    cy.contains('label', 'Monto').find('input').clear().type('35000');
    cy.contains('button', 'Guardar').click();

    cy.wait('@updateModule').its('response.statusCode').should('eq', 200);
    cy.contains('tr', '35.000').should('be.visible');
  });

  it('elimina un pago existente', () => {
    cy.contains('tr', 'Efectivo').within(() => cy.contains('button', 'Eliminar').click());

    cy.wait('@deleteModule').its('response.statusCode').should('eq', 200);
    cy.contains('tr', 'Efectivo').should('not.exist');
  });
});
