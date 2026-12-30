// The API enforces the same rules on a new password, see backend/src/types/AuthSchemas.ts
export const PASSWORD_RULES = [
  { label: 'Au moins 8 caractères', test: (password: string) => password.length >= 8 },
  { label: 'Un chiffre', test: (password: string) => /\d/.test(password) },
  {
    label: 'Un caractère spécial (!\u00a0?\u00a0@\u00a0#\u00a0…)',
    test: (password: string) => /[^\p{L}\p{M}\p{N}\s]/u.test(password),
  },
]

export const meetsPasswordRules = (password: string) =>
  PASSWORD_RULES.every((rule) => rule.test(password))

export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(email: string): string | null {
  if (!email) return 'Veuillez saisir un email'
  if (!emailRegex.test(email)) return 'Veuillez saisir un email valide'
  return null
}

// For the password of an existing account, which the rules don't apply to
export function validateCurrentPassword(password: string): string | null {
  if (!password) return 'Veuillez saisir un mot de passe'
  return null
}

export function validateNewPassword(password: string): string | null {
  if (!password) return 'Veuillez saisir un mot de passe'
  if (!meetsPasswordRules(password)) return 'Le mot de passe ne respecte pas les règles'
  return null
}

export function validatePasswordConfirmation(
  password: string,
  confirmPassword: string,
): string | null {
  if (!confirmPassword) return 'Veuillez confirmer votre mot de passe'
  if (password !== confirmPassword) return 'Les mots de passe ne correspondent pas'
  return null
}
