import { BarChart3, CircleCheck, ReceiptText, Tags, TrendingUp } from 'lucide-react'
import './SpendingInsights.css'

export default function SpendingInsights({ insight, formatWon }) {
  return (
    <section className="cw-panel cw-insights" aria-label="이번 달 소비 분석">
      <div className="cw-insights-heading">
        <div><span className="cw-eyebrow">PERSONAL SPENDING INSIGHTS</span><h3>이번 달 소비 인사이트</h3>
          <p>기록한 지출을 기준으로 소비 습관을 살펴봐요.</p></div>
        <span className="cw-insights-heading-icon" aria-hidden="true"><BarChart3 size={22}/></span>
      </div>
      {insight.empty ? (
        <div className="cw-insights-empty"><span aria-hidden="true">🌱</span>
          <strong>아직 분석할 지출이 없어요</strong>
          <p>이번 달 지출을 하나 추가하면 카테고리 분석이 나타나요.</p>
        </div>
      ) : (
        <>
          <div className="cw-insights-cards">
            <div className="cw-insights-stat"><span><Tags size={16}/> 가장 많이 쓴 카테고리</span>
              <strong>{insight.topCategory.category}</strong>
              <small>{formatWon(insight.topCategory.amount)} · 전체의 {insight.topCategory.share}%</small></div>
            <div className="cw-insights-stat"><span><ReceiptText size={16}/> 건당 평균 지출</span>
              <strong>{formatWon(insight.averageAmount)}</strong>
              <small>총 {insight.count}건의 지출 기준</small></div>
            <div className="cw-insights-stat"><span><TrendingUp size={16}/> 가장 큰 지출 1건</span>
              <strong>{formatWon(insight.largest.amount)}</strong>
              <small title={insight.largest.description}>{insight.largest.description} · {insight.largest.date}</small></div>
          </div>
          <div className="cw-insights-category-section">
            <div className="cw-insights-section-title"><strong>카테고리별 지출 비중</strong><small>이번 달 총 {formatWon(insight.spent)}</small></div>
            <div className="cw-insights-bars">
              {insight.categories.map(({ category, amount, share }) => (
                <div className="cw-insights-bar-row" key={category}>
                  <span>{category}</span><div className="cw-insights-bar-track" aria-hidden="true"><div style={{ width: `${amount / insight.spent * 100}%` }}/></div>
                  <strong>{share}%</strong>
                  <span className="cw-insights-bar-value">{formatWon(amount)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="cw-insights-tip" role="status"><CircleCheck size={19} aria-hidden="true"/><span>{insight.tip}</span></div>
        </>
      )}
    </section>
  )
}
