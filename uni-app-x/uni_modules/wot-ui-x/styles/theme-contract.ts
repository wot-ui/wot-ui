import type { ThemeToken } from './theme'

export interface ThemeContractRole {
  token: ThemeToken
  property: string
  consumer: string
  concreteOnly?: true
}

export interface ThemeContract {
  tokenPrefix?: string
  roles: Record<string, ThemeContractRole>
}

export function defineThemeContract<T extends ThemeContract>(contract: T): T {
  return contract
}
