import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeSpendingInsights } from '../src/utils/spendingInsights.js'

const records = [
  { id:'1', amount:6000, category:'식비', description:'점심', date:'2026-12-01' },
  { id:'2', amount:12000, category:'카페', description:'친구와 카페', date:'2026-12-02' },
  { id:'3', amount:3000, category:'식비', description:'간식', date:'2026-12-03' },
  { id:'4', amount:1000, category:'교통', description:'버스', date:'2026-11-30' },
]
const analyze = (expenses=records, budget=300000) => analyzeSpendingInsights({ expenses, monthKey:'2026-12', budget })

test('현재 조회 월 지출만 집계해 다른 달 지출을 제외한다', () => {
  const result=analyze()
  assert.equal(result.count,3)
  assert.equal(result.spent,21000)
  assert.equal(result.averageAmount,7000)
})
test('최다 카테고리와 정확한 지출 금액 및 비율을 계산한다', () => {
  const result=analyze()
  assert.deepEqual(result.topCategory,{category:'카페',amount:12000,share:57})
  assert.equal(result.categories.map(x=>x.category).join(','),'카페,식비')
})
test('가장 큰 단일 지출의 설명, 날짜 및 카테고리를 표시한다', () => {
  assert.deepEqual(analyze().largest,{amount:12000,category:'카페',description:'친구와 카페',date:'2026-12-02'})
})
test('기록이 없는 달은 0건과 비어 있는 분석 결과를 반환한다', () => {
  const result=analyze([])
  assert.equal(result.count,0)
  assert.equal(result.averageAmount,0)
  assert.equal(result.topCategory,null)
  assert.equal(result.largest,null)
  assert.equal(result.empty,true)
})
test('비중이 50% 이상인 카테고리에 대한 안내를 제공한다', () => {
  assert.match(analyze().tip,/카페.*절반 이상/)
})
test('예산 70% 이상 및 100% 이상이면 해당 알림을 우선한다', () => {
  assert.match(analyze(records,30000).tip,/70% 이상/)
  assert.match(analyze(records,21000).tip,/예산을 모두/)
})
test('카테고리 지출 동률이면 고정된 순서로 보여준다', () => {
  const result=analyze([{amount:10000,category:'카페',description:'커피',date:'2026-12-01'},
    {amount:10000,category:'식비',description:'점심',date:'2026-12-02'}])
  assert.equal(result.topCategory.category,'식비')
})
test('집계는 원본 배열을 변경하지 않는다', () => {
  const original=JSON.stringify(records)
  analyze()
  assert.equal(JSON.stringify(records),original)
})
test('잘못된 월, 배열 및 예산을 거부한다', () => {
  assert.throws(()=>analyzeSpendingInsights({expenses:[],monthKey:'2026-13',budget:10000}))
  assert.throws(()=>analyzeSpendingInsights({expenses:[],monthKey:'2026-12',budget:0}))
  assert.throws(()=>analyzeSpendingInsights({expenses:null,monthKey:'2026-12',budget:10000}))
})
