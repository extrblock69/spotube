import { render, screen } from '@testing-library/react';
import App from './App';

test('renders JioSaavn Explorer text', () => {
  render(<App />);
  const headerElement = screen.getByText(/JioSaavn Explorer/i);
  expect(headerElement).toBeInTheDocument();
});
