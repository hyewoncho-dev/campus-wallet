/**
 * 삭제 전 확인창에 표시할 데이터를 안전하게 가져온다.
 * 이 함수는 Firebase 데이터를 삭제하지 않는다.
 */
export function getDeleteCandidate(expenses, id) {
  if (!Array.isArray(expenses) || typeof id !== 'string' || !id.trim()) return null
  const expense = expenses.find((item) => item && item.id === id)
  if (!expense) return null
  const amount = Number(expense.amount)
  return Object.freeze({
    id: expense.id,
    description: String(expense.description || '이 지출'),
    amount: Number.isFinite(amount) && amount >= 0 ? amount : 0,
  })
}
