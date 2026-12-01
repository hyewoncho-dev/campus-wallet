import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CATEGORY_NAMES, COLOR_PRESETS, ICON_CHOICES,
  DEFAULT_CATEGORY_APPEARANCE, normalizeCategoryAppearance, resolveCategoryVisual,
} from '../src/utils/categoryAppearance.js'

test('카테고리 이름 5개는 기존 Factory Method와 동일하게 유지한다', () => {
  assert.deepEqual(CATEGORY_NAMES, ['식비', '카페', '교통', '쇼핑', '기타'])
})

test('카테고리별 기본 색상과 아이콘은 기존 가계부와 같다', () => {
  const expected = {
    식비: ['#E69475', '#FFF0E9', 'utensils'],
    카페: ['#9074CC', '#F0EAFF', 'coffee'],
    교통: ['#5AAE99', '#E5F5EE', 'bus'],
    쇼핑: ['#CF9B40', '#FFF4D8', 'shopping'],
    기타: ['#7296C6', '#EAF3FE', 'shapes'],
  }
  for (const name of CATEGORY_NAMES) {
    const { color, bg, icon } = resolveCategoryVisual(name)
    assert.deepEqual([color, bg, icon], expected[name])
  }
})

test('사용자가 선택한 색상과 아이콘이 미리보기에 적용된다', () => {
  const result = resolveCategoryVisual('식비', { 식비: { color: 'rose', icon: 'heart' } })
  assert.deepEqual(result, { color: '#D67D9C', bg: '#FFEAF2', icon: 'heart' })
})

test('한 카테고리 설정이 다른 카테고리 설정을 바꾸지 않는다', () => {
  const result = resolveCategoryVisual('카페', { 식비: { color: 'rose', icon: 'heart' } })
  assert.deepEqual(result, resolveCategoryVisual('카페'))
})

test('색상 및 아이콘 옵션 ID는 중복되지 않는다', () => {
  assert.equal(new Set(COLOR_PRESETS.map(({ id }) => id)).size, COLOR_PRESETS.length)
  assert.equal(new Set(ICON_CHOICES.map(({ id }) => id)).size, ICON_CHOICES.length)
})

test('예상치 못한 색상과 아이콘은 안전한 기본값으로 대체한다', () => {
  const bad = { 식비: { color: 'url(javascript:alert(1))', icon: '<script>' } }
  assert.deepEqual(resolveCategoryVisual('식비', bad), resolveCategoryVisual('식비'))
})

test('색상만 바꿨다면 기본 아이콘을 보존한다', () => {
  const result = normalizeCategoryAppearance({ 식비: { color: 'mint' } })
  assert.deepEqual(result.식비, { color: 'mint', icon: 'utensils' })
})

test('아이콘만 바꿨다면 기본 색상을 보존한다', () => {
  const result = normalizeCategoryAppearance({ 카페: { icon: 'pizza' } })
  assert.deepEqual(result.카페, { color: 'lavender', icon: 'pizza' })
})

test('지원하지 않는 카테고리는 설정에서 제외한다', () => {
  assert.deepEqual(normalizeCategoryAppearance({ 동물: { color: 'mint', icon: 'heart' } }), {})
})

test('빈 설정은 기본 디자인으로 초기화된다', () => {
  assert.deepEqual(normalizeCategoryAppearance({}), {})
  assert.deepEqual(resolveCategoryVisual('식비', {}), resolveCategoryVisual('식비'))
})

test('null, 배열, 문자열 등 잘못된 서버 응답은 빈 설정으로 정리한다', () => {
  for (const input of [null, undefined, [], '잘못된 설정', 123, true]) {
    assert.deepEqual(normalizeCategoryAppearance(input), {})
  }
})

test('사용자가 준 원본 설정 객체는 변경하지 않는다', () => {
  const input = Object.freeze({ 식비: Object.freeze({ color: 'rose', icon: 'gift' }) })
  assert.deepEqual(normalizeCategoryAppearance(input), { 식비: { color: 'rose', icon: 'gift' } })
  assert.deepEqual(input, { 식비: { color: 'rose', icon: 'gift' } })
})

test('알 수 없는 기록 카테고리는 기타의 안전한 색상으로 표시한다', () => {
  assert.deepEqual(resolveCategoryVisual('새로운종류', {}), resolveCategoryVisual('기타', {}))
})

test('저장할 카테고리 이름과 설정 기본값이 일치한다', () => {
  assert.deepEqual(Object.keys(DEFAULT_CATEGORY_APPEARANCE), CATEGORY_NAMES)
})
