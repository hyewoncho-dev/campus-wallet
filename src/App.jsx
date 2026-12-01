import { useEffect, useMemo, useState } from 'react'
import {
  ResponsiveContainer, PieChart, Pie, Cell,
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts'
import {
  Wallet, LayoutDashboard, ChartColumnIncreasing, ReceiptText,
  Plus, CalendarDays, LogOut, ArrowUpRight,
  Pencil, Trash2, X, Utensils, Coffee, BusFront,
  ShoppingBag, Shapes, Sparkles, CircleCheck, PiggyBank,
  ChevronLeft, ChevronRight, TrendingUp, AlertCircle, CalendarRange, Calculator, Palette,
} from 'lucide-react'
import { signOut } from 'firebase/auth'
import { auth } from './firebase/config'
import { sortExpenses } from './strategies/expenseSortStrategies'
import { BudgetMonitor, BudgetStatusObserver, BudgetAdviceObserver } from './patterns/budgetMonitor'
import { appConfigManager } from './patterns/appConfigManager'
import { walletService } from './services/walletService'
import { walletCommandInvoker } from './services/walletCommandService'
import { AddExpenseCommand, EditExpenseCommand, DeleteExpenseCommand, SaveBudgetCommand } from './patterns/walletCommands'
import HistoryFilters from './components/HistoryFilters'
import { filterHistoryExpenses, createExpenseCsv } from './utils/expenseHistory'
import { calculateDailySpendingGuide } from './utils/dailySpending'
import DailySpendingGuide from './components/DailySpendingGuide'
import RecurringExpensePanel from './components/RecurringExpensePanel'
import SpendingInsights from './components/SpendingInsights'
import { analyzeSpendingInsights } from './utils/spendingInsights'
import { getDeleteCandidate } from './utils/deleteConfirmation'
import './components/ExperiencePolish.css'
import './App.css'
import BillSplitCalculator from './components/BillSplitCalculator'
import './components/BillSplitCalculator.css'
import LivingExpenseCalendar from './components/LivingExpenseCalendar'
import CategoryAppearanceSettings, { CATEGORY_ICON_COMPONENTS } from './components/CategoryAppearanceSettings'
import { resolveCategoryVisual } from './utils/categoryAppearance'
import { categoryAppearanceRepository } from './services/categoryAppearanceRepository'
import './components/CategoryAppearanceSettings.css'

const DEFAULT_BUDGET = appConfigManager.getDefaultBudget()
const CATEGORY_META = {
  식비: { icon: Utensils, color: '#E69475', bg: '#FFF0E9' },
  카페: { icon: Coffee, color: '#9074CC', bg: '#F0EAFF' },
  교통: { icon: BusFront, color: '#5AAE99', bg: '#E5F5EE' },
  쇼핑: { icon: ShoppingBag, color: '#CF9B40', bg: '#FFF4D8' },
  기타: { icon: Shapes, color: '#7296C6', bg: '#EAF3FE' },
}
const CATEGORIES = Object.keys(CATEGORY_META)
const NAV_ITEMS = [
  { key: 'home', label: '홈', icon: LayoutDashboard },
  { key: 'analytics', label: '통계', icon: ChartColumnIncreasing },
  { key: 'add', label: '추가', icon: Plus },
  { key: 'history', label: '내역', icon: ReceiptText },
  { key: 'calendar', label: '일정', icon: CalendarRange },
  { key: 'settlement', label: '정산', icon: Calculator },
  { key: 'appearance', label: '꾸미기', icon: Palette },
]

function getLocalToday() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 월 기준은 사용자가 조회 중인 달로 고정한다. (오늘 날짜 기준 아님)
function shiftMonth(monthKey, offset) {
  const [year, month] = monthKey.split('-').map(Number)
  const result = new Date(year, month - 1 + offset, 1)
  return `${result.getFullYear()}-${String(result.getMonth() + 1).padStart(2, '0')}`
}

const won = (number) => appConfigManager.formatWon(Number(number || 0))
const shortWon = (number) =>
  Number(number) >= 10000
    ? `${(Number(number) / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}만`
    : Number(number).toLocaleString('ko-KR')

function TransactionList({ items, onEdit, onDelete, onAdd, deletingId, disabled, categoryMeta = CATEGORY_META }) {
  if (items.length === 0) {
    return (
      <div className="cw-empty cw-empty-friendly" role="status">
        <span className="cw-empty-emoji" aria-hidden="true">🌱</span>
        <strong>이번 달은 아직 지출 기록이 없어요</strong>
        <span>작은 소비부터 하나씩 기록해 볼까요?</span>
        {onAdd && <button type="button" className="cw-empty-add" onClick={onAdd} disabled={disabled}>
          <Plus size={16} /> 첫 지출 기록하기
        </button>}
      </div>
    )
  }

  return (
    <div className="cw-transactions">
      {items.map((expense) => {
        const meta = categoryMeta[expense.category] || categoryMeta.기타
        const Icon = meta.icon
        return (
          <div className="cw-transaction" key={expense.id}>
            <div className="cw-transaction-icon" style={{ background: meta.bg, color: meta.color }}>
              <Icon size={21} strokeWidth={2.2} />
            </div>
            <div className="cw-transaction-info">
              <strong>{expense.description}</strong>
              <span>{expense.category} · {expense.date}</span>
            </div>
            <strong className="cw-transaction-amount">-{won(expense.amount)}</strong>
            <div className="cw-transaction-actions">
              <button type="button" title="지출 수정" aria-label={`${expense.description} 수정`}
                onClick={() => onEdit(expense)} disabled={disabled}>
                <Pencil size={16} />
              </button>
              <button type="button" title="지출 삭제" aria-label={`${expense.description} 삭제`}
                onClick={() => onDelete(expense.id)} disabled={disabled}>
                {deletingId === expense.id ? '…' : <Trash2 size={16} />}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function App({ user }) {
  const today = getLocalToday()
  const [selectedMonth, setSelectedMonth] = useState(today.slice(0, 7))
  const [activeTab, setActiveTab] = useState('home')
  const [sortOrder, setSortOrder] = useState('newest')
  const [historySearch, setHistorySearch] = useState('')
  const [historyCategory, setHistoryCategory] = useState('전체')
  const [historyView, setHistoryView] = useState('list')
  const [selectedDay, setSelectedDay] = useState(null)
  const [expenses, setExpenses] = useState([])
  const [budgets, setBudgets] = useState({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [categoryPreferences, setCategoryPreferences] = useState({})
  const [appearanceLoading, setAppearanceLoading] = useState(true)
  const [appearanceError, setAppearanceError] = useState('')

  // 선택한 아이콘과 색상만 바꾸며 원래 카테고리 이름과 지출 데이터는 보존한다.
  const categoryMeta = useMemo(() => Object.fromEntries(CATEGORIES.map((name) => {
    const visual = resolveCategoryVisual(name, categoryPreferences)
    return [name, {
      color: visual.color,
      bg: visual.bg,
      icon: CATEGORY_ICON_COMPONENTS[visual.icon] || CATEGORY_META[name].icon,
    }]
  })), [categoryPreferences])

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('식비')
  const [description, setDescription] = useState('')
  const [expenseDate, setExpenseDate] = useState(today)
  const [formError, setFormError] = useState('')

  const [editingBudget, setEditingBudget] = useState(false)
  const [budgetInput, setBudgetInput] = useState(String(DEFAULT_BUDGET))
  const [budgetSaving, setBudgetSaving] = useState(false)
  const [budgetError, setBudgetError] = useState('')

  // Observer: 월별 예산 정보를 구독하는 두 화면 요소
  const budgetMonitor = useMemo(() => new BudgetMonitor(), [user.uid])
  const [budgetNotice, setBudgetNotice] = useState(null)
  const [budgetAdvice, setBudgetAdvice] = useState('')

  useEffect(() => {
    const statusObserver = new BudgetStatusObserver(setBudgetNotice)
    const adviceObserver = new BudgetAdviceObserver(setBudgetAdvice)
    budgetMonitor.register(statusObserver)
    budgetMonitor.register(adviceObserver)
    return () => {
      budgetMonitor.unregister(statusObserver)
      budgetMonitor.unregister(adviceObserver)
    }
  }, [budgetMonitor])

  useEffect(() => {
    let alive = true
    const load = async () => {
      setLoading(true)
      setLoadError('')
      setExpenses([])
      setBudgets({})
      try {
        // Facade: 하나의 호출로 지출과 예산을 함께 불러온다.
        const { expenses: items, budgets: limits } = await walletService.loadWallet(user.uid)
        if (alive) {
          setExpenses(items)
          setBudgets(limits)
        }
      } catch (error) {
        console.error('Firestore 조회 실패:', error)
        if (alive) setLoadError('데이터를 불러오지 못했어요. Firebase 연결과 권한을 확인해 주세요.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    return () => { alive = false }
  }, [user.uid])

  useEffect(() => {
    setBudgetInput(String(budgets[selectedMonth] ?? DEFAULT_BUDGET))
  }, [budgets, selectedMonth])

  // Firebase의 사용자별 설정 문서에서 개인 카테고리 디자인을 불러온다.
  // 로딩에 실패해도 기존 지출 및 예산 기능은 계속 사용할 수 있다.
  useEffect(() => {
    let active = true
    setAppearanceLoading(true)
    setAppearanceError('')
    setCategoryPreferences({})
    categoryAppearanceRepository.load(user.uid)
      .then((preferences) => { if (active) setCategoryPreferences(preferences) })
      .catch((error) => {
        console.error('카테고리 디자인 조회 실패:', error)
        if (active) setAppearanceError('카테고리 설정을 불러오지 못했어요. Firestore 권한을 확인해 주세요.')
      })
      .finally(() => { if (active) setAppearanceLoading(false) })
    return () => { active = false }
  }, [user.uid])

  const saveCategoryAppearance = async (preferences) => {
    const saved = await categoryAppearanceRepository.save(user.uid, preferences)
    setCategoryPreferences(saved)
    setAppearanceError('')
    setFeedback('카테고리 색상과 아이콘을 저장했어요.')
  }

  // 저장·수정·삭제 알림은 4.5초 뒤 사라진다.
  useEffect(() => {
    if (!feedback) return undefined
    const timer = window.setTimeout(() => setFeedback(''), 4500)
    return () => window.clearTimeout(timer)
  }, [feedback])

  // 삭제 확인창은 Escape로 취소할 수 있다.
  useEffect(() => {
    if (!pendingDelete) return undefined
    const onEscape = (event) => {
      if (event.key === 'Escape' && deletingId === null) setPendingDelete(null)
    }
    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [pendingDelete, deletingId])

  useEffect(() => {
    if (!showForm) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !saving) setShowForm(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [showForm, saving])

  const monthlyExpenses = useMemo(() => sortExpenses(
    expenses.filter((expense) =>
      typeof expense.date === 'string' && expense.date.slice(0, 7) === selectedMonth
    ),
    sortOrder
  ), [expenses, selectedMonth, sortOrder])

  const latestExpenses = useMemo(() =>
    sortExpenses(monthlyExpenses, 'newest').slice(0, 4),
  [monthlyExpenses])

  // 내역 탭 필터는 화면에 보이는 목록에만 적용한다. 예산/그래프 집계는 전체 월별 지출을 유지한다.
  const filteredHistoryExpenses = useMemo(() => filterHistoryExpenses(monthlyExpenses, {
    query: historySearch,
    category: historyCategory,
  }), [monthlyExpenses, historySearch, historyCategory])
  const filteredHistoryTotal = filteredHistoryExpenses.reduce((sum, expense) => sum + Number(expense.amount), 0)

  const resetHistoryFilters = () => {
    setHistorySearch('')
    setHistoryCategory('전체')
  }

  const exportHistoryCsv = () => {
    if (filteredHistoryExpenses.length === 0) return
    const csv = createExpenseCsv(filteredHistoryExpenses)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `CampusWallet_${selectedMonth}_지출내역.csv`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const monthlyBudget = budgets[selectedMonth] ?? DEFAULT_BUDGET
  const totalExpense = monthlyExpenses.reduce((sum, expense) => sum + Number(expense.amount), 0)
  const remainingBudget = monthlyBudget - totalExpense
  const dailySpendingGuide = calculateDailySpendingGuide({
    monthKey: selectedMonth, budget: monthlyBudget, spent: totalExpense, today,
  })
  const spendingInsights = useMemo(() => analyzeSpendingInsights({
    expenses: monthlyExpenses, monthKey: selectedMonth, budget: monthlyBudget,
  }), [monthlyExpenses, selectedMonth, monthlyBudget])
  const usedPercent = monthlyBudget > 0 ? Math.round((totalExpense / monthlyBudget) * 100) : 0
  const ringPercent = Math.max(0, Math.min(100, usedPercent))
  // State 패턴 결과를 Observer의 통지로 전달받아 UI에 사용한다.
  const budgetState = budgetNotice?.status ?? 'good'
  const budgetLabel = budgetNotice?.title ?? '좋은 소비 습관이에요!'

  useEffect(() => {
    if (!loading && !loadError) {
      budgetMonitor.setBudget({ month: selectedMonth, budget: monthlyBudget, spent: totalExpense })
    }
  }, [budgetMonitor, selectedMonth, monthlyBudget, totalExpense, loading, loadError])

  const categoryData = useMemo(() => CATEGORIES.map((name) => ({
    name,
    value: monthlyExpenses.filter((expense) => expense.category === name)
      .reduce((sum, expense) => sum + Number(expense.amount), 0),
    color: categoryMeta[name].color,
  })).filter((entry) => entry.value > 0), [monthlyExpenses, categoryMeta])

  const weekData = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number)
    const weekCount = Math.ceil(new Date(year, month, 0).getDate() / 7)
    const weeks = Array.from({ length: weekCount }, (_, index) => ({
      name: `${index + 1}주`, amount: 0,
    }))
    monthlyExpenses.forEach((expense) => {
      const day = Number(expense.date.slice(8, 10))
      const index = Math.floor((day - 1) / 7)
      if (weeks[index]) weeks[index].amount += Number(expense.amount)
    })
    return weeks
  }, [monthlyExpenses, selectedMonth])

  const [year, month] = selectedMonth.split('-').map(Number)

  // 최근 6개월 지출 추이: 동일 사용자 Firestore에서 불러온 모든 월별 지출을 집계한다.
  const trendData = useMemo(() => Array.from({ length: 6 }, (_, index) => {
    const monthKey = shiftMonth(selectedMonth, index - 5)
    const monthlyTotal = expenses
      .filter((expense) => typeof expense.date === 'string' && expense.date.slice(0, 7) === monthKey)
      .reduce((sum, expense) => sum + Number(expense.amount || 0), 0)
    return {
      monthKey,
      label: `${Number(monthKey.slice(5))}월`,
      amount: monthlyTotal,
    }
  }), [expenses, selectedMonth])
  const trendPeak = Math.max(...trendData.map((entry) => entry.amount), 0)
  const previousMonthSpent = trendData[4].amount
  const trendComparison = previousMonthSpent === 0
    ? '지난달 지출과 비교할 기록이 아직 없어요.'
    : totalExpense === previousMonthSpent
      ? '지난달과 지출 금액이 같아요.'
      : `지난달보다 ${won(Math.abs(totalExpense - previousMonthSpent))} ${totalExpense > previousMonthSpent ? '더 썼어요.' : '덜 썼어요.'}`

  // 달력에서는 요일을 월요일부터 표시하고, 각 날짜에 월별 지출 합계를 연결한다.
  const calendarCells = useMemo(() => {
    const [calendarYear, calendarMonth] = selectedMonth.split('-').map(Number)
    const firstWeekday = (new Date(calendarYear, calendarMonth - 1, 1).getDay() + 6) % 7
    const lastDay = new Date(calendarYear, calendarMonth, 0).getDate()
    const count = Math.ceil((firstWeekday + lastDay) / 7) * 7
    const amounts = monthlyExpenses.reduce((totals, expense) => {
      totals[expense.date] = (totals[expense.date] || 0) + Number(expense.amount)
      return totals
    }, {})
    return Array.from({ length: count }, (_, index) => {
      const day = index - firstWeekday + 1
      if (day < 1 || day > lastDay) return null
      const date = `${selectedMonth}-${String(day).padStart(2, '0')}`
      return { date, day, amount: amounts[date] || 0 }
    })
  }, [selectedMonth, monthlyExpenses])
  const selectedDayExpenses = selectedDay
    ? monthlyExpenses.filter((expense) => expense.date === selectedDay)
    : []
  const selectedDayTotal = selectedDayExpenses.reduce((sum, expense) => sum + Number(expense.amount), 0)

  const clearForm = () => {
    setEditingId(null)
    setAmount('')
    setCategory('식비')
    setDescription('')
    setExpenseDate(selectedMonth === today.slice(0, 7) ? today : `${selectedMonth}-01`)
    setFormError('')
  }

  const openAdd = () => {
    clearForm()
    setShowForm(true)
  }

  const openAddOnDay = (date) => {
    clearForm()
    setExpenseDate(date)
    setShowForm(true)
  }

  const openEdit = (expense) => {
    setEditingId(expense.id)
    setAmount(String(expense.amount))
    setCategory(expense.category)
    setDescription(expense.description)
    setExpenseDate(expense.date)
    setFormError('')
    setShowForm(true)
  }

  const setMonth = (nextMonth) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(nextMonth)) return
    setSelectedMonth(nextMonth)
    setSelectedDay(null)
    resetHistoryFilters()
    setEditingBudget(false)
    setBudgetError('')
    setFeedback('')
  }

  const changeMonth = (event) => setMonth(event.target.value)

  const saveBudget = async (event) => {
    event.preventDefault()
    if (budgetSaving || loading || loadError) return
    const value = Number(budgetInput)
    if (!budgetInput.trim() || !Number.isSafeInteger(value) || value <= 0) {
      setBudgetError('1원 이상의 올바른 예산을 입력해 주세요.')
      return
    }
    setBudgetSaving(true)
    setBudgetError('')
    try {
      await walletCommandInvoker.execute(new SaveBudgetCommand({
        userId: user.uid, monthKey: selectedMonth, amount: value,
      }))
      setBudgets((before) => ({ ...before, [selectedMonth]: value }))
      setEditingBudget(false)
      setFeedback('월별 예산을 저장했어요.')
    } catch (error) {
      console.error('예산 저장 실패:', error)
      setBudgetError('예산 저장에 실패했어요. 다시 시도해 주세요.')
    } finally {
      setBudgetSaving(false)
    }
  }

  const saveExpense = async (event) => {
    event.preventDefault()
    if (saving || deletingId !== null || loading || loadError) return
    const number = Number(amount)
    if (!amount.trim() || !Number.isSafeInteger(number) || number <= 0) {
      setFormError('1원 이상의 올바른 금액을 입력해 주세요.')
      return
    }
    if (!description.trim()) {
      setFormError('지출 내용을 입력해 주세요.')
      return
    }
    if (!expenseDate || expenseDate.slice(0, 7) !== selectedMonth) {
      setFormError('현재 선택한 월의 날짜를 입력해 주세요.')
      return
    }
    const input = {
      amount: number,
      category,
      description: description.trim(),
      date: expenseDate,
    }
    setSaving(true)
    setFormError('')
    try {
      // Facade가 Factory Method -> Adapter -> Firestore 저장을 통합한다.
      // Command: 화면은 명령 객체만 만들고 Invoker가 Facade에 실행을 맡긴다.
      const command = editingId
        ? new EditExpenseCommand({ userId: user.uid, expenseId: editingId, input })
        : new AddExpenseCommand({ userId: user.uid, input })
      const savedExpense = await walletCommandInvoker.execute(command)
      if (editingId) {
        setExpenses((before) => before.map((expense) =>
          expense.id === editingId ? savedExpense : expense
        ))
        setFeedback('지출 내역을 수정했어요.')
      } else {
        setExpenses((before) => [savedExpense, ...before])
        setFeedback('새로운 지출을 저장했어요.')
      }
      setShowForm(false)
      clearForm()
    } catch (error) {
      console.error('지출 저장 실패:', error)
      setFormError('지출 저장에 실패했어요. 인터넷과 Firebase 권한을 확인해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  const askToDelete = (id) => {
    if (saving || deletingId !== null || loading) return
    const candidate = getDeleteCandidate(expenses, id)
    if (candidate) setPendingDelete(candidate)
  }

  const confirmDelete = async () => {
    if (!pendingDelete || saving || deletingId !== null || loading) return
    const { id } = pendingDelete
    setPendingDelete(null)
    await deleteExpense(id)
  }

  const deleteExpense = async (id) => {
    if (saving || deletingId !== null || loading) return
    setDeletingId(id)
    try {
      await walletCommandInvoker.execute(new DeleteExpenseCommand({ userId: user.uid, expenseId: id }))
      setExpenses((before) => before.filter((expense) => expense.id !== id))
      setFeedback('지출 내역을 삭제했어요.')
      if (editingId === id) {
        setShowForm(false)
        clearForm()
      }
    } catch (error) {
      console.error('지출 삭제 실패:', error)
      setFeedback('삭제에 실패했어요. 다시 시도해 주세요.')
    } finally {
      setDeletingId(null)
    }
  }

  // 지난달 지출을 사용자가 선택했을 때만 이번 달에 복사한다.
  // 기존 Firestore 지출 경로와 8종 패턴의 저장 흐름을 그대로 사용한다.
  const addRecurringExpenses = async (records) => {
    let savedCount = 0
    for (const input of records) {
      try {
        const saved = await walletCommandInvoker.execute(new AddExpenseCommand({
          userId: user.uid,
          input,
        }))
        setExpenses((before) => [saved, ...before])
        savedCount += 1
      } catch (error) {
        console.error('고정 지출 복사 실패:', error)
        if (savedCount > 0) {
          setFeedback(`${savedCount}건은 저장됐지만 나머지는 저장하지 못했어요. 저장된 내역을 확인해 주세요.`)
        }
        throw new Error(savedCount > 0
          ? `${savedCount}건 저장 후 문제가 발생했어요. 중복을 피하려면 새로고침 후 다시 확인해 주세요.`
          : '저장하지 못했어요. Firebase 연결을 확인하고 다시 시도해 주세요.')
      }
    }
    setFeedback(`반복 지출 ${savedCount}건을 ${selectedMonth}에 저장했어요.`)
    return savedCount
  }

  const navigate = (key) => {
    if (key === 'add') openAdd()
    else setActiveTab(key)
  }

  const transactions = (items) => (
    <TransactionList items={items} onEdit={openEdit} onDelete={askToDelete} onAdd={openAdd}
      deletingId={deletingId} disabled={saving || deletingId !== null || loading} categoryMeta={categoryMeta} />
  )

  const categoryBreakdown = (
    <div className="cw-category-list">
      {CATEGORIES.map((name) => {
        const meta = categoryMeta[name]
        const Icon = meta.icon
        const item = categoryData.find((entry) => entry.name === name)
        const value = item ? item.value : 0
        const percent = totalExpense ? (value / totalExpense) * 100 : 0
        return (
          <div className="cw-category-row" key={name}>
            <span className="cw-category-mini" style={{ background: meta.bg, color: meta.color }}><Icon size={17} /></span>
            <span className="cw-category-name">{name}</span>
            <div className="cw-category-track"><div style={{ width: `${percent}%`, background: meta.color }} /></div>
            <span className="cw-category-value">{Math.round(percent)}%</span>
          </div>
        )
      })}
    </div>
  )

  const sixMonthChart = (
    <section className="cw-panel cw-trend-panel" aria-label="최근 6개월 소비 추이">
      <div className="cw-section-heading cw-trend-heading">
        <div><span className="cw-eyebrow">6-MONTH SPENDING TREND</span><h3>최근 6개월 소비 추이</h3></div>
        <span className="cw-heading-icon"><TrendingUp size={18} /></span>
      </div>
      <div className="cw-trend-headline">
        <div><span className="cw-trend-subtitle">{Number(selectedMonth.slice(5))}월 지출</span><strong>{won(totalExpense)}</strong></div>
        <span className="cw-trend-pill">{trendComparison}</span>
      </div>
      <div className="cw-trend-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={trendData} margin={{ top: 13, right: 12, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#EDF1E9" strokeDasharray="4 6" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#87968A', fontSize: 12 }} />
            <YAxis tickLine={false} axisLine={false} width={62} tick={{ fill: '#A1ACA2', fontSize: 11 }} tickFormatter={shortWon}
              domain={[0, trendPeak === 0 ? 10000 : 'auto']} />
            <Tooltip formatter={(value) => [won(value), '월 지출']} labelFormatter={(_, payload) => payload?.[0]?.payload?.monthKey || ''}
              contentStyle={{ borderRadius: 14, border: '1px solid #EDF0E8', boxShadow: '0 10px 25px #263c2210' }} />
            <Line type="monotone" dataKey="amount" stroke="#70AB88" strokeWidth={3.5}
              dot={{ r: 4, fill: '#FFFDF6', stroke: '#70AB88', strokeWidth: 2.5 }}
              activeDot={{ r: 7, fill: '#70AB88', stroke: '#fff', strokeWidth: 3 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="cw-trend-footnote">선택한 달을 포함한 최근 6개월의 지출이에요. 기록이 없는 달은 0원으로 표시해요.</p>
    </section>
  )

  const calendarView = (
    <div className="cw-calendar-layout">
      <section className="cw-panel cw-calendar-panel" aria-label="월별 소비 달력">
        <div className="cw-calendar-heading">
          <div><span className="cw-eyebrow">SPENDING CALENDAR</span><h3>{year}년 {month}월</h3></div>
          <div className="cw-calendar-nav" aria-label="달력 월 이동">
            <button type="button" aria-label="이전 달" onClick={() => setMonth(shiftMonth(selectedMonth, -1))}><ChevronLeft size={19} /></button>
            <button type="button" aria-label="다음 달" onClick={() => setMonth(shiftMonth(selectedMonth, 1))}><ChevronRight size={19} /></button>
          </div>
        </div>
        <div className="cw-calendar-weekdays" aria-hidden="true">
          {['월', '화', '수', '목', '금', '토', '일'].map((day) => <span key={day}>{day}</span>)}
        </div>
        <div className="cw-calendar-grid">
          {calendarCells.map((cell, index) => cell ? (
            <button type="button" key={cell.date}
              className={`cw-calendar-day ${cell.amount > 0 ? 'has-spending' : ''} ${selectedDay === cell.date ? 'is-selected' : ''} ${today === cell.date ? 'is-today' : ''}`}
              onClick={() => setSelectedDay(cell.date)} aria-pressed={selectedDay === cell.date}
              aria-label={`${cell.day}일, 지출 ${won(cell.amount)}`}>
              <span className="cw-day-number">{cell.day}</span>
              {cell.amount > 0 ? <span className="cw-day-spent">{shortWon(cell.amount)}원</span> : <span className="cw-day-placeholder" aria-hidden="true" />}
            </button>
          ) : <span className="cw-calendar-blank" key={`blank-${index}`} />)}
        </div>
        <p className="cw-calendar-help"><CalendarRange size={15} /> 날짜를 누르면 그날 지출 내역을 볼 수 있어요.</p>
      </section>
      <section className="cw-panel cw-calendar-detail" aria-label="날짜별 지출 상세">
        {selectedDay ? <>
          <div className="cw-section-heading cw-calendar-detail-heading">
            <div><span className="cw-eyebrow">DAILY ACTIVITY</span><h3>{Number(selectedDay.slice(5, 7))}월 {Number(selectedDay.slice(8, 10))}일의 지출</h3></div>
          </div>
          <div className="cw-day-total"><span>이날 사용한 금액</span><strong>{won(selectedDayTotal)}</strong><small>{selectedDayExpenses.length}건의 지출</small></div>
          {selectedDayExpenses.length > 0
            ? <TransactionList items={selectedDayExpenses} onEdit={openEdit} onDelete={askToDelete}
                deletingId={deletingId} disabled={saving || deletingId !== null || loading} categoryMeta={categoryMeta} />
            : <div className="cw-calendar-empty"><span>🍀</span><strong>이날은 아직 지출 기록이 없어요.</strong><small>새로운 지출을 추가해 볼까요?</small></div>}
          <button type="button" className="cw-calendar-add" onClick={() => openAddOnDay(selectedDay)} disabled={loading || Boolean(loadError)}><Plus size={17} /> 이 날짜에 지출 추가하기</button>
        </> : <div className="cw-calendar-prompt"><CalendarDays size={36} /><strong>날짜를 선택해 주세요</strong><span>달력에서 날짜를 누르면 소비 기록이 나타나요.</span></div>}
      </section>
    </div>
  )

  const weeklyChart = (
    <div className="cw-chart-area">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={weekData} margin={{ top: 10, right: 5, left: -23, bottom: 0 }}>
          <CartesianGrid stroke="#F0F1E9" strokeDasharray="3 5" vertical={false} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#8A958D', fontSize: 12 }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: '#A0A99F', fontSize: 11 }} tickFormatter={shortWon} width={55} />
          <Tooltip cursor={{ fill: '#F4F8F0' }} formatter={(value) => [won(value), '지출']} contentStyle={{ borderRadius: 14, border: '1px solid #EDF0E8', boxShadow: '0 10px 25px #263c2210' }} />
          <Bar dataKey="amount" fill="#90BD94" radius={[10, 10, 3, 3]} maxBarSize={55} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )

  return (
    <div className="cw-app">
      <div className="cw-shell">
        <aside className="cw-sidebar">
          <div className="cw-brand"><span className="cw-brand-icon"><Wallet size={24} /></span><span>Campus<br /><b>Wallet</b></span></div>
          <p className="cw-sidebar-label">MY SPACE</p>
          <nav className="cw-side-nav" aria-label="메인 메뉴">
            {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
              <button type="button" key={key} className={`cw-nav-item ${activeTab === key && key !== 'add' ? 'is-active' : ''}`}
                onClick={() => navigate(key)}><Icon size={19} /><span>{label}</span>{activeTab === key && key !== 'add' && <ChevronRight size={15} />}</button>
            ))}
          </nav>
          <div className="cw-side-note"><span>🌼</span><strong>한 걸음씩, 차곡차곡</strong><small>오늘의 작은 기록이 내일의 여유가 돼요.</small></div>
          <button className="cw-sidebar-logout" type="button" onClick={() => signOut(auth)}><LogOut size={17} /> 로그아웃</button>
        </aside>

        <div className="cw-content">
          <header className="cw-topbar">
            <div className="cw-topbar-left"><span className="cw-topbar-mark">✳</span><span>나만의 작은 머니 다이어리</span></div>
            <div className="cw-topbar-actions">
              <label className="cw-month-picker"><CalendarDays size={17} /><span className="cw-sr-only">조회 월</span><input aria-label="조회 월" type="month" value={selectedMonth} onChange={changeMonth} /></label>
              <div className="cw-avatar" title={user.email || '내 계정'}>{(user.email || 'U').slice(0, 1).toUpperCase()}</div>
            </div>
          </header>

          <main className="cw-main-content">
            {loadError && <div className="cw-alert" role="alert"><AlertCircle size={18} />{loadError}</div>}

            <div className="cw-page-title">
              <div><span className="cw-eyebrow">CAMPUS WALLET ✳ {year}.{String(month).padStart(2, '0')}</span>
                <h1>{activeTab === 'home' ? '오늘도 똑똑한 소비 🌷' : activeTab === 'analytics' ? '한눈에 보는 소비 리포트' : activeTab === 'settlement' ? '친구와 함께 똑똑하게 정산 ✨' : activeTab === 'calendar' ? '대학생 생활비 캘린더 🗓️' : activeTab === 'appearance' ? '나만의 카테고리 꾸미기 🎨' : '나의 지출 기록'}</h1>
                <p>{activeTab === 'home' ? '작은 지출부터 차근차근, 내 생활비를 관리해요.' : activeTab === 'analytics' ? '이번 달 소비 패턴을 그래프로 살펴보세요.' : activeTab === 'settlement' ? '밥값·택시비를 원 단위까지 정확하게 나눠요.' : activeTab === 'calendar' ? '월세, 용돈, 결제일을 한곳에서 계획해요.' : activeTab === 'appearance' ? '식비·카페·교통·쇼핑·기타의 색상과 아이콘을 골라 보세요.' : '기록을 정리하고 필요한 항목을 수정할 수 있어요.'}</p>
              </div>
              <button className="cw-primary-btn cw-desktop-add" type="button" onClick={openAdd} disabled={loading || Boolean(loadError)}><Plus size={18} /> 지출 추가</button>
            </div>

            {loading ? <section className="cw-loading-friendly" role="status" aria-live="polite" aria-busy="true">
              <div className="cw-loading-friendly-title"><span className="cw-loading-spinner" aria-hidden="true" /><div><strong>생활비 정보를 불러오고 있어요</strong><p>나의 기록을 차곡차곡 준비하는 중이에요 🌷</p></div></div>
              <div className="cw-loading-placeholder" aria-hidden="true"><div /><div /><div /></div>
            </section> : (
              <>
                {activeTab === 'home' && (
                  <>
                    <section className="cw-hero">
                      <div className="cw-hero-content">
                        <span className="cw-hero-caption"><Sparkles size={16} /> {month}월의 생활비 플랜</span>
                        <p className="cw-hero-label">이번 달 총예산</p>
                        <h2>{won(monthlyBudget)}</h2>
                        <p className="cw-hero-message">{budgetLabel}</p>
                        <button className="cw-soft-btn" type="button" onClick={() => setEditingBudget(!editingBudget)}><Pencil size={14} /> 예산 수정하기</button>
                      </div>
                      <div className="cw-budget-ring" aria-label={`예산 ${usedPercent}% 사용`}>
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={[{ value: ringPercent || 0.0001 }, { value: 100 - ringPercent || 0.0001 }]} dataKey="value"
                              innerRadius="73%" outerRadius="92%" startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
                              <Cell fill={budgetState === 'over' ? '#E99882' : '#7AB68B'} />
                              <Cell fill="#FFFFFF" fillOpacity={0.75} />
                            </Pie>
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="cw-ring-center"><strong>{usedPercent}%</strong><span>예산 사용</span></div>
                      </div>
                      <span className="cw-hero-spark" aria-hidden="true">✿</span>
                    </section>

                    <section className={`cw-budget-alert cw-budget-alert--${budgetState}`} role="status" aria-live="polite" aria-label="예산 상태 알림">
                      <div className="cw-budget-alert-heading">
                        {budgetState === 'good' ? <CircleCheck size={20} /> : <AlertCircle size={20} />}
                        <strong>{budgetLabel}</strong>
                        <span className="cw-budget-alert-percent">사용률 {usedPercent}%</span>
                      </div>
                      <p>{budgetAdvice || '이번 달 예산과 지출을 분석하고 있어요.'}</p>
                    </section>

                    {editingBudget && <form className="cw-budget-editor cw-panel" onSubmit={saveBudget}>
                      <label htmlFor="cw-budget-input">{month}월 예산 변경</label>
                      <div><input id="cw-budget-input" type="number" min="1" step="1" value={budgetInput} onChange={(event) => setBudgetInput(event.target.value)} disabled={budgetSaving} />
                        <button type="submit" className="cw-primary-btn" disabled={budgetSaving}>{budgetSaving ? '저장 중...' : '저장'}</button></div>
                      {budgetError && <p role="alert" className="cw-field-error">{budgetError}</p>}
                    </form>}

                    <section className="cw-stats-grid" aria-label="월별 생활비 현황">
                      <div className="cw-stat-card cw-stat-spent"><span className="cw-stat-icon"><ArrowUpRight size={20} /></span><span>이번 달 지출</span><strong>{won(totalExpense)}</strong><small>이번 달에 사용한 금액</small></div>
                      <div className="cw-stat-card cw-stat-remain"><span className="cw-stat-icon"><PiggyBank size={20} /></span><span>남은 예산</span><strong>{won(remainingBudget)}</strong><small>{remainingBudget < 0 ? '예산을 초과했어요' : '아직 사용할 수 있는 금액'}</small></div>
                    </section>

                    <DailySpendingGuide guide={dailySpendingGuide} formatWon={won} />

                    <div className="cw-two-col">
                      <section className="cw-panel cw-graph-panel"><div className="cw-section-heading"><div><span className="cw-eyebrow">WEEKLY SPENDING</span><h3>주차별 지출 흐름</h3></div><span className="cw-heading-icon"><TrendingUp size={18} /></span></div>{weeklyChart}</section>
                      <section className="cw-panel cw-category-panel"><div className="cw-section-heading"><div><span className="cw-eyebrow">SPENDING MIX</span><h3>카테고리별 소비</h3></div><span className="cw-heading-icon">🍋</span></div>{categoryBreakdown}</section>
                    </div>

                    {sixMonthChart}
                    <section className="cw-panel cw-history-panel"><div className="cw-section-heading"><div><span className="cw-eyebrow">RECENT ACTIVITY</span><h3>최근 지출 내역</h3></div><button className="cw-text-btn" type="button" onClick={() => setActiveTab('history')}>전체 보기 <ChevronRight size={16} /></button></div>{transactions(latestExpenses)}</section>
                  </>
                )}

                {activeTab === 'analytics' && (
                  <>
                    <section className="cw-analytics-summary"><div><span>이번 달 총지출</span><strong>{won(totalExpense)}</strong><small>{month}월 소비 리포트</small></div><span className="cw-analytics-illustration" aria-hidden="true">📊</span></section>
                    <SpendingInsights insight={spendingInsights} formatWon={won} />
                    {sixMonthChart}
                    <div className="cw-two-col">
                      <section className="cw-panel cw-graph-panel"><div className="cw-section-heading"><div><span className="cw-eyebrow">MONTHLY OVERVIEW</span><h3>주차별 지출</h3></div></div>{weeklyChart}</section>
                      <section className="cw-panel"><div className="cw-section-heading"><div><span className="cw-eyebrow">BY CATEGORY</span><h3>어디에 가장 많이 썼을까?</h3></div></div>
                        <div className="cw-donut-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryData.length ? categoryData : [{ name: '데이터 없음', value: 1, color: '#EDF0E8' }]} dataKey="value" innerRadius="62%" outerRadius="88%" paddingAngle={categoryData.length > 1 ? 3 : 0} stroke="none">{(categoryData.length ? categoryData : [{ color: '#EDF0E8' }]).map((item, index) => <Cell key={index} fill={item.color} />)}</Pie><Tooltip formatter={(value) => [won(value), '지출']} /></PieChart></ResponsiveContainer><div className="cw-donut-center"><span>총지출</span><strong>{shortWon(totalExpense)}</strong></div></div>
                        {categoryBreakdown}
                      </section>
                    </div>
                  </>
                )}

                {activeTab === 'settlement' && <BillSplitCalculator />}

                {activeTab === 'calendar' && <LivingExpenseCalendar userId={user.uid} monthKey={selectedMonth} />}

                {activeTab === 'appearance' && <CategoryAppearanceSettings
                  preferences={categoryPreferences}
                  onSave={saveCategoryAppearance}
                  loading={appearanceLoading}
                  error={appearanceError}
                />}

                {activeTab === 'history' && (
                  <>
                    <RecurringExpensePanel monthKey={selectedMonth} expenses={expenses}
                      onApply={addRecurringExpenses} disabled={loading || Boolean(loadError) || saving || deletingId !== null} />
                    <div className="cw-history-toolbar">
                      <div className="cw-view-switch" role="group" aria-label="지출 내역 보기 방식">
                        <button type="button" className={historyView === 'list' ? 'is-active' : ''} aria-pressed={historyView === 'list'} onClick={() => setHistoryView('list')}><ReceiptText size={16} /> 목록 보기</button>
                        <button type="button" className={historyView === 'calendar' ? 'is-active' : ''} aria-pressed={historyView === 'calendar'} onClick={() => setHistoryView('calendar')}><CalendarDays size={16} /> 달력 보기</button>
                      </div>
                      {historyView === 'list' && <label className="cw-sort-label">정렬 방식 <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}><option value="newest">최신 날짜순</option><option value="oldest">오래된 날짜순</option><option value="highest">금액 높은 순</option><option value="lowest">금액 낮은 순</option></select></label>}
                    </div>
                    {historyView === 'calendar' ? calendarView :
                      <section className="cw-panel cw-history-panel cw-full-history">
                        <div className="cw-section-heading cw-history-heading">
                          <div><span className="cw-eyebrow">TRANSACTIONS</span><h3>{month}월 지출 내역 <span className="cw-count">{filteredHistoryExpenses.length}</span></h3></div>
                        </div>
                        <HistoryFilters
                          query={historySearch}
                          onQueryChange={setHistorySearch}
                          category={historyCategory}
                          onCategoryChange={setHistoryCategory}
                          categories={CATEGORIES}
                          totalCount={monthlyExpenses.length}
                          resultsCount={filteredHistoryExpenses.length}
                          filteredTotal={filteredHistoryTotal}
                          onReset={resetHistoryFilters}
                          onExport={exportHistoryCsv}
                        />
                        {filteredHistoryExpenses.length === 0 && monthlyExpenses.length > 0
                          ? <div className="cw-no-match" role="status"><span aria-hidden="true">🔎</span><strong>조건에 맞는 지출이 없어요</strong><p>다른 검색어를 입력하거나 필터를 초기화해 보세요.</p><button type="button" onClick={resetHistoryFilters}>필터 초기화</button></div>
                          : transactions(filteredHistoryExpenses)}
                      </section>}
                  </>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      <nav className="cw-bottom-nav" aria-label="모바일 메뉴">
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => <button type="button" key={key} className={`${activeTab === key && key !== 'add' ? 'is-active' : ''} ${key === 'add' ? 'cw-bottom-add' : ''}`} onClick={() => navigate(key)}><Icon size={21} /><span>{label}</span></button>)}
      </nav>

      {feedback && <div className={`cw-toast-polish ${/실패|못했|오류/.test(feedback) ? 'is-error' : 'is-success'}`} role="status" aria-live="polite">
        {/실패|못했|오류/.test(feedback) ? <AlertCircle size={20} /> : <CircleCheck size={20} />}
        <span>{feedback}</span>
        <button type="button" aria-label="알림 닫기" onClick={() => setFeedback('')}><X size={17} /></button>
      </div>}

      {pendingDelete && <div className="cw-confirm-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget && deletingId === null) setPendingDelete(null) }}>
        <section className="cw-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="cw-confirm-title" aria-describedby="cw-confirm-description">
          <div className="cw-confirm-icon" aria-hidden="true"><Trash2 size={23} /></div>
          <h2 id="cw-confirm-title">이 지출을 삭제할까요?</h2>
          <p id="cw-confirm-description">한 번 삭제한 지출은 복구할 수 없어요. 아래 내역을 확인해 주세요.</p>
          <div className="cw-confirm-expense"><strong>{pendingDelete.description}</strong><span>{won(pendingDelete.amount)}</span></div>
          <div className="cw-confirm-actions">
            <button type="button" className="cw-confirm-cancel" autoFocus onClick={() => setPendingDelete(null)}>취소</button>
            <button type="button" className="cw-confirm-delete" onClick={confirmDelete}><Trash2 size={16} /> 삭제하기</button>
          </div>
        </section>
      </div>}

      {showForm && <div className="cw-modal-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setShowForm(false) }}>
        <section className="cw-modal" role="dialog" aria-modal="true" aria-labelledby="cw-modal-title">
          <div className="cw-modal-top"><div><span className="cw-eyebrow">MY MONEY DIARY</span><h2 id="cw-modal-title">{editingId ? '지출 수정하기' : '새로운 지출 기록 ✏️'}</h2></div><button type="button" className="cw-icon-button" aria-label="닫기" onClick={() => setShowForm(false)} disabled={saving}><X size={21} /></button></div>
          <form onSubmit={saveExpense} className="cw-expense-form">
            <label htmlFor="cw-amount">지출 금액</label><div className="cw-amount-field"><input id="cw-amount" type="number" min="1" step="1" placeholder="예: 8000" value={amount} onChange={(event) => setAmount(event.target.value)} required /><span>원</span></div>
            <label>카테고리</label><div className="cw-category-choices">{CATEGORIES.map((name) => { const meta = categoryMeta[name]; const Icon = meta.icon; return <button type="button" key={name} aria-pressed={category === name} className={category === name ? 'selected' : ''} onClick={() => setCategory(name)}><span style={{ background: meta.bg, color: meta.color }}><Icon size={19} /></span><small>{name}</small></button> })}</div>
            <label htmlFor="cw-description">지출 내용</label><input id="cw-description" type="text" maxLength="80" placeholder="예: 점심 식사" value={description} onChange={(event) => setDescription(event.target.value)} required />
            <label htmlFor="cw-date">지출 날짜</label><input id="cw-date" type="date" value={expenseDate} onChange={(event) => setExpenseDate(event.target.value)} required />
            {formError && <p className="cw-field-error" role="alert">{formError}</p>}
            <button type="submit" className="cw-primary-btn cw-submit-btn" disabled={saving || loading || Boolean(loadError)}>{saving ? '저장 중...' : editingId ? '수정 내용 저장' : '+ 지출 저장하기'}</button>
          </form>
        </section>
      </div>}
    </div>
  )
}

export default App
