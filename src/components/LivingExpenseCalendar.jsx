import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, CircleAlert, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { livingCalendarRepository } from '../services/livingCalendarRepository'
import {
  LIVING_EVENT_TYPES, daysInMonth, getCalendarOccurrences, isValidMonthKey,
  makeLivingCalendarCells, summarizeLivingMonth, validateLivingEvent,
} from '../utils/livingCalendar'
import './LivingExpenseCalendar.css'

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일']
const won = (amount) => `${Number(amount).toLocaleString('ko-KR')}원`

function getStartDate(monthKey) {
  const current = new Date()
  const today = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`
  return today.startsWith(`${monthKey}-`) ? today : `${monthKey}-01`
}

export default function LivingExpenseCalendar({ userId, monthKey }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState('')
  const [selectedDate, setSelectedDate] = useState(getStartDate(monthKey))
  const [title, setTitle] = useState('')
  const [type, setType] = useState('fixed')
  const [date, setDate] = useState(getStartDate(monthKey))
  const [repeat, setRepeat] = useState('monthly')
  const [amount, setAmount] = useState('')
  const [formError, setFormError] = useState('')

  useEffect(() => {
    setSelectedDate(getStartDate(monthKey))
    setDate(getStartDate(monthKey))
    setFormError('')
  }, [monthKey])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setEvents([])
    livingCalendarRepository.list(userId)
      .then((records) => { if (active) setEvents(records) })
      .catch((reason) => {
        console.error('생활비 일정 조회 실패:', reason)
        if (active) setError('일정을 불러오지 못했어요. Firestore 권한과 인터넷 연결을 확인해 주세요.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [userId])

  const occurrences = useMemo(() => isValidMonthKey(monthKey)
    ? getCalendarOccurrences(events, monthKey) : [], [events, monthKey])
  const summary = useMemo(() => summarizeLivingMonth(occurrences), [occurrences])
  const cells = useMemo(() => isValidMonthKey(monthKey) ? makeLivingCalendarCells(monthKey) : [], [monthKey])
  const byDay = useMemo(() => {
    const lookup = new Map()
    for (const event of occurrences) {
      if (!lookup.has(event.date)) lookup.set(event.date, [])
      lookup.get(event.date).push(event)
    }
    return lookup
  }, [occurrences])
  const selectedEvents = byDay.get(selectedDate) || []
  const busy = saving || Boolean(deletingId)
  const [yearNumber, monthNumber] = monthKey.split('-').map(Number)
  const maxDate = `${monthKey}-${String(daysInMonth(yearNumber, monthNumber)).padStart(2, '0')}`

  const saveEvent = async (event) => {
    event.preventDefault()
    if (busy || loading || error) return
    let input
    try {
      input = validateLivingEvent({ title, type, date, repeat, amount })
      if (!input.date.startsWith(`${monthKey}-`)) throw new Error('현재 조회 중인 달의 날짜를 선택해 주세요.')
    } catch (validationError) {
      setFormError(validationError.message)
      return
    }
    setSaving(true)
    setFormError('')
    setNotice('')
    try {
      const saved = await livingCalendarRepository.add(userId, input)
      setEvents((before) => [...before, saved])
      setSelectedDate(saved.date)
      setTitle('')
      setAmount('')
      setNotice('생활비 일정을 저장했어요.')
    } catch (reason) {
      console.error('생활비 일정 저장 실패:', reason)
      setFormError('저장하지 못했어요. Firestore 권한과 인터넷 연결을 확인해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  const deleteEvent = async (event) => {
    if (busy || loading) return
    const target = event.repeat === 'monthly'
      ? '이 일정을 삭제하면 앞으로 반복되는 일정도 모두 사라져요. 삭제할까요?'
      : '이 일정을 삭제할까요?'
    if (!window.confirm(target)) return
    setDeletingId(event.id)
    setNotice('')
    try {
      await livingCalendarRepository.remove(userId, event.id)
      setEvents((before) => before.filter((item) => item.id !== event.id))
      setNotice('일정을 삭제했어요.')
    } catch (reason) {
      console.error('생활비 일정 삭제 실패:', reason)
      setNotice('삭제에 실패했어요. 인터넷과 Firestore 권한을 확인해 주세요.')
    } finally {
      setDeletingId('')
    }
  }

  return (
    <div className="cw-life-root">
      <section className="cw-life-intro">
        <span className="cw-life-kicker"><CalendarDays size={15} /> CAMPUS MONEY PLANNER</span>
        <h2>생활비 날짜도 잊지 말아요 🌼</h2>
        <p>월세, 관리비, 용돈 받는 날, 카드 결제일까지 한눈에 확인해요.</p>
        <small>일정은 실제 지출·수입으로 자동 등록되지 않아요. 결제 후에는 내역에서 따로 기록해 주세요.</small>
      </section>

      <div className="cw-life-summary" aria-label="선택한 달의 예정 금액">
        <div><span>💌 이번 달 예정 수입</span><strong>{won(summary.income)}</strong></div>
        <div><span>🏠 이번 달 예정 지출</span><strong>{won(summary.outgoing)}</strong></div>
        <div><span>🗓️ 등록된 일정</span><strong>{summary.count}건</strong></div>
      </div>

      <div className="cw-life-layout">
        <section className="cw-life-panel" aria-label={`${monthKey} 생활비 일정 달력`}>
          <div className="cw-life-panel-title"><h3>{Number(monthKey.slice(0, 4))}년 {Number(monthKey.slice(5, 7))}월 일정</h3><span>날짜를 누르면 상세 일정을 볼 수 있어요</span></div>
          {loading ? <div className="cw-life-state" role="status"><RefreshCw size={20} className="cw-life-spin" /> 일정을 불러오고 있어요...</div> : null}
          {error ? <div className="cw-life-error" role="alert"><CircleAlert size={18} /> {error}</div> : null}
          <div className="cw-life-calendar">
            {WEEKDAYS.map((day) => <span className="cw-life-weekday" key={day}>{day}</span>)}
            {cells.map((day, index) => {
              const dayEvents = day ? byDay.get(day) || [] : []
              return day ? (
                <button key={day} type="button" className={`cw-life-day ${selectedDate === day ? 'is-selected' : ''}`}
                  aria-pressed={selectedDate === day} aria-label={`${day}, 일정 ${dayEvents.length}건`}
                  onClick={() => setSelectedDate(day)} disabled={loading}>
                  <span>{Number(day.slice(8))}</span>
                  <span className="cw-life-dots" aria-hidden="true">{dayEvents.slice(0, 3).map((entry, i) => <i key={`${entry.id}-${i}`} className={`type-${entry.type}`} />)}</span>
                  {dayEvents.length > 3 ? <small>+{dayEvents.length - 3}</small> : null}
                </button>
              ) : <span className="cw-life-day-blank" key={`blank-${index}`} />
            })}
          </div>
          <div className="cw-life-legend"><span><i className="type-fixed" /> 고정지출</span><span><i className="type-income" /> 용돈·수입</span><span><i className="type-payment" /> 결제 예정</span></div>
          <div className="cw-life-detail">
            <h4>{selectedDate} <small>일정 {selectedEvents.length}건</small></h4>
            {selectedEvents.length === 0 ? <p className="cw-life-empty">이 날짜에 등록된 일정이 없어요 🌱</p> : (
              <ul>{selectedEvents.map((entry) => <li key={entry.id}>
                <span className={`cw-life-event-icon type-${entry.type}`}>{LIVING_EVENT_TYPES[entry.type].icon}</span>
                <div><strong>{entry.title}</strong><small>{LIVING_EVENT_TYPES[entry.type].label} · {entry.repeat === 'monthly' ? '매월 반복' : '한 번만'}</small></div>
                <b>{won(entry.amount)}</b>
                <button type="button" onClick={() => deleteEvent(entry)} disabled={busy} aria-label={`${entry.title} 일정 삭제`} title="일정 삭제"><Trash2 size={17} /></button>
              </li>)}</ul>
            )}
          </div>
        </section>

        <section className="cw-life-panel cw-life-form-panel">
          <div className="cw-life-panel-title"><h3>새 생활비 일정 등록 ✨</h3><span>등록한 일정은 Firebase 계정에 저장돼요</span></div>
          <form className="cw-life-form" onSubmit={saveEvent}>
            <label htmlFor="cw-life-title">일정 이름</label>
            <input id="cw-life-title" type="text" maxLength="40" placeholder="예: 월세, 용돈, 휴대폰 요금" value={title} onChange={(event) => setTitle(event.target.value)} required />
            <label htmlFor="cw-life-type">일정 종류</label>
            <select id="cw-life-type" value={type} onChange={(event) => setType(event.target.value)}>
              <option value="fixed">🏠 고정지출 (월세·관리비)</option>
              <option value="income">💌 용돈·수입 (용돈·알바비)</option>
              <option value="payment">💳 결제 예정 (휴대폰·카드)</option>
            </select>
            <label htmlFor="cw-life-date">시작 날짜</label>
            <input id="cw-life-date" type="date" min={`${monthKey}-01`} max={maxDate} value={date} onChange={(event) => setDate(event.target.value)} required />
            <label htmlFor="cw-life-amount">예정 금액 (원)</label>
            <input id="cw-life-amount" type="number" min="0" step="1" placeholder="예: 350000" value={amount} onChange={(event) => setAmount(event.target.value)} required />
            <label htmlFor="cw-life-repeat">반복 설정</label>
            <select id="cw-life-repeat" value={repeat} onChange={(event) => setRepeat(event.target.value)}>
              <option value="monthly">매월 반복</option>
              <option value="once">이번 달 한 번만</option>
            </select>
            <p className="cw-life-help">31일 반복 일정은 30일 또는 2월 말일로 자동 조정돼요.</p>
            {formError && <p className="cw-life-error" role="alert">{formError}</p>}
            {notice && <p className="cw-life-notice" role="status">{notice}</p>}
            <button className="cw-life-save" type="submit" disabled={busy || loading || Boolean(error)}><Plus size={18} /> {saving ? '저장 중...' : '일정 저장하기'}</button>
          </form>
        </section>
      </div>
    </div>
  )
}
