export interface PasswordRule {
  id: string;
  label: string;
  valid: boolean;
}

export function evaluatePassword(password: string): {
  rules: PasswordRule[];
  isValid: boolean;
} {
  const rules: PasswordRule[] = [
    { id: "len", label: "Minimal 8 karakter", valid: password.length >= 8 },
    { id: "upper", label: "Minimal 1 huruf besar (A-Z)", valid: /[A-Z]/.test(password) },
    { id: "lower", label: "Minimal 1 huruf kecil (a-z)", valid: /[a-z]/.test(password) },
    { id: "digit", label: "Minimal 1 angka (0-9)", valid: /[0-9]/.test(password) },
    { id: "special", label: "Minimal 1 karakter unik (!@#$%^&*)", valid: /[^A-Za-z0-9]/.test(password) },
  ];
  return { rules, isValid: rules.every((r) => r.valid) };
}
