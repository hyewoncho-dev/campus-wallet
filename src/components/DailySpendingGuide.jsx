import { CalendarDays, Lightbulb } from 'lucide-react'
import './DailySpendingGuide.css'

export default function DailySpendingGuide({ guide, formatWon }) {
  const isPast = guide.status === 'past'
  const isFuture = guide.status === 'future'
  const description = isPast
    ? '지난달 내역은 참고용으로 볼 수 있어요. 현재 월을 선택하면 하루 권장액을 확인할 수 있어요.'
    : guide.exceeded
      ? '이번 달 예산을 초과했어요. 남은 기간에는 지출을 줄여보세요.'
      : isFuture
        ? '선택한 달의 첫날부터 마지막 날까지 균등하게 나누어 계산했어요.'
        : '오늘을 포함해 이번 달 마지막 날까지 남은 예산을 나눈 금액이에요.'

  return (
    <section className="cw-panel cw-daily-plan" aria-label="하루 권장 지출액 안내">
      <div className="cw-daily-plan__heading">
        <span className="cw-eyebrow">SMART BUDGET PLAN</span>
        <span className="cw-daily-plan__tag"><Lightbulb size={14} /> 생활비 가이드</span>
      </div>
      <div className="cw-daily-plan__grid">
        <div>
          <h3>하루 권장 지출액</h3>
          <strong className="cw-daily-plan__amount">
            {isPast ? '지난달 기록' : formatWon(guide.dailyAllowance)}
          </strong>
          <p className="cw-daily-plan__description">{description}</p>
        </div>
        <div className="cw-daily-plan__details">
          <div><CalendarDays size={17} /><span>{isPast ? '지난달 결산' : isFuture ? '선택한 달의 날짜' : '이번 달 남은 일수'}</span><b>{isPast ? '기록 확인' : `${guide.daysLeft}일`}</b></div>
          <div><span aria-hidden="true">💰</span><span>남은 예산</span><b className={guide.exceeded ? 'cw-daily-plan__over' : ''}>{formatWon(guide.remaining)}</b></div>
        </div>
      </div>
      <p className="cw-daily-plan__footnote">권장액은 참고용 계산값이며 지출·예산이 바뀌면 자동으로 다시 계산돼요.</p>
    </section>
  )
}
