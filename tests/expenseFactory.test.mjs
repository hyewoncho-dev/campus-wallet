import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ExpenseCreator,
  FoodExpense,
  CafeExpense,
  TransportExpense,
  ShoppingExpense,
  OtherExpense,
  getExpenseCreator,
  createExpenseRecord,
} from '../src/patterns/expenseFactory.js'

const example = { amount: 8000, description: ' 점심 식사 ', date: '2026-11-29' }

test('Factory Method: 식비 Creator가 FoodExpense를 생성한다', () => {
  const creator = getExpenseCreator('식비')
  const expense = creator.createExpense(example)
  assert.ok(creator instanceof ExpenseCreator)
  assert.ok(expense instanceof FoodExpense)
  assert.equal(expense.category, '식비')
})

test('카테고리별 Creator가 각각 다른 구체 지출 객체를 생성한다', () => {
  const items = [
    ['카페', CafeExpense],
    ['교통', TransportExpense],
    ['쇼핑', ShoppingExpense],
    ['기타', OtherExpense],
  ]
  for (const [category, Product] of items) {
    const expense = getExpenseCreator(category).createExpense(example)
    assert.ok(expense instanceof Product)
    assert.equal(expense.category, category)
  }
})

test('Firebase Repository와 동일한 지출 데이터 형식으로 변환한다', () => {
  assert.deepEqual(createExpenseRecord({ category: '식비', ...example }), {
    amount: 8000,
    category: '식비',
    description: '점심 식사',
    date: '2026-11-29',
  })
})

test('지원하지 않는 카테고리는 생성하지 않는다', () => {
  assert.throws(() => createExpenseRecord({ category: '알 수 없음', ...example }), /지원하지 않는/)
})

test('잘못된 금액·지출 내용·날짜는 생성 단계에서 거부한다', () => {
  assert.throws(() => createExpenseRecord({ ...example, category: '식비', amount: -1 }), /금액/)
  assert.throws(() => createExpenseRecord({ ...example, category: '식비', description: '  ' }), /내용/)
  assert.throws(() => createExpenseRecord({ ...example, category: '식비', date: '2026/11/29' }), /날짜/)
})
