/** TabbarItem 内部身份，只用于与同一 Tabbar 的注册成员和顺序锚点匹配，不作为公开 API。 */
let sequence = 0

export function createTabbarItemId(): string {
  return 'wot-tabbar-item-x-' + ++sequence
}
