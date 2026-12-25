import { useEffect, useReducer, useRef, useState, type FormEvent } from 'react';
import { api } from '../../api/mockApi';
import { Button } from '../../components/ui/Button';
import { SelectField, TextField } from '../../components/ui/FormFields';
import { Card, PageHeader, TalkingPoints } from '../../components/ui/Primitives';
import { STEPS, initialWizardState, validateFields, wizardReducer, type Field } from './wizard';

export default function OnboardingPage() {
  const [state, dispatch] = useReducer(wizardReducer, initialWizardState);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { step, data, errors, submit } = state;
  const isLast = step === STEPS.length - 1;

  // A11y: move focus to the first invalid field after a failed "Next".
  useEffect(() => {
    if (state.focusToken === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state.focusToken]);

  // A11y: announce step change by focusing the step heading.
  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const bind = (field: Exclude<Field, 'consent'>) => ({
    name: field,
    value: data[field],
    error: errors[field],
    onChange: (e: { target: { value: string } }) => dispatch({ type: 'change', field, value: e.target.value }),
  });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isLast) {
      dispatch({ type: 'next' });
      return;
    }
    const allErrors = validateFields(data, STEPS.flatMap((s) => s.fields));
    if (Object.keys(allErrors).length) {
      dispatch({ type: 'next' });
      return;
    }
    dispatch({ type: 'submitStart' });
    try {
      const res = await api.submitOnboarding(data, simulateFailure);
      dispatch({ type: 'submitSuccess', message: `Application ${res.applicationId} submitted 🎉` });
    } catch (err) {
      dispatch({ type: 'submitFailure', message: (err as Error).message });
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="📝 Client Onboarding Wizard"
        subtitle="Multi-step, accessible form with useReducer state machine, per-step validation, focus management and async submit states."
        resumeLine="Delivered responsive, accessible multi-step onboarding and transaction workflows, integrating RESTful APIs with loading, error and validation states."
      />

      <Card>
        <ol className="stepper" aria-label="Onboarding progress">
          {STEPS.map((s, i) => (
            <li key={s.title} className={i === step ? 'active' : i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined}>
              <button type="button" onClick={() => dispatch({ type: 'goto', step: i })} disabled={i >= step}>
                <span className="step-num">{i < step ? '✓' : i + 1}</span> {s.title}
              </button>
            </li>
          ))}
        </ol>

        {submit.status === 'success' ? (
          <div className="alert alert-ok" role="status">
            <p>{submit.message}</p>
            <Button onClick={() => dispatch({ type: 'reset' })}>Start new application</Button>
          </div>
        ) : (
          <form ref={formRef} onSubmit={onSubmit} noValidate className="wizard-form">
            <h2 ref={headingRef} tabIndex={-1} className="step-title">
              Step {step + 1}: {STEPS[step].title}
            </h2>

            {step === 0 && (
              <div className="form-grid">
                <TextField label="Full name" autoComplete="name" {...bind('fullName')} />
                <TextField label="Email" type="email" autoComplete="email" {...bind('email')} />
                <TextField label="Mobile" inputMode="numeric" hint="10 digits, starts with 6-9" {...bind('phone')} />
                <TextField label="Date of birth" type="date" {...bind('dob')} />
              </div>
            )}
            {step === 1 && (
              <div className="form-grid">
                <TextField
                  label="PAN"
                  hint="Format: ABCDE1234F"
                  {...bind('pan')}
                  onChange={(e) => dispatch({ type: 'change', field: 'pan', value: e.target.value.toUpperCase() })}
                />
                <SelectField
                  label="Risk profile"
                  options={[
                    { value: '', label: 'Select…' },
                    { value: 'conservative', label: 'Conservative' },
                    { value: 'moderate', label: 'Moderate' },
                    { value: 'aggressive', label: 'Aggressive' },
                  ]}
                  {...bind('riskProfile')}
                />
              </div>
            )}
            {step === 2 && (
              <div className="form-grid">
                <TextField label="Account number" inputMode="numeric" {...bind('accountNumber')} />
                <TextField
                  label="IFSC"
                  hint="Format: HDFC0001234"
                  {...bind('ifsc')}
                  onChange={(e) => dispatch({ type: 'change', field: 'ifsc', value: e.target.value.toUpperCase() })}
                />
              </div>
            )}
            {step === 3 && (
              <div>
                <dl className="stats">
                  {(Object.keys(data) as Field[])
                    .filter((k) => k !== 'consent')
                    .map((k) => (
                      <div key={k} className="contents">
                        <dt>{k}</dt>
                        <dd>{String(data[k]) || '—'}</dd>
                      </div>
                    ))}
                </dl>
                <div className={`field ${errors.consent ? 'field-invalid' : ''}`}>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={data.consent}
                      aria-invalid={!!errors.consent}
                      aria-describedby={errors.consent ? 'consent-error' : undefined}
                      onChange={(e) => dispatch({ type: 'change', field: 'consent', value: e.target.checked })}
                    />
                    I confirm the details are correct and accept the terms
                  </label>
                  {errors.consent && (
                    <small id="consent-error" className="field-error" role="alert">
                      {errors.consent}
                    </small>
                  )}
                </div>
                <label className="switch muted">
                  <input type="checkbox" checked={simulateFailure} onChange={(e) => setSimulateFailure(e.target.checked)} />
                  Simulate server error on submit
                </label>
              </div>
            )}

            {submit.status === 'error' && (
              <div role="alert" className="alert alert-danger">
                {submit.message}
              </div>
            )}

            <div className="row wizard-actions">
              <Button variant="secondary" onClick={() => dispatch({ type: 'back' })} disabled={step === 0 || submit.status === 'submitting'}>
                ← Back
              </Button>
              <Button type="submit" loading={submit.status === 'submitting'}>
                {isLast ? 'Submit application' : 'Next →'}
              </Button>
            </div>
          </form>
        )}
      </Card>

      <TalkingPoints
        points={[
          'useReducer models the wizard as a state machine; the reducer is pure so every transition is unit-tested without rendering.',
          'Validation is declarative (one validator per field) and runs per step; errors clear live as the user fixes them.',
          'A11y: label/htmlFor via useId, aria-invalid + aria-describedby for errors, role=alert, aria-current="step", focus moves to the first invalid field and to the step heading.',
          'Submit handles loading / error / success explicitly and disables controls while pending (prevents double submission).',
          'At scale I would use React Hook Form + Zod (uncontrolled inputs → fewer re-renders, shared schema with backend).',
          'Persist draft to sessionStorage so a refresh mid-onboarding does not lose data.',
        ]}
      />
    </div>
  );
}
