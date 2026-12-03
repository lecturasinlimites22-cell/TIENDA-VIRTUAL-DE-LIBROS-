import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  sessionStorage.clear();
});

test('muestra el formulario de acceso administrativo', async () => {
  render(<App />);

  await waitFor(() => {
    expect(screen.getByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument();
  });
  expect(screen.getByRole('button', { name: /iniciar sesión como administrador/i })).toBeInTheDocument();
});
