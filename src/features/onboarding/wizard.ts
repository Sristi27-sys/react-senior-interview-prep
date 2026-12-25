export interface OnboardingData {
  fullName: string;
  email: string;
  phone: string;
  dob: string;
  pan: string;
  riskProfile: '' | 'conservative' | 'moderate' | 'aggressive';
  accountNumber: string;
  ifsc: string;
  consent: boolean;
}

export type Field = keyof OnboardingData;
export type Errors = Partial<Record<Field, string>>;

export const STEPS: { title: string; fields: Field[] }[] = [
  { title: 'Personal', fields: ['fullName', 'email', 'phone', 'dob'] },
  { title: 'KYC', fields: ['pan', 'riskProfile'] },
  { title: 'Bank', fields: ['accountNumber', 'ifsc'] },
  { title: 'Review', fields: ['consent'] },
];

function age(dob: string) {
  const d = new Date(dob);
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) a--;
  return a;
}

const validators: { [K in Field]: (v: OnboardingData[K]) => string | undefined } = {
  fullName: (v) => (!v.trim() ? 'Full name is required' : v.trim().length < 3 ? 'Name must be at least 3 characters' : undefined),
  email: (v) => (!v ? 'Email is required' : !/^\S+@\S+\.\S+$/.test(v) ? 'Enter a valid email' : undefined),
  phone: (v) => (!/^[6-9]\d{9}$/.test(v) ? 'Enter a valid 10-digit Indian mobile number' : undefined),
  dob: (v) => (!v ? 'Date of birth is required' : age(v) < 18 ? 'You must be at least 18' : undefined),
  pan: (v) => (!/^[A-Z]{5}\d{4}[A-Z]$/.test(v) ? 'PAN must look like ABCDE1234F' : undefined),
  riskProfile: (v) => (!v ? 'Select a risk profile' : undefined),
  accountNumber: (v) => (!/^\d{9,18}$/.test(v) ? 'Account number must be 9-18 digits' : undefined),
  ifsc: (v) => (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(v) ? 'IFSC must look like HDFC0001234' : undefined),
  consent: (v) => (!v ? 'You must accept the terms' : undefined),
};

export function validateFields(data: OnboardingData, fields: Field[]): Errors {
  const errors: Errors = {};
  for (const f of fields) {
    const msg = (validators[f] as (v: unknown) => string | undefined)(data[f]);
    if (msg) errors[f] = msg;
  }
  return errors;
}

export interface WizardState {
  step: number;
  data: OnboardingData;
  errors: Errors;
  focusToken: number; // bump to move focus to the first invalid field
  submit: { status: 'idle' | 'submitting' | 'success' | 'error'; message?: string };
}

export type WizardAction =
  | { type: 'change'; field: Field; value: OnboardingData[Field] }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'goto'; step: number }
  | { type: 'submitStart' }
  | { type: 'submitSuccess'; message: string }
  | { type: 'submitFailure'; message: string }
  | { type: 'reset' };

export const initialData: OnboardingData = {
  fullName: '',
  email: '',
  phone: '',
  dob: '',
  pan: '',
  riskProfile: '',
  accountNumber: '',
  ifsc: '',
  consent: false,
};

export const initialWizardState: WizardState = {
  step: 0,
  data: initialData,
  errors: {},
  focusToken: 0,
  submit: { status: 'idle' },
};

/** Pure reducer → trivially unit-testable, all transitions in one place. */
export function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case 'change': {
      const data = { ...state.data, [action.field]: action.value };
      // Clear the field's error as soon as it becomes valid.
      const errors = { ...state.errors };
      if (errors[action.field]) {
        const e = validateFields(data, [action.field]);
        if (!e[action.field]) delete errors[action.field];
        else errors[action.field] = e[action.field];
      }
      return { ...state, data, errors };
    }
    case 'next': {
      const errors = validateFields(state.data, STEPS[state.step].fields);
      if (Object.keys(errors).length) return { ...state, errors, focusToken: state.focusToken + 1 };
      return { ...state, errors: {}, step: Math.min(state.step + 1, STEPS.length - 1) };
    }
    case 'back':
      return { ...state, errors: {}, step: Math.max(0, state.step - 1) };
    case 'goto':
      return action.step < state.step ? { ...state, errors: {}, step: action.step } : state;
    case 'submitStart':
      return { ...state, submit: { status: 'submitting' } };
    case 'submitSuccess':
      return { ...state, submit: { status: 'success', message: action.message } };
    case 'submitFailure':
      return { ...state, submit: { status: 'error', message: action.message } };
    case 'reset':
      return initialWizardState;
    default:
      return state;
  }
}
