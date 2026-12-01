// 카테고리 이름(Factory Method와 Firestore에서 사용)은 바꾸지 않고
// 표시 색상과 아이콘만 안전하게 사용자 취향에 맞게 설정한다.
export const CATEGORY_NAMES = Object.freeze(['식비', '카페', '교통', '쇼핑', '기타'])

export const COLOR_PRESETS = Object.freeze([
  { id: 'coral', name: '코랄', color: '#E69475', bg: '#FFF0E9' },
  { id: 'lavender', name: '라벤더', color: '#9074CC', bg: '#F0EAFF' },
  { id: 'mint', name: '민트', color: '#5AAE99', bg: '#E5F5EE' },
  { id: 'gold', name: '옐로', color: '#CF9B40', bg: '#FFF4D8' },
  { id: 'blue', name: '스카이블루', color: '#7296C6', bg: '#EAF3FE' },
  { id: 'rose', name: '핑크', color: '#D67D9C', bg: '#FFEAF2' },
  { id: 'forest', name: '그린', color: '#608E6A', bg: '#E6F4E6' },
  { id: 'orange', name: '오렌지', color: '#D88A3F', bg: '#FFF0DB' },
  { id: 'slate', name: '그레이', color: '#758599', bg: '#E8EEF4' },
  { id: 'violet', name: '보라', color: '#A071B5', bg: '#F4E8F9' },
])

export const ICON_CHOICES = Object.freeze([
  { id: 'utensils', name: '식기' },
  { id: 'coffee', name: '커피' },
  { id: 'bus', name: '버스' },
  { id: 'shopping', name: '쇼핑백' },
  { id: 'shapes', name: '도형' },
  { id: 'pizza', name: '피자' },
  { id: 'drink', name: '음료' },
  { id: 'train', name: '기차' },
  { id: 'gift', name: '선물' },
  { id: 'book', name: '책' },
  { id: 'heart', name: '하트' },
  { id: 'game', name: '게임' },
  { id: 'school', name: '학교' },
  { id: 'wallet', name: '지갑' },
])

export const DEFAULT_CATEGORY_APPEARANCE = Object.freeze({
  식비: { color: 'coral', icon: 'utensils' },
  카페: { color: 'lavender', icon: 'coffee' },
  교통: { color: 'mint', icon: 'bus' },
  쇼핑: { color: 'gold', icon: 'shopping' },
  기타: { color: 'blue', icon: 'shapes' },
})

const colors = new Map(COLOR_PRESETS.map((entry) => [entry.id, entry]))
const iconIds = new Set(ICON_CHOICES.map((entry) => entry.id))

export function normalizeCategoryAppearance(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {}
  const normalized = {}
  for (const name of CATEGORY_NAMES) {
    const settings = Object.hasOwn(input, name) ? input[name] : null
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) continue
    const fallback = DEFAULT_CATEGORY_APPEARANCE[name]
    const color = colors.has(settings.color) ? settings.color : fallback.color
    const icon = iconIds.has(settings.icon) ? settings.icon : fallback.icon
    normalized[name] = { color, icon }
  }
  return normalized
}

export function resolveCategoryVisual(category, preferences = {}) {
  const name = CATEGORY_NAMES.includes(category) ? category : '기타'
  const overrides = normalizeCategoryAppearance(preferences)[name]
  const chosen = overrides || DEFAULT_CATEGORY_APPEARANCE[name]
  const palette = colors.get(chosen.color)
  return { icon: chosen.icon, color: palette.color, bg: palette.bg }
}
