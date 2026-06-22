import { render, screen } from '@testing-library/react';
import App from './App';

test('renderiza el login del sistema', () => {
  render(<App />);
  const element = screen.getByText(/Sistema de Seguridad Ciudadana/i);
  expect(element).toBeInTheDocument();
});
