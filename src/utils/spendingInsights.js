/**
 * Current-month spending insights. Pure function: no Firestore writes and
 * no mutation of the original expense list. Only records in monthKey count.
 */
const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/
const DEFAULT_ORDER = ['식비', '카페', '교통', '쇼핑', '기타']

function eligibleExpense(expense, monthKey) {
  return expense && typeof expense === 'object' &&
    typeof expense.date === 'string' && expense.date.slice(0, 7) === monthKey &&
    /^\d{4}-\d{2}-\d{2}$/.test(expense.date) &&
    typeof expense.category === 'string' && expense.category.trim() &&
    typeof expense.description === 'string' &&
    Number.isSafeInteger(Number(expense.amount)) && Number(expense.amount) > 0
}

export function analyzeSpendingInsights({ expenses, monthKey, budget }) {
  if (!Array.isArray(expenses)) throw new TypeError('지출 배열이 필요해요.')
  if (typeof monthKey !== 'string' || !MONTH_RE.test(monthKey)) {
    throw new Error('올바른 조회 월(YYYY-MM)을 선택해 주세요.')
  }
  if (!Number.isSafeInteger(Number(budget)) || Number(budget) <= 0) {
    throw new Error('예산은 1원 이상의 정수여야 해요.')
  }

  const rows = expenses.filter((expense) => eligibleExpense(expense, monthKey))
  const count = rows.length
  const spent = rows.reduce((sum, expense) => sum + Number(expense.amount), 0)
  const categoryTotals = new Map()
  rows.forEach((expense) => {
    const category = expense.category.trim()
    categoryTotals.set(category, (categoryTotals.get(category) || 0) + Number(expense.amount))
  })
  const categories = [...categoryTotals.entries()]
    .map(([category, amount]) => ({ category, amount, share: spent > 0 ? Math.round(amount / spent * 100) : 0 }))
    .sort((a, b) => (b.amount - a.amount) ||
      (DEFAULT_ORDER.indexOf(a.category) < 0 ? 99 : DEFAULT_ORDER.indexOf(a.category)) -
      (DEFAULT_ORDER.indexOf(b.category) < 0 ? 99 : DEFAULT_ORDER.indexOf(b.category)) ||
      a.category.localeCompare(b.category, 'ko'))
  const topCategory = categories[0] || null
  const largest = rows.reduce((best, expense) => {
    if (!best || Number(expense.amount) > Number(best.amount)) {
      return { amount: Number(expense.amount), category: expense.category.trim(), description: expense.description, date: expense.date }
    }
    return best
  }, null)
  const budgetUsedPercent = Math.round(spent / Number(budget) * 100)
  const averageAmount = count === 0 ? 0 : Math.round(spent / count)

  let tip = '이번 달 첫 지출을 기록하면 소비 패턴을 분석해 드려요.'
  if (count > 0) {
    if (budgetUsedPercent >= 100) tip = '이번 달 예산을 모두 사용했어요. 추가 지출 전에 내역을 확인해 보세요.'
    else if (budgetUsedPercent >= 70) tip = '예산의 70% 이상을 사용했어요. 남은 지출 계획을 점검해 보세요.'
    else if (topCategory.amount / spent >= 0.5) tip = `${topCategory.category}에 전체 지출의 절반 이상을 사용했어요. 이 항목을 먼저 살펴보세요.`
    else tip = '카테고리별 지출을 비교하고 다음 달 예산을 계획해 보세요.'
  }
  return {
    monthKey, count, spent, averageAmount, largest, topCategory, categories,
    budgetUsedPercent, tip, empty: count === 0,
  }
}
