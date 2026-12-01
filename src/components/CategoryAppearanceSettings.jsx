import { useEffect, useState } from 'react'
import {
  BookOpen, BusFront, CircleCheck, Coffee, CupSoda, Gamepad2, Gift,
  GraduationCap, Heart, Palette, Pizza, RotateCcw, Shapes,
  ShoppingBag, TrainFront, Utensils, Wallet,
} from 'lucide-react'
import {
  CATEGORY_NAMES, COLOR_PRESETS, DEFAULT_CATEGORY_APPEARANCE,
  ICON_CHOICES, normalizeCategoryAppearance, resolveCategoryVisual,
} from '../utils/categoryAppearance'

export const CATEGORY_ICON_COMPONENTS = {
  utensils: Utensils,
  coffee: Coffee,
  bus: BusFront,
  shopping: ShoppingBag,
  shapes: Shapes,
  pizza: Pizza,
  drink: CupSoda,
  train: TrainFront,
  gift: Gift,
  book: BookOpen,
  heart: Heart,
  game: Gamepad2,
  school: GraduationCap,
  wallet: Wallet,
}

export default function CategoryAppearanceSettings({ preferences, onSave, loading, error }) {
  const [draft, setDraft] = useState(() => normalizeCategoryAppearance(preferences))
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    setDraft(normalizeCategoryAppearance(preferences))
  }, [preferences])

  const updateCategory = (name, key, value) => {
    setNotice('')
    setDraft((before) => {
      const existing = before[name] || DEFAULT_CATEGORY_APPEARANCE[name]
      return { ...before, [name]: { ...existing, [key]: value } }
    })
  }

  const saveSettings = async (event) => {
    event.preventDefault()
    if (saving || loading) return
    setSaving(true)
    setNotice('')
    try {
      await onSave(normalizeCategoryAppearance(draft))
      setNotice('색상과 아이콘 설정을 저장했어요! 🌷')
    } catch (reason) {
      console.error('카테고리 꾸미기 저장 실패:', reason)
      setNotice('저장에 실패했어요. Firebase 보안 규칙을 확인해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="cap-panel" aria-label="카테고리 색상과 아이콘 꾸미기">
      <header className="cap-heading">
        <span className="cap-heading-icon"><Palette size={22} /></span>
        <div>
          <h2>나만의 카테고리 꾸미기</h2>
          <p>색상과 아이콘을 골라 가계부와 소비 통계를 내 취향대로 바꿔 보세요.</p>
        </div>
      </header>
      <p className="cap-tip">카테고리 이름과 지출 금액은 변경되지 않아요. 저장하면 내역 아이콘과 통계 색상에 적용돼요.</p>
      {loading && <p className="cap-info" role="status">저장된 카테고리 설정을 불러오고 있어요...</p>}
      {error && <p className="cap-error" role="alert">{error}</p>}

      <form onSubmit={saveSettings}>
        <div className="cap-categories">
          {CATEGORY_NAMES.map((name) => {
            const appearance = resolveCategoryVisual(name, draft)
            const Icon = CATEGORY_ICON_COMPONENTS[appearance.icon]
            const current = draft[name] || DEFAULT_CATEGORY_APPEARANCE[name]
            return (
              <div className="cap-card" key={name}>
                <div className="cap-card-title">
                  <span className="cap-icon-preview" style={{ background: appearance.bg, color: appearance.color }}><Icon size={26} strokeWidth={2.1} /></span>
                  <div><strong>{name}</strong><small>미리보기 · 색상과 아이콘을 선택해 주세요</small></div>
                </div>
                <div className="cap-field-label">색상 선택</div>
                <div className="cap-color-list" role="group" aria-label={`${name} 색상 선택`}>
                  {COLOR_PRESETS.map((option) => (
                    <button type="button" key={option.id} title={option.name} aria-label={`${name} ${option.name} 색상`} aria-pressed={current.color === option.id}
                      className={`cap-color-choice ${current.color === option.id ? 'is-selected' : ''}`}
                      onClick={() => updateCategory(name, 'color', option.id)} disabled={saving || loading}>
                      <span style={{ background: option.color }} />
                      <small>{option.name}</small>
                    </button>
                  ))}
                </div>
                <div className="cap-field-label">아이콘 선택</div>
                <div className="cap-icon-list" role="group" aria-label={`${name} 아이콘 선택`}>
                  {ICON_CHOICES.map((option) => {
                    const ChoiceIcon = CATEGORY_ICON_COMPONENTS[option.id]
                    return (
                      <button type="button" key={option.id} title={option.name} aria-label={`${name} ${option.name} 아이콘`} aria-pressed={current.icon === option.id}
                        className={`cap-icon-choice ${current.icon === option.id ? 'is-selected' : ''}`}
                        onClick={() => updateCategory(name, 'icon', option.id)} disabled={saving || loading}>
                        <ChoiceIcon size={20} /> <small>{option.name}</small>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
        <div className="cap-footer">
          <button type="button" className="cap-reset" onClick={() => { setDraft({}); setNotice('기본값으로 변경했어요. 저장 버튼을 눌러 적용해 주세요.') }} disabled={saving || loading}>
            <RotateCcw size={17} /> 기본 디자인으로 되돌리기
          </button>
          <button type="submit" className="cap-save" disabled={saving || loading}>
            {saving ? '저장 중...' : <><CircleCheck size={18} /> 색상·아이콘 저장하기</>}
          </button>
        </div>
        {notice && <p className={notice.includes('실패') ? 'cap-error' : 'cap-notice'} role="status">{notice}</p>}
      </form>
    </section>
  )
}
