import test from 'node:test'
import assert from 'node:assert/strict'
import { previousMonthKey, carryDayToMonth, planRecurringExpenses, selectRecurringInputs } from '../src/utils/recurringExpenses.js'
const example = [
  { id:'a', date:'2026-11-10', category:'기타', description:'월세', amount:300000 },
  { id:'b', date:'2026-11-30', category:'기타', description:'통신비', amount:45000 },
  { id:'c', date:'2026-10-15', category:'식비', description:'외식', amount:10000 },
]
test('지난달을 계산한다(연말 1월 포함)', () => { assert.equal(previousMonthKey('2026-12'),'2026-11');assert.equal(previousMonthKey('2027-01'),'2026-12') })
test('이전 달 지출만 선택 가능하다', () => {const rows=planRecurringExpenses(example,'2026-12');assert.deepEqual(rows.map(x=>x.sourceId),['a','b'])})
test('30일과 31일 지출은 다음 달 말일에 맞춘다',()=>{ assert.equal(carryDayToMonth('2026-01-31','2026-02'),'2026-02-28');assert.equal(carryDayToMonth('2024-01-31','2024-02'),'2024-02-29')})
test('선택한 지출만 정확한 새 날짜로 복사한다',()=>{const plan=planRecurringExpenses(example,'2026-12');assert.deepEqual(selectRecurringInputs(plan,['b']),[{amount:45000,category:'기타',description:'통신비',date:'2026-12-30'}])})
test('이미 같은 지출이 있다면 중복 등록을 막는다',()=>{const plan=planRecurringExpenses([...example,{...example[0],id:'new',date:'2026-12-10'}],'2026-12');assert.equal(plan.find(x=>x.sourceId==='a').alreadyExists,true);assert.deepEqual(selectRecurringInputs(plan,['a']),[])})
test('한 달 내에 동일한 원본 항목이 여러 개라도 두 번 복사하지 않는다',()=>{const rows=[example[0],{...example[0],id:'a2'}];const plan=planRecurringExpenses(rows,'2026-12');assert.equal(selectRecurringInputs(plan,['a','a2']).length,1)})
test('모든 항목을 선택하지 않으면 자동 복사되지 않는다',()=>{const plan=planRecurringExpenses(example,'2026-12');assert.deepEqual(selectRecurringInputs(plan,[]),[])})
test('월 형식과 원본 날짜가 잘못되면 오류로 처리한다',()=>{assert.throws(()=>previousMonthKey('12/2026'));assert.throws(()=>carryDayToMonth('2026-02-31','2026-03'))})
test('입력이 잘못된 지출 항목은 복사하지 않는다',()=>{const plan=planRecurringExpenses([...example,{id:'bad',date:'2026-11-25',category:'기타',description:'',amount:-5}],'2026-12');assert.equal(plan.length,2)})
