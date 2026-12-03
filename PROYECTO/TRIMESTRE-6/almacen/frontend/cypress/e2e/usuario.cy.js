describe('Módulo de usuarios', () => {
  const users = [
    { id_usuario: 1, username: 'Ana', password: 'secret123', correo: 'ana@example.com' },
    { id_usuario: 2, username: 'Carlos', password: 'secret123', correo: 'carlos@example.com' },
    { id_usuario: 3, username: 'Maria', password: 'secret123', correo: 'maria@example.com' },
  ];

  beforeEach(() => {
    cy.stubModuleApi('usuario', users, ['id_usuario']);
    cy.visit('/#/modulos/usuario');
    cy.wait('@getModule').its('response.statusCode').should('eq', 200);
    cy.get('tbody tr').should('have.length', users.length);
  });

  it('muestra la tabla de usuarios sin exponer sus contraseñas', () => {
    cy.contains('h1', 'Usuarios').should('be.visible');
    cy.contains('tr', 'Ana').should('be.visible');
    cy.contains('tr', 'Carlos').should('be.visible');
    cy.contains('tr', 'Maria').should('be.visible');
    cy.get('th').should('not.contain', 'Contraseña');
  });

  it('crea un usuario con correo y contraseña', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('label', 'Usuario').find('input').type('Laura');
    cy.contains('label', 'Contraseña').find('input').type('secret456');
    cy.contains('label', 'Correo').find('input').type('laura@example.com');
    cy.contains('button', 'Guardar').click();

    cy.wait('@createModule').its('response.statusCode').should('eq', 201);
    cy.contains('tr', 'Laura').should('be.visible');
  });

  it('no crea un usuario si falta el nombre de usuario', () => {
    cy.contains('button', 'Nuevo registro').click();
    cy.contains('label', 'Contraseña').find('input').type('secret456');
    cy.contains('label', 'Correo').find('input').type('laura@example.com');
    cy.contains('button', 'Guardar').click();

    cy.get('@createModule.all').should('have.length', 0);
    cy.contains('button', 'Guardar').should('be.visible');
  });

  it('edita un usuario existente', () => {
    cy.contains('tr', 'Ana').within(() => cy.contains('button', 'Editar').click());
    cy.contains('label', 'Usuario').find('input').clear().type('Laura');
    cy.contains('label', 'Contraseña').find('input').clear().type('secret456');
    cy.contains('label', 'Correo').find('input').clear().type('laura@example.com');
    cy.contains('button', 'Guardar').click();

    cy.wait('@updateModule').its('response.statusCode').should('eq', 200);
    cy.contains('tr', 'Laura').should('be.visible');
    cy.contains('tr', 'Ana').should('not.exist');
  });

  it('elimina un usuario existente', () => {
    cy.contains('tr', 'Ana').within(() => cy.contains('button', 'Eliminar').click());

    cy.wait('@deleteModule').its('response.statusCode').should('eq', 200);
    cy.contains('tr', 'Ana').should('not.exist');
  });
});
