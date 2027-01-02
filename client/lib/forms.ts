// Shared types and helpers for dynamic forms (event registration).
// The server re-validates everything (server/utils/formSchema.js).

export type FieldType =
  | 'text'
  | 'long_text'
  | 'email'
  | 'phone'
  | 'number'
  | 'select'
  | 'multi_select'
  | 'date'
  | 'checkbox'
  | 'file'
  | 'roll_number';

export type FormField = {
  id: string;
  type: FieldType;
  label: string;
  help?: string;
  required: boolean;
  options?: string[];
};

export type RegistrationType = 'one_click' | 'form' | 'form_with_payment' | 'closed';

export type RegistrationInfo = {
  registration_type: RegistrationType;
  fee_amount: string | null;
  payment_qr_url: string | null;
  payment_instructions: string | null;
  fields: FormField[];
};

export type RegistrationStatus = 'submitted' | 'pending_payment_verification' | 'confirmed' | 'rejected' | 'cancelled';

export type MyRegistration = {
  id: number | string;
  status: RegistrationStatus;
  answers: Record<string, unknown>;
  rejection_reason: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  has_payment_screenshot: boolean;
  file_fields: string[];
};

export const FIELD_TYPES: { type: FieldType; label: string; hint: string }[] = [
  { type: 'text', label: 'Short answer', hint: 'One line, like a team name' },
  { type: 'long_text', label: 'Paragraph', hint: 'Longer answers' },
  { type: 'email', label: 'Email', hint: 'Checked for a valid address' },
  { type: 'phone', label: 'Phone number', hint: '7 to 15 digits' },
  { type: 'number', label: 'Number', hint: 'Any number' },
  { type: 'select', label: 'Choose one', hint: 'A list of options, one answer' },
  { type: 'multi_select', label: 'Choose many', hint: 'A list of options, several answers' },
  { type: 'date', label: 'Date', hint: 'A date picker' },
  { type: 'checkbox', label: 'Checkbox', hint: 'Yes / no, or "I agree" when required' },
  { type: 'file', label: 'File upload', hint: 'JPG, PNG, WebP or PDF, up to 5 MB' },
  { type: 'roll_number', label: 'Roll number', hint: "Filled in from the student's profile" },
];

export const REGISTRATION_TYPES: { value: RegistrationType; label: string; hint: string }[] = [
  { value: 'one_click', label: 'One-click RSVP', hint: 'Students register with a single button.' },
  { value: 'form', label: 'Registration form', hint: 'Students answer your questions to register.' },
  { value: 'form_with_payment', label: 'Form + fee', hint: 'Students pay by UPI and upload a screenshot. You verify it.' },
  { value: 'closed', label: 'Closed', hint: 'No new registrations.' },
];

export const MAX_FIELDS = 30;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export function newField(type: FieldType): FormField {
  const id = 'f_' + Math.random().toString(16).slice(2, 10).padEnd(8, '0');
  return {
    id,
    type,
    label: type === 'roll_number' ? 'Roll number' : type === 'checkbox' ? 'I agree to the rules' : '',
    required: type === 'roll_number',
    ...(type === 'select' || type === 'multi_select' ? { options: ['Option 1', 'Option 2'] } : {}),
  };
}

export const STATUS_LABELS: Record<RegistrationStatus, string> = {
  submitted: 'Submitted',
  pending_payment_verification: 'Payment under review',
  confirmed: 'Confirmed',
  rejected: 'Not accepted',
  cancelled: 'Cancelled',
};

export function formatFee(amount: string | number | null | undefined) {
  if (amount == null || amount === '') return '';
  const n = Number(amount);
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
}

/** Private file URL (payment screenshot = 'payment'). Sent with the session cookie. */
export function responseFileUrl(apiBase: string, responseId: number | string, field: string) {
  return `${apiBase}/api/forms/responses/${encodeURIComponent(String(responseId))}/files/${encodeURIComponent(field)}`;
}

export function answerText(field: FormField, value: unknown) {
  if (value == null || value === '') return '';
  if (Array.isArray(value)) return value.join(', ');
  if (field.type === 'checkbox') return value ? 'Yes' : 'No';
  return String(value);
}
