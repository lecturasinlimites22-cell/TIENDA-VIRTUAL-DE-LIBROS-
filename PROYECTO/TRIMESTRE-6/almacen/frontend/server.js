const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, 'build');
let port = Number(process.env.PORT) || 3000;
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const server = http.createServer((request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    response.writeHead(400).end('Solicitud inválida');
    return;
  }

  const requested = path.resolve(root, `.${pathname}`);
  if (requested !== root && !requested.startsWith(`${root}${path.sep}`)) {
    response.writeHead(403).end('Acceso denegado');
    return;
  }

  const candidate = path.extname(pathname) ? requested : path.join(requested, 'index.html');
  fs.stat(candidate, (error, info) => {
    const file = !error && info.isFile() ? candidate : path.join(root, 'index.html');
    fs.readFile(file, (readError, content) => {
      if (readError) {
        response.writeHead(500).end('No se pudo cargar el panel compilado.');
        return;
      }
      response.writeHead(200, { 'Content-Type': contentTypes[path.extname(file)] || 'application/octet-stream' });
      response.end(content);
    });
  });
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE' && !process.env.PORT && port === 3000) {
    port = 3001;
    process.stderr.write('El puerto 3000 ya está en uso. Intentando iniciar en el puerto 3001...\n');
    server.listen(port);
    return;
  }

  if (error.code === 'EADDRINUSE') {
    process.stderr.write(`El puerto ${port} ya está en uso. Cierra el otro servidor o inicia con PORT=3001.\n`);
  } else {
    process.stderr.write(`No se pudo iniciar el servidor: ${error.message}\n`);
  }
  process.exitCode = 1;
});

server.listen(port, () => {
  process.stdout.write(`Panel administrativo disponible en http://localhost:${port}\n`);
});
