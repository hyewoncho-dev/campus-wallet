import { useMemo, useState } from 'react'
import { Calculator, Copy, Users, ReceiptText, CircleCheck, AlertCircle, RotateCcw } from 'lucide-react'
import { calculateBillSplit, createBillSplitMessage } from '../utils/billSplit'

const formatWon = (value) => `${value.toLocaleString('ko-KR')}원`

export default function BillSplitCalculator() {
  const [billTitle, setBillTitle] = useState('밥값')
  const [total, setTotal] = useState('')
  const [people, setPeople] = useState('3')
  const [notice, setNotice] = useState('')
  const outcome = useMemo(() => {
    if (!total.trim() || !people.trim()) return { result: null, error: '' }
    try {
      return { result: calculateBillSplit(total, people), error: '' }
    } catch (error) {
      return { result: null, error: error.message }
    }
  }, [total, people])

  const copySplit = async () => {
    if (!outcome.result) return
    try {
      if (!navigator.clipboard?.writeText) throw new Error('클립보드 이용 불가')
      await navigator.clipboard.writeText(createBillSplitMessage(outcome.result, billTitle))
      setNotice('정산 내용을 복사했어요! 친구에게 붙여넣어 보내세요.')
    } catch {
      setNotice('복사할 수 없어요. 아래 금액을 직접 확인해 주세요.')
    }
  }

  const reset = () => {
    setBillTitle('밥값')
    setTotal('')
    setPeople('3')
    setNotice('')
  }

  return (
    <section className="cw-split" aria-labelledby="cw-split-heading">
      <div className="cw-split-intro">
        <div className="cw-split-icon" aria-hidden="true"><Calculator size={27} /></div>
        <div>
          <span className="cw-eyebrow">SPLIT THE BILL</span>
          <h2 id="cw-split-heading">친구와 정산 계산기</h2>
          <p>총 금액과 인원을 적으면 각자 얼마씩 부담할지 알려줄게요. 🌷</p>
        </div>
      </div>

      <div className="cw-split-layout">
        <div className="cw-split-form">
          <label htmlFor="cw-split-title">정산 항목</label>
          <input id="cw-split-title" type="text" maxLength="60" value={billTitle}
            onChange={(e) => { setBillTitle(e.target.value); setNotice('') }} placeholder="예: 점심, 택시비" />
          <div className="cw-split-presets" aria-label="정산 항목 예시">
            {['🍚 밥값', '🚕 택시비', '☕ 카페'].map((name) => <button type="button" key={name} onClick={() => { setBillTitle(name); setNotice('') }}>{name}</button>)}
          </div>
          <label htmlFor="cw-split-total"><ReceiptText size={16} /> 총 결제금액</label>
          <div className="cw-split-with-unit">
            <input id="cw-split-total" inputMode="numeric" type="number" min="1" max="1000000000" step="1"
              value={total} placeholder="예: 27000" onChange={(e) => { setTotal(e.target.value); setNotice('') }} />
            <span>원</span>
          </div>
          <label htmlFor="cw-split-people"><Users size={16} /> 함께한 인원수 (결제자 포함)</label>
          <div className="cw-split-with-unit">
            <input id="cw-split-people" inputMode="numeric" type="number" min="2" max="50" step="1"
              value={people} onChange={(e) => { setPeople(e.target.value); setNotice('') }} />
            <span>명</span>
          </div>
          {outcome.error && <p className="cw-split-error" role="alert"><AlertCircle size={16} /> {outcome.error}</p>}
          <p className="cw-split-footnote">2~50명까지 계산할 수 있어요. 1원 단위로 나누어떨어지지 않으면 앞사람부터 1원씩 더 부담해요.</p>
        </div>

        <div className="cw-split-result" aria-live="polite">
          <div className="cw-split-result-head"><span>정산 결과</span><span aria-hidden="true">💌</span></div>
          {outcome.result ? (
            <>
              <p className="cw-split-label">총 {outcome.result.people}명 · 결제금액 {formatWon(outcome.result.total)}</p>
              <strong className="cw-split-main-amount">약 {formatWon(outcome.result.baseAmount)}씩</strong>
              <p className="cw-split-explainer">아래 각자 부담액을 확인해 주세요.</p>
              <div className="cw-split-share-list">
                {outcome.result.shares.map((amount, index) => (
                  <div className="cw-split-share" key={index}>
                    <span><span aria-hidden="true">{index === 0 ? '🧸' : '👤'}</span> {index === 0 ? '결제자 (나)' : `친구 ${index}`}</span>
                    <strong>{formatWon(amount)}{index > 0 && <small> 송금</small>}</strong>
                  </div>
                ))}
              </div>
              {outcome.result.remainder > 0 && <p className="cw-split-remainder">* 원 단위 오차 {outcome.result.remainder}원은 순서대로 1원씩 배분했어요.</p>}
              <button type="button" className="cw-split-copy" onClick={copySplit}><Copy size={17} /> 정산 내용 복사</button>
              {notice && <p className="cw-split-notice" role="status"><CircleCheck size={16} /> {notice}</p>}
            </>
          ) : (
            <div className="cw-split-empty" role="status"><span aria-hidden="true">🪙</span><strong>얼마를 나눌까요?</strong><p>왼쪽에 금액을 입력하면 계산 결과가 바로 나타나요.</p></div>
          )}
        </div>
      </div>
      <div className="cw-split-bottom">
        <p>🔒 이 계산기는 금액을 Firebase에 저장하거나 실제로 송금하지 않아요.</p>
        <button type="button" className="cw-split-reset" onClick={reset}><RotateCcw size={15} /> 처음부터 다시</button>
      </div>
    </section>
  )
}
