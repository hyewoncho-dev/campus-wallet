/**
 * GoF Command pattern (Behavioral)
 *
 * Each user action becomes a command object. The Invoker executes it using
 * WalletFacade (Receiver), without knowing which Firestore operation is needed.
 * State changes in React happen only after the command resolves successfully.
 * No undo functionality is claimed: Firestore persistence requires separate
 * compensating operations for safe undo.
 */

/** Abstract Command */
export class WalletCommand {
  async execute(_receiver) {
    throw new Error('구체 명령 클래스에서 execute()를 구현해야 합니다.')
  }
}

function requireText(value, name) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TypeError(`${name}은(는) 비어 있을 수 없습니다.`)
  }
  return value
}

/** Concrete Command: create an expense via WalletFacade. */
export class AddExpenseCommand extends WalletCommand {
  constructor({ userId, input } = {}) {
    super()
    this.userId = requireText(userId, '사용자 ID')
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new TypeError('지출 입력 객체가 필요합니다.')
    }
    // Snapshot the form state; later UI edits cannot change a queued command.
    this.input = Object.freeze({ ...input })
    Object.freeze(this)
  }

  async execute(receiver) {
    return receiver.saveExpense(this.userId, this.input)
  }
}

/** Concrete Command: edit one existing expense via WalletFacade. */
export class EditExpenseCommand extends WalletCommand {
  constructor({ userId, expenseId, input } = {}) {
    super()
    this.userId = requireText(userId, '사용자 ID')
    this.expenseId = requireText(expenseId, '지출 ID')
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new TypeError('지출 입력 객체가 필요합니다.')
    }
    this.input = Object.freeze({ ...input })
    Object.freeze(this)
  }

  async execute(receiver) {
    return receiver.saveExpense(this.userId, this.input, this.expenseId)
  }
}

/** Concrete Command: remove one expense via WalletFacade. */
export class DeleteExpenseCommand extends WalletCommand {
  constructor({ userId, expenseId } = {}) {
    super()
    this.userId = requireText(userId, '사용자 ID')
    this.expenseId = requireText(expenseId, '지출 ID')
    Object.freeze(this)
  }

  async execute(receiver) {
    return receiver.removeExpense(this.userId, this.expenseId)
  }
}

/** Concrete Command: save monthly budget via WalletFacade. */
export class SaveBudgetCommand extends WalletCommand {
  constructor({ userId, monthKey, amount } = {}) {
    super()
    this.userId = requireText(userId, '사용자 ID')
    this.monthKey = requireText(monthKey, '예산 월')
    this.amount = amount
    Object.freeze(this)
  }

  async execute(receiver) {
    return receiver.saveBudget(this.userId, this.monthKey, this.amount)
  }
}

/** Invoker: single entry point for executing user action commands. */
export class WalletCommandInvoker {
  constructor(receiver) {
    const requiredMethods = ['saveExpense', 'removeExpense', 'saveBudget']
    if (!receiver || requiredMethods.some((name) => typeof receiver[name] !== 'function')) {
      throw new TypeError('Command 실행에 WalletFacade의 필수 기능이 필요합니다.')
    }
    this.receiver = receiver
  }

  async execute(command) {
    if (!(command instanceof WalletCommand)) {
      throw new TypeError('WalletCommand 인스턴스만 실행할 수 있습니다.')
    }
    return command.execute(this.receiver)
  }
}
