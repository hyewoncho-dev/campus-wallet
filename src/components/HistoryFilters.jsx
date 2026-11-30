import { Search, RotateCcw, Download } from 'lucide-react'
import './HistoryFilters.css'

export default function HistoryFilters({
  query, onQueryChange, category, onCategoryChange, categories,
  totalCount, resultsCount, filteredTotal, onReset, onExport,
}) {
  const isFiltered = query.trim().length > 0 || category !== '전체'

  return (
    <div className="cw-history-filters">
      <div className="cw-history-filter-top">
        <label className="cw-history-search">
          <Search size={18} aria-hidden="true" />
          <span className="cw-sr-only">지출 내역 검색</span>
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="어디에 썼는지 검색해 보세요"
            aria-label="지출 내역 검색"
          />
        </label>
        <button type="button" className="cw-history-export" disabled={resultsCount === 0} onClick={onExport}>
          <Download size={16} aria-hidden="true" /> CSV 저장
        </button>
      </div>

      <div className="cw-history-categories" role="group" aria-label="카테고리별 지출 필터">
        {['전체', ...categories].map((name) => (
          <button
            type="button"
            key={name}
            className={category === name ? 'is-active' : ''}
            onClick={() => onCategoryChange(name)}
            aria-pressed={category === name}
          >{name}</button>
        ))}
      </div>

      <div className="cw-history-filter-summary" aria-live="polite">
        <span>전체 {totalCount}건 중 <strong>{resultsCount}건</strong> · 선택된 지출 합계 <strong>{Number(filteredTotal).toLocaleString('ko-KR')}원</strong></span>
        {isFiltered && <button type="button" onClick={onReset}><RotateCcw size={14} aria-hidden="true" /> 초기화</button>}
      </div>
    </div>
  )
}
