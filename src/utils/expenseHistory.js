/**
 * 검색/카테고리 필터는 저장 데이터와 예산 집계를 수정하지 않는다.
 * 월 선택과 정렬은 App의 기존 로직에서 처리한다.
 */
export function filterHistoryExpenses(expenses, { query = '', category = '전체' } = {}) {
  const keyword = String(query ?? '').trim().normalize('NFKC').toLocaleLowerCase('ko-KR')
  return expenses.filter((expense) => {
    if (category !== '전체' && expense.category !== category) return false
    if (!keyword) return true
    const searchable = [expense.description, expense.category, expense.date]
      .map((value) => String(value ?? ''))
      .join(' ')
      .normalize('NFKC')
      .toLocaleLowerCase('ko-KR')
    return searchable.includes(keyword)
  })
}

function safeCsvCell(value) {
  let text = String(value ?? '').replace(/\r\n|\r|\n/g, ' ')
  // Excel/스프레드시트 프로그램이 사용자 입력을 수식으로 해석하지 않도록 방지.
  if (/^[\s]*[=+@-]/.test(text)) text = `'${text}`
  return `"${text.replaceAll('"', '""')}"`
}

export function createExpenseCsv(expenses) {
  const rows = [
    ['날짜', '카테고리', '내용', '금액(원)'],
    ...expenses.map((expense) => [
      expense.date, expense.category, expense.description, Number(expense.amount),
    ]),
  ]
  // UTF-8 BOM: Windows Excel에서 한글이 깨지지 않도록 한다.
  return `\uFEFF${rows.map((row) => row.map(safeCsvCell).join(',')).join('\r\n')}\r\n`
}
