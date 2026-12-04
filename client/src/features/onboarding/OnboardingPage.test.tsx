import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { OnboardingPage } from './OnboardingPage.js';
import { useAuthStore } from '../../store/authStore.js';

describe('OnboardingPage Component', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: {
        _id: 'user_123',
        name: 'Arjun Verma',
        email: 'averma_be24@thapar.edu',
        interests: [],
        preferredActivities: [],
        role: 'student',
        isSuspended: false,
        onboardingCompleted: false,
      },
      isLoading: false,
    });
  });

  it('renders step 1 with prefilled name from user auth store', () => {
    render(
      <MemoryRouter>
        <OnboardingPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/step 1 of 6/i)).toBeInTheDocument();
    expect(screen.getByDisplayValue('Arjun Verma')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /next step/i })).toBeInTheDocument();
  });

  it('advances to step 2 when Next Step is clicked with valid name', () => {
    render(
      <MemoryRouter>
        <OnboardingPage />
      </MemoryRouter>
    );

    const nextBtn = screen.getByRole('button', { name: /next step/i });
    fireEvent.click(nextBtn);

    expect(screen.getByText(/step 2 of 6/i)).toBeInTheDocument();
    expect(screen.getByText(/what are you into\?/i)).toBeInTheDocument();
  });

  it('displays error if name is cleared before advancing', () => {
    render(
      <MemoryRouter>
        <OnboardingPage />
      </MemoryRouter>
    );

    const nameInput = screen.getByDisplayValue('Arjun Verma');
    fireEvent.change(nameInput, { target: { value: '' } });

    const nextBtn = screen.getByRole('button', { name: /next step/i });
    fireEvent.click(nextBtn);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/please enter your name/i)).toBeInTheDocument();
  });
});
