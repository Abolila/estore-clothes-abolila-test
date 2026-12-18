const INSECURE_JWT_VALUES = new Set([
  'your-secret-key-change-in-production',
  'your-super-secret-jwt-key-change-in-production',
  'generate_another_32_char_secret_here',
  'your_generated_jwt_secret_here',
])

const DEV_FALLBACK = 'dev-only-local-jwt-not-for-production'

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === 'production'
}

/** Resolve JWT signing secret; fails closed in production. */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim() ?? ''

  if (!secret) {
    if (isProductionRuntime()) {
      throw new Error('JWT_SECRET must be set in production')
    }
    return DEV_FALLBACK
  }

  if (
    isProductionRuntime() &&
    (secret.length < 32 || INSECURE_JWT_VALUES.has(secret))
  ) {
    throw new Error(
      'JWT_SECRET must be a unique value of at least 32 characters in production',
    )
  }

  return secret
}