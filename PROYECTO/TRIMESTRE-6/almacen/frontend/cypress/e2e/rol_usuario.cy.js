describe('Módulo de roles de usuario', () => {
  const assignments = [
    { id_rol: 1, id_usuario: 1 },
    { id_rol: 2, id_usuario: 2 },
  ];
  const references = {
    rol: [{ id_rol: 1, nombre: 'Administrador' }, { id_rol: 2, nombre: 'Vendedor' }],
    usuario: [{ id_usuario: 1, username: 'Ana' }, { id_usuario: 2, username: 'Carlos' }],
  };

  beforeEach(() => {
    cy.stubModuleApi('rol_usuario', assignments, ['id_rol', 'id_usuario'], references);
    cy.visit('/#/modulos/rol_usuario');
    cy.wait('@getModule').its('response.statusCode').should('eq', 200);
    cy.wait('@getrol').its('response.statusCode').should('eq', 200);
    cy.wait('@getusuario').its('response.statusCode').should('eq', 200);
    cy.get('tbody tr').should('have.length', assignments.length);
  });

  it('muestra las asignaciones en la tabla', () => {
    cy.contains('h1', 'Roles de usuario').should('be.visible');
    cy.contains('tr', 'Administrador').should('be.visible');
    cy.contains('tr', 'Ana').should('be.visible');
    cy.contains('tr', 'Vendedor').should('be.visible');
    cy.contains('tr', 'Carlos').should('be.visible');
  });

  it('asigna un rol a un usuario', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('label', 'Rol').find('select').select('2');
    cy.contains('label', 'Usuario').find('select').select('1');
    cy.contains('button', 'Guardar').click();

    cy.wait('@createModule').its('response.statusCode').should('eq', 201);
    cy.contains('tr', 'Vendedor').should('be.visible');
    cy.get('tbody tr').should('have.length', 3);
  });

  it('no crea una asignación si falta uno de los campos', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('label', 'Rol').find('select').select('2');
    cy.contains('button', 'Guardar').click();

    cy.get('@createModule.all').should('have.length', 0);
    cy.contains('button', 'Guardar').should('be.visible');
  });

  it('elimina una asignación', () => {
    cy.contains('tr', 'Ana').within(() => cy.contains('button', 'Eliminar').click());

    cy.wait('@deleteModule').its('response.statusCode').should('eq', 200);
    cy.get('tbody tr').should('have.length', 1);
    cy.contains('tr', 'Ana').should('not.exist');
  });
});
