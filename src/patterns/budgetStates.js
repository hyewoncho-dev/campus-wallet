import { appConfigManager } from './appConfigManager.js'

const WARNING_PERCENT = appConfigManager.getWarningThreshold() * 100
const LIMIT_PERCENT = appConfigManager.getLimitThreshold() * 100

/**
 * State 패턴: 예산 사용률에 따라 '안정 → 주의 → 한도 도달' 상태를 전환한다.
 * App.jsx는 임계값 판단을 직접 하지 않고 Context에 위임한다.
 */
class HealthyState {
  name = 'good'

  transition(percent) {
    if (percent >= LIMIT_PERCENT) return new ExceededState()
    if (percent >= WARNING_PERCENT) return new WarningState()
    return this
  }

  getMessage() {
    return '좋은 소비 습관이에요!'
  }

  getAdvice() {
    return '현재 예산에 여유가 있어요. 지금의 소비 습관을 유지해 보세요.'
  }
}

class WarningState {
  name = 'warning'

  transition(percent) {
    if (percent >= LIMIT_PERCENT) return new ExceededState()
    if (percent < WARNING_PERCENT) return new HealthyState()
    return this
  }

  getMessage() {
    return '예산의 70% 이상을 사용했어요'
  }

  getAdvice() {
    return '남은 예산을 확인하고 꼭 필요한 지출부터 계획해 보세요.'
  }
}

class ExceededState {
  name = 'over'

  transition(percent) {
    if (percent < WARNING_PERCENT) return new HealthyState()
    if (percent < LIMIT_PERCENT) return new WarningState()
    return this
  }

  getMessage() {
    return '월 예산 한도에 도달했어요!'
  }

  getAdvice() {
    return '예산을 모두 사용했거나 초과했어요. 추가 지출에 주의해 주세요.'
  }
}

export class BudgetStateContext {
  constructor() {
    this.state = new HealthyState()
  }

  setUsage(percent) {
    this.state = this.state.transition(percent)
    return {
      status: this.state.name,
      title: this.state.getMessage(),
      advice: this.state.getAdvice(),
    }
  }
}
