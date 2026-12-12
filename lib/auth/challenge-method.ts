export const challengeLabels = {
  password: "Password",
  email_code: "Email code",
  phone_code: "Text message code",
  totp: "Authenticator app",
  backup_code: "Backup code",
  passkey: "Passkey",
} as const

export type ChallengeMethod = keyof typeof challengeLabels

export function isChallengeMethod(value: string): value is ChallengeMethod {
  return Object.hasOwn(challengeLabels, value)
}
