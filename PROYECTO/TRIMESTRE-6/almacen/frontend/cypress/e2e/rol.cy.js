describe('Módulo de roles', () => {
  const roles = [
    { id_rol: 1, nombre: 'Administrador', descripcion: 'Acceso completo' },
    { id_rol: 2, nombre: 'Vendedor', descripcion: 'Gestiona ventas' },
    { id_rol: 3, nombre: 'Cliente', descripcion: 'Consulta catalogo' },
  ];

  beforeEach(() => {
    cy.stubModuleApi('rol', roles, ['id_rol']);
    cy.visit('/#/modulos/rol');
    cy.wait('@getModule').its('response.statusCode').should('eq', 200);
    cy.get('tbody tr').should('have.length', roles.length);
  });

  it('muestra la tabla de roles recibida de la API', () => {
    cy.contains('h1', 'Roles').should('be.visible');
    cy.contains('tr', 'Administrador').should('be.visible');
    cy.contains('tr', 'Vendedor').should('be.visible');
    cy.contains('tr', 'Cliente').should('be.visible');
  });

  it('crea un rol con nombre y descripción', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('label', 'Nombre').find('input').type('Supervisor');
    cy.contains('label', 'Descripción').find('input').type('Gestiona equipo');
    cy.contains('button', 'Guardar').click();

    cy.wait('@createModule').its('response.statusCode').should('eq', 201);
    cy.contains('tr', 'Supervisor').should('be.visible');
  });

  it('no crea un rol sin nombre', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('label', 'Descripción').find('input').type('Gestiona equipo');
    cy.contains('button', 'Guardar').click();

    cy.get('@createModule.all').should('have.length', 0);
    cy.contains('button', 'Guardar').should('be.visible');
  });

  it('edita un rol existente', () => {
    cy.contains('tr', 'Vendedor').within(() => cy.contains('button', 'Editar').click());
    cy.contains('label', 'Nombre').find('input').clear().type('Supervisor');
    cy.contains('label', 'Descripción').find('input').clear().type('Supervisa equipo');
    cy.contains('button', 'Guardar').click();

    cy.wait('@updateModule').its('response.statusCode').should('eq', 200);
    cy.contains('tr', 'Supervisor').should('be.visible');
    cy.contains('tr', 'Vendedor').should('not.exist');
  });

  it('elimina un rol existente', () => {
    cy.contains('tr', 'Vendedor').within(() => cy.contains('button', 'Eliminar').click());

    cy.wait('@deleteModule').its('response.statusCode').should('eq', 200);
    cy.contains('tr', 'Vendedor').should('not.exist');
  });
});
