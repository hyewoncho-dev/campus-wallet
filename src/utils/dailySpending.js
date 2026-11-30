/**
 * 남은 예산을 기준으로 하루 권장 지출액을 계산한다.
 * 화면에서 전달하는 today는 브라우저의 현지 날짜(YYYY-MM-DD)다.
 * 남은 일수는 오늘을 포함하며, 지난달에는 권장액을 계산하지 않는다.
 */
function parseMonthKey(monthKey) {
  if (typeof monthKey !== 'string' || !/^(\d{4})-(0[1-9]|1[0-2])$/.test(monthKey)) {
    throw new Error('올바른 조회 월(YYYY-MM)을 입력해 주세요.')
  }
  const [year, month] = monthKey.split('-').map(Number)
  if (year < 1000) throw new Error('올바른 조회 연도를 입력해 주세요.')
  return { year, month }
}

function parseDateKey(today) {
  if (typeof today !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(today)) {
    throw new Error('올바른 날짜(YYYY-MM-DD)를 입력해 주세요.')
  }
  const [year, month, day] = today.split('-').map(Number)
  const monthDays = new Date(Date.UTC(year, month, 0)).getUTCDate()
  if (year < 1000 || day > monthDays) throw new Error('존재하지 않는 날짜입니다.')
  return { year, month, day }
}

export function calculateDailySpendingGuide({ monthKey, budget, spent, today }) {
  const { year, month } = parseMonthKey(monthKey)
  const current = parseDateKey(today)
  if (typeof budget !== 'number' || !Number.isFinite(budget) || budget < 0 ||
      typeof spent !== 'number' || !Number.isFinite(spent) || spent < 0) {
    throw new Error('예산과 지출은 0 이상의 유한한 숫자여야 합니다.')
  }

  const monthDays = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const targetMonth = year * 12 + month
  const currentMonth = current.year * 12 + current.month
  const status = targetMonth < currentMonth ? 'past' : targetMonth > currentMonth ? 'future' : 'current'
  const daysLeft = status === 'past' ? 0 : status === 'future' ? monthDays : monthDays - current.day + 1
  const remaining = budget - spent
  const available = Math.max(0, remaining)

  return {
    status,
    daysLeft,
    remaining,
    exceeded: remaining < 0,
    dailyAllowance: daysLeft > 0 ? Math.floor(available / daysLeft) : null,
  }
}
