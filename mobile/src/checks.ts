export type FieldCode = "email" | "password" | "name" | "phone" | "weak" | "title" | "description" | "price" | "category" | "mismatch" | "token" | "message";

const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function passwordStrong(value: string) {
  return value.length >= 8 && value.length <= 72 && /[A-Za-z]/.test(value) && /[0-9]/.test(value);
}

export function authProblem(input: { mode: "login" | "register"; name: string; email: string; phone: string; password: string }): FieldCode | null {
  if (input.mode === "register" && input.name.trim().length < 2) return "name";
  if (!emailOk.test(input.email.trim())) return "email";
  if (input.mode === "register" && input.phone.trim().length < 7) return "phone";
  if (input.mode === "login" && (input.password.length < 1 || input.password.length > 72)) return "password";
  if (input.mode === "register" && !passwordStrong(input.password)) return "weak";
  return null;
}

export function propertyProblem(input: { title: string; description: string; price: string; ownerName: string; contactPhone: string; categoryId: string }): FieldCode | null {
  if (input.title.trim().length < 5) return "title";
  if (!input.categoryId) return "category";
  if (input.description.trim().length < 20) return "description";
  const price = Number(input.price);
  if (!Number.isFinite(price) || price <= 0) return "price";
  if (input.ownerName.trim().length < 2) return "name";
  if (input.contactPhone.trim().length < 7) return "phone";
  return null;
}

export function textProblem(value: string, min: number): FieldCode | null {
  return value.trim().length < min ? "description" : null;
}

export function pairProblem(password: string, confirm: string): FieldCode | null {
  if (!passwordStrong(password)) return "weak";
  if (password !== confirm) return "mismatch";
  return null;
}

export function changePasswordProblem(current: string, password: string): FieldCode | null {
  if (current.length < 1) return "password";
  return passwordStrong(password) ? null : "weak";
}
