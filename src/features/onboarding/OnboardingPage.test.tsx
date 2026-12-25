import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OnboardingPage from './OnboardingPage';
import { initialWizardState, wizardReducer } from './wizard';

describe('wizardReducer', () => {
  it('blocks next when the step is invalid and bumps focusToken', () => {
    const s = wizardReducer(initialWizardState, { type: 'next' });
    expect(s.step).toBe(0);
    expect(s.errors.fullName).toBe('Full name is required');
    expect(s.focusToken).toBe(1);
  });

  it('advances when valid and clears errors live', () => {
    let s = wizardReducer(initialWizardState, { type: 'next' });
    s = wizardReducer(s, { type: 'change', field: 'fullName', value: 'Sristi Rajput' });
    expect(s.errors.fullName).toBeUndefined();
    s = wizardReducer(s, { type: 'change', field: 'email', value: 's@x.com' });
    s = wizardReducer(s, { type: 'change', field: 'phone', value: '9876543210' });
    s = wizardReducer(s, { type: 'change', field: 'dob', value: '1997-05-10' });
    s = wizardReducer(s, { type: 'next' });
    expect(s.step).toBe(1);
  });
});

describe('<OnboardingPage />', () => {
  it('shows accessible errors and focuses the first invalid field', async () => {
    const user = userEvent.setup();
    render(<OnboardingPage />);
    await user.click(screen.getByRole('button', { name: /next/i }));

    const name = screen.getByLabelText('Full name');
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAccessibleDescription('Full name is required');
    expect(name).toHaveFocus();
  });

  it('moves to the KYC step after valid input', async () => {
    const user = userEvent.setup();
    render(<OnboardingPage />);
    await user.type(screen.getByLabelText('Full name'), 'Sristi Rajput');
    await user.type(screen.getByLabelText('Email'), 'sristi@example.com');
    await user.type(screen.getByLabelText('Mobile'), '9876543210');
    await user.type(screen.getByLabelText('Date of birth'), '1997-05-10');
    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getByRole('heading', { name: /step 2: kyc/i })).toBeInTheDocument();
  });
});
