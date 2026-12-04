describe('Módulo de ventas', () => {
  const sales = [
    { id_venta: 1, id_cliente: 10, id_empleado: 20, fecha: '2026-10-01T09:00', total: 25000 },
    { id_venta: 2, id_cliente: 11, id_empleado: 21, fecha: '2026-10-02T10:00', total: 40000 },
  ];
  const references = {
    cliente: [{ id_cliente: 10, nombre: 'Ana' }, { id_cliente: 11, nombre: 'Carlos' }],
    empleado: [{ id_empleado: 20, nombre: 'Luis' }, { id_empleado: 21, nombre: 'Maria' }],
  };

  beforeEach(() => {
    cy.stubModuleApi('venta', sales, ['id_venta'], references);
    cy.visit('/#/modulos/venta');
    cy.wait('@getModule').its('response.statusCode').should('eq', 200);
    cy.wait('@getcliente').its('response.statusCode').should('eq', 200);
    cy.wait('@getempleado').its('response.statusCode').should('eq', 200);
    cy.get('tbody tr').should('have.length', sales.length);
  });

  it('muestra la tabla de ventas recibida de la API', () => {
    cy.contains('h1', 'Ventas').should('be.visible');
    cy.contains('tr', 'Ana').should('be.visible');
    cy.contains('tr', 'Carlos').should('be.visible');
    cy.contains('tr', '25.000').should('be.visible');
    cy.contains('tr', '40.000').should('be.visible');
  });

  it('crea una venta con cliente, empleado, fecha y total', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('label', 'Cliente').find('select').select('10');
    cy.contains('label', 'Empleado').find('select').select('20');
    cy.contains('label', 'Fecha y hora').find('input').type('2026-10-19T12:00');
    cy.contains('label', 'Total').find('input').type('30000');
    cy.contains('button', 'Guardar').click();

    cy.wait('@createModule').its('response.statusCode').should('eq', 201);
    cy.contains('tr', '30.000').should('be.visible');
  });

  it('no crea una venta si falta el total', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('label', 'Cliente').find('select').select('10');
    cy.contains('label', 'Empleado').find('select').select('20');
    cy.contains('label', 'Fecha y hora').find('input').type('2026-10-19T12:00');
    cy.contains('button', 'Guardar').click();

    cy.get('@createModule.all').should('have.length', 0);
    cy.contains('button', 'Guardar').should('be.visible');
  });

  it('edita una venta existente', () => {
    cy.contains('tr', 'Ana').within(() => cy.contains('button', 'Editar').click());
    cy.contains('label', 'Total').find('input').clear().type('35000');
    cy.contains('button', 'Guardar').click();

    cy.wait('@updateModule').its('response.statusCode').should('eq', 200);
    cy.contains('tr', '35.000').should('be.visible');
    cy.contains('tr', '25.000').should('not.exist');
  });

  it('elimina una venta existente', () => {
    cy.contains('tr', 'Ana').within(() => cy.contains('button', 'Eliminar').click());

    cy.wait('@deleteModule').its('response.statusCode').should('eq', 200);
    cy.contains('tr', 'Ana').should('not.exist');
  });
});
