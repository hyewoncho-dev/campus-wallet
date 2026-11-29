import { BudgetStateContext } from './budgetStates.js'

/**
 * Observer 패턴의 Subject: 소비 상태 변경을 모든 구독자에게 알린다.
 * 등록/해제/통지는 12주차 강의자료의 구조를 따른다.
 */
export class BudgetMonitor {
  constructor() {
    this.observers = new Set()
    this.stateContext = new BudgetStateContext()
    this.snapshot = null
  }

  register(observer) {
    if (!observer || typeof observer.update !== 'function') {
      throw new TypeError('Observer에는 update(snapshot) 메서드가 필요합니다.')
    }
    this.observers.add(observer)
    // 늦게 구독한 화면도 현재 예산 상태를 즉시 확인할 수 있다.
    if (this.snapshot) observer.update(this.snapshot)
  }

  unregister(observer) {
    this.observers.delete(observer)
  }

  notify() {
    // 알림 중에 구독자가 해제되어도 현재 통지 대상은 유지한다.
    for (const observer of [...this.observers]) {
      observer.update(this.snapshot)
    }
  }

  setBudget({ month, budget, spent }) {
    const percent = budget > 0 ? Math.round((spent / budget) * 100) : 0
    const status = this.stateContext.setUsage(percent)
    const next = { month, budget, spent, percent, ...status }

    if (this.snapshot && this.snapshot.month === next.month &&
      this.snapshot.budget === next.budget &&
      this.snapshot.spent === next.spent) return

    this.snapshot = next
    this.notify()
  }
}

/** 서로 다른 화면 요소가 같은 상태 변경을 각자의 방식으로 처리한다. */
export class BudgetStatusObserver {
  constructor(onChange) {
    this.onChange = onChange
  }

  update(snapshot) {
    this.onChange({ status: snapshot.status, title: snapshot.title, percent: snapshot.percent })
  }
}

export class BudgetAdviceObserver {
  constructor(onChange) {
    this.onChange = onChange
  }

  update(snapshot) {
    this.onChange(snapshot.advice)
  }
}
