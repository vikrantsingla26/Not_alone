import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LoginPage } from './LoginPage.js';

describe('LoginPage Component', () => {
  it('renders Google sign-in button with accessible text', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument();
    expect(screen.getByText(/requires official @thapar\.edu credentials/i)).toBeInTheDocument();
  });

  it('displays friendly error banner when domain error is in url params', () => {
    render(
      <MemoryRouter initialEntries={['/login?error=domain']}>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/college email required/i)).toBeInTheDocument();
    expect(screen.getByText(/@thapar.edu Google account/i)).toBeInTheDocument();
  });

  it('displays friendly error banner when account is suspended', () => {
    render(
      <MemoryRouter initialEntries={['/login?error=suspended']}>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/account suspended/i)).toBeInTheDocument();
  });
});
