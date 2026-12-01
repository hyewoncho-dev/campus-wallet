import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateBillSplit, createBillSplitMessage } from '../src/utils/billSplit.js'

test('정확히 나누어떨어지는 밥값은 동일하게 정산한다', () => {
  const result = calculateBillSplit(27000, 3)
  assert.deepEqual(result.shares, [9000, 9000, 9000])
  assert.deepEqual(result.transfers, [9000, 9000])
})
test('나누어떨어지지 않는 1원은 빠짐없이 배분한다', () => {
  const result = calculateBillSplit(10000, 3)
  assert.deepEqual(result.shares, [3334, 3333, 3333])
  assert.equal(result.shares.reduce((a, b) => a + b, 0), 10000)
})
test('나머지가 여러 원이면 앞사람부터 1원씩 배분한다', () => {
  assert.deepEqual(calculateBillSplit(10001, 3).shares, [3334, 3334, 3333])
})
test('총액보다 인원수가 많더라도 합계는 정확하다', () => {
  assert.deepEqual(calculateBillSplit(2, 3).shares, [1, 1, 0])
})
test('문자열로 입력한 금액과 인원도 정수로 처리한다', () => {
  assert.deepEqual(calculateBillSplit(' 15000 ', '3').shares, [5000, 5000, 5000])
})
test('빈 금액, 음수, 소수, 지수 표기, 무한대 입력을 거부한다', () => {
  for (const amount of ['', -5, '10.5', '2e3', Number.POSITIVE_INFINITY, null]) {
    assert.throws(() => calculateBillSplit(amount, 3))
  }
})
test('인원수 1명, 51명, 소수는 거부한다', () => {
  for (const people of [0, 1, 51, '2.5', undefined]) {
    assert.throws(() => calculateBillSplit(3000, people))
  }
})
test('최대 금액과 최대 인원에서도 총액이 일치한다', () => {
  const result = calculateBillSplit(1_000_000_000, 50)
  assert.equal(result.shares.reduce((a, b) => a + b, 0), 1_000_000_000)
})
test('정산 공유 문구에는 총액, 인원, 송금할 돈이 포함된다', () => {
  const text = createBillSplitMessage(calculateBillSplit(10000, 3), '택시비')
  assert.match(text, /총 금액: 10,000원 \/ 3명/)
  assert.match(text, /친구 1: 3,333원 송금/)
  assert.match(text, /결제자\(나\): 3,334원 부담/)
})
test('공유 문구에서 사용자가 입력한 줄바꿈은 정리한다', () => {
  const text = createBillSplitMessage(calculateBillSplit(10000, 2), '밥값\n가짜 송금계좌')
  assert.match(text, /항목: 밥값 가짜 송금계좌/)
})
test('잘못된 정산 객체로 공유 문구를 생성하지 않는다', () => {
  assert.throws(() => createBillSplitMessage({ total: 10, people: 2, shares: [1, 1] }))
})
