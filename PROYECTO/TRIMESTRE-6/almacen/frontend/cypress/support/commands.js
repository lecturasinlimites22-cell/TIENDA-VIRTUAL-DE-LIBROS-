Cypress.Commands.add('stubModuleApi', (module, initialRows, primaryKeys, references = {}) => {
  let rows = JSON.parse(JSON.stringify(initialRows));
  let nextId = 100;
  const payload = (name, records) => ({
    [name]: records,
    pagination: { page: 1, limit: 100, total: records.length },
  });
  const sameRecord = (row, values) => primaryKeys.every((key, index) => (
    String(row[key]) === String(values[index])
  ));

  cy.on('window:before:load', (win) => {
    win.sessionStorage.setItem('admin-session', 'admin-local-session');
    win.sessionStorage.setItem('admin-token', 'test-token');
    win.localStorage.removeItem(`venta-libros-panel-${module}`);
    win.localStorage.removeItem(`venta-libros-panel-seed-version-${module}`);
  });
  cy.on('window:confirm', () => true);

  cy.intercept({ method: 'GET', pathname: `/api/${module}` }, (request) => {
    request.reply({ statusCode: 200, body: payload(module, rows) });
  }).as('getModule');

  cy.intercept('POST', `**/api/${module}`, (request) => {
    const keyValues = primaryKeys.length === 1
      ? [nextId++]
      : primaryKeys.map((key) => request.body[key]);
    const created = {
      ...request.body,
      ...Object.fromEntries(primaryKeys.map((key, index) => [key, keyValues[index]])),
    };
    rows = [...rows, created];
    request.reply({ statusCode: 201, body: { mensaje: 'Registro creado' } });
  }).as('createModule');

  cy.intercept('PUT', `**/api/${module}/**`, (request) => {
    const values = request.url.split('?')[0].split('/').slice(-primaryKeys.length);
    rows = rows.map((row) => (
      sameRecord(row, values) ? { ...row, ...request.body } : row
    ));
    request.reply({ statusCode: 200, body: { mensaje: 'Registro actualizado' } });
  }).as('updateModule');

  cy.intercept('DELETE', `**/api/${module}/**`, (request) => {
    const values = request.url.split('?')[0].split('/').slice(-primaryKeys.length);
    rows = rows.filter((row) => !sameRecord(row, values));
    request.reply({ statusCode: 200, body: { mensaje: 'Registro eliminado' } });
  }).as('deleteModule');

  Object.entries(references).forEach(([name, records]) => {
    cy.intercept({ method: 'GET', pathname: `/api/${name}` }, {
      statusCode: 200,
      body: payload(name, records),
    }).as(`get${name}`);
  });
});