export const MIN_PASSWORD = 10

export function passwordProblem(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD) return `La password deve avere almeno ${MIN_PASSWORD} caratteri`
  if (password !== confirm) return 'Le due password non coincidono'
  return null
}

export const errorText = (e: unknown) => e instanceof Error ? e.message : String(e)
