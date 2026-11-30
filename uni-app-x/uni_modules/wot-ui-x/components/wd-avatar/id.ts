import { AVATAR_MEMBER_ID_PREFIX } from './types'

/**
 * Avatar 内部身份，仅用于同一 AvatarGroup 内的顺序解析，不作为公开 API。
 * 一次生成后随实例保持；重新挂载会生成新 id，对应旧版“恢复项追加”的注册语义。
 */
let sequence = 0

export function createAvatarMemberId(): string {
  return AVATAR_MEMBER_ID_PREFIX + ++sequence
}
