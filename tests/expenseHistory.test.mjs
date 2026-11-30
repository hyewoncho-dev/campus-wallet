import test from 'node:test'
import assert from 'node:assert/strict'
import { filterHistoryExpenses, createExpenseCsv } from '../src/utils/expenseHistory.js'

const expenses = [
  { id: '1', date: '2026-12-01', category: '식비', description: '학교 점심', amount: 4500 },
  { id: '2', date: '2026-12-02', category: '카페', description: '아이스 라떼', amount: 4800 },
  { id: '3', date: '2026-12-03', category: '식비', description: '편의점 간식', amount: 2100 },
]

test('검색어가 없을 때 전체 지출이 정렬 순서 그대로 반환된다', () => {
  assert.deepEqual(filterHistoryExpenses(expenses), expenses)
})

test('지출 내용으로 부분 검색할 수 있다', () => {
  assert.deepEqual(filterHistoryExpenses(expenses, { query: '점심' }).map((x) => x.id), ['1'])
})

test('카테고리만 선택해 필터링할 수 있다', () => {
  assert.deepEqual(filterHistoryExpenses(expenses, { category: '식비' }).map((x) => x.id), ['1', '3'])
})

test('검색어와 카테고리를 동시에 적용할 수 있다', () => {
  assert.deepEqual(filterHistoryExpenses(expenses, { query: '편의점', category: '식비' }).map((x) => x.id), ['3'])
})

test('앞뒤 공백을 무시하고 카테고리와 날짜도 검색할 수 있다', () => {
  assert.equal(filterHistoryExpenses(expenses, { query: '  카페 ' }).length, 1)
  assert.equal(filterHistoryExpenses(expenses, { query: '12-02' }).length, 1)
})

test('검색 일치 결과가 없으면 빈 목록을 반환하며 원본을 수정하지 않는다', () => {
  const before = structuredClone(expenses)
  assert.deepEqual(filterHistoryExpenses(expenses, { query: '택시' }), [])
  assert.deepEqual(expenses, before)
})

test('CSV는 한글 UTF-8 BOM과 날짜·분류·내용·금액 헤더를 포함한다', () => {
  const csv = createExpenseCsv(expenses)
  assert.ok(csv.startsWith('\uFEFF"날짜","카테고리","내용","금액(원)"\r\n'))
  assert.ok(csv.includes('"2026-12-01","식비","학교 점심","4500"'))
})

test('CSV 내 쉼표와 따옴표, 줄바꿈을 안전하게 처리한다', () => {
  const csv = createExpenseCsv([{ date: '2026-12-01', category: '식비', description: '"학교", 점심\n모임', amount: 1000 }])
  assert.ok(csv.includes('"""학교"", 점심 모임"'))
})

test('CSV 내 스프레드시트 수식 입력은 텍스트로 변환한다', () => {
  const csv = createExpenseCsv([{ date: '2026-12-01', category: '기타', description: '=1+1', amount: 100 }])
  assert.ok(csv.includes("\"'=1+1\""))
})
