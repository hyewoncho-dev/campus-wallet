// Firebase와 독립된 정산 도구: 금액을 저장하거나 송금하지 않습니다.
const MAX_AMOUNT = 1_000_000_000
const MAX_PEOPLE = 50

function asInteger(value, fieldName, min, max) {
  if (typeof value !== 'number' && typeof value !== 'string') {
    throw new Error(`${fieldName}을(를) 숫자로 입력해 주세요.`)
  }
  const trimmed = String(value).trim()
  if (!/^\d+$/.test(trimmed)) throw new Error(`${fieldName}을(를) 정수로 입력해 주세요.`)
  const number = Number(trimmed)
  if (!Number.isSafeInteger(number) || number < min || number > max) {
    throw new Error(`${fieldName}은(는) ${min}~${max.toLocaleString('ko-KR')} 범위로 입력해 주세요.`)
  }
  return number
}

export function calculateBillSplit(totalAmount, peopleCount) {
  const total = asInteger(totalAmount, '총 금액', 1, MAX_AMOUNT)
  const people = asInteger(peopleCount, '인원수', 2, MAX_PEOPLE)
  const baseAmount = Math.floor(total / people)
  const remainder = total % people
  // 첫 번째 사람이 결제자. 남는 1원씩은 순서대로 배분합니다.
  const shares = Array.from({ length: people }, (_, index) => baseAmount + (index < remainder ? 1 : 0))
  return {
    total,
    people,
    baseAmount,
    remainder,
    shares,
    transfers: shares.slice(1),
    payerShare: shares[0],
  }
}

const toWon = (value) => `${value.toLocaleString('ko-KR')}원`

export function createBillSplitMessage(result, title = '함께 쓴 금액') {
  if (!result || !Array.isArray(result.shares) || result.shares.length !== result.people ||
      !Number.isSafeInteger(result.total) || result.shares.reduce((sum, share) => sum + share, 0) !== result.total) {
    throw new Error('올바른 정산 결과가 아니에요.')
  }
  const safeTitle = typeof title === 'string' ? title.replace(/[\r\n\t]/g, ' ').trim().slice(0, 60) : ''
  return [
    '🧾 Campus Wallet 정산',
    `항목: ${safeTitle || '함께 쓴 금액'}`,
    `총 금액: ${toWon(result.total)} / ${result.people}명`,
    ...result.shares.map((amount, i) => i === 0
      ? `결제자(나): ${toWon(amount)} 부담`
      : `친구 ${i}: ${toWon(amount)} 송금`),
    '※ 실제 송금은 별도로 진행해 주세요.',
  ].join('\n')
}
