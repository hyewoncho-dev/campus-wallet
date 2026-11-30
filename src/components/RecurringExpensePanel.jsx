import { useMemo, useState } from 'react'
import { CalendarClock, CircleCheck, AlertCircle } from 'lucide-react'
import { planRecurringExpenses, previousMonthKey, selectRecurringInputs } from '../utils/recurringExpenses'
import './RecurringExpensePanel.css'

const won = (value) => `${Number(value).toLocaleString('ko-KR')}원`

export default function RecurringExpensePanel({ monthKey, expenses, onApply, disabled = false }) {
  const [expanded, setExpanded] = useState(false)
  const [selected, setSelected] = useState([])
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const sourceMonth = previousMonthKey(monthKey)
  const planned = useMemo(() => planRecurringExpenses(expenses, monthKey), [expenses,monthKey])
  const inputs = selectRecurringInputs(planned, selected)
  const available = planned.filter((item) => !item.alreadyExists)
  const toggle = (id) => {
    setSelected((before) => before.includes(id) ? before.filter((x) => x !== id) : [...before,id])
    setError('')
  }
  const save = async () => {
    if (working || disabled || inputs.length === 0) return
    setWorking(true)
    setError('')
    try {
      await onApply(inputs)
      setSelected([])
    } catch (e) {
      setError(e?.message || '저장하지 못했어요. 다시 시도해 주세요.')
    } finally {
      setWorking(false)
    }
  }
  return (
    <section className="cw-panel cw-recurring-panel" aria-label="지난달 고정 지출 반복 등록">
      <div className="cw-recurring-heading">
        <div className="cw-recurring-heading-title"><span className="cw-recurring-icon"><CalendarClock size={22}/></span><div><span className="cw-eyebrow">REPEAT EXPENSES</span><h3>고정 지출 반복 등록</h3><p>지난달에 기록한 월세·통신비 등을 선택해서 이번 달에 다시 등록해요.</p></div></div>
        <button className="cw-recurring-toggle" type="button" onClick={() => { setExpanded(!expanded);setError('') }} aria-expanded={expanded}>{expanded?'접기':'항목 선택하기'}</button>
      </div>
      {expanded && <div className="cw-recurring-body">
        <p className="cw-recurring-subtitle">{sourceMonth} 기록 → {monthKey}로 복사 · <strong>선택한 항목만 저장</strong>돼요. 자동 결제나 자동 등록은 아니에요.</p>
        {planned.length === 0 ? <div className="cw-recurring-empty">지난달 지출 기록이 없어요. 먼저 지난달 기록을 추가해 주세요.</div> :
          <div className="cw-recurring-items">
            {planned.map((item) => <label className={`cw-recurring-item ${item.alreadyExists?'cw-recurring-done':''}`} key={item.sourceId}>
              <input type="checkbox" checked={selected.includes(item.sourceId) && !item.alreadyExists} onChange={() => toggle(item.sourceId)} disabled={disabled||working||item.alreadyExists}/>
              <span className="cw-recurring-item-content"><strong>{item.input.description}</strong><small>{item.input.category} · {item.input.date}</small></span>
              <span className="cw-recurring-item-right"><strong>{won(item.input.amount)}</strong>{item.alreadyExists&&<small><CircleCheck size={12}/>이미 등록됨</small>}</span>
            </label>)}
          </div>}
        {available.length > 0 && <div className="cw-recurring-actions">
          <button type="button" className="cw-recurring-all" disabled={disabled||working} onClick={() => setSelected(available.map((item)=>item.sourceId))}>모두 선택</button>
          <button type="button" className="cw-recurring-all" disabled={disabled||working} onClick={() => setSelected([])}>선택 해제</button>
          <button type="button" className="cw-primary-btn" onClick={save} disabled={disabled||working||inputs.length===0}>{working?'저장 중...':`선택한 ${inputs.length}건 저장하기`}</button>
        </div>}
        {error && <p className="cw-recurring-error" role="alert"><AlertCircle size={16}/>{error}</p>}
        <p className="cw-recurring-tip">같은 날짜·카테고리·내용·금액으로 이미 기록된 항목은 다시 저장할 수 없어요. 먼저 한 달을 선택한 뒤 이용해 주세요.</p>
      </div>}
    </section>
  )
}
