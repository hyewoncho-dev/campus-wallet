/**
 * Facade (GoF / Structural)
 *
 * Gives the React UI one simple interface for actions that would otherwise
 * require knowing the Factory Method, Adapter and two Firebase repositories.
 *
 * This class has no Firebase imports: dependencies are injected for tests.
 */
export class WalletFacade {
  constructor({ expenseAdapter, budgetRepository, createExpenseRecord } = {}) {
    const expenseMethods = ['list', 'create', 'edit', 'delete']
    const budgetMethods = ['getAll', 'save']
    if (!expenseAdapter || expenseMethods.some((name) => typeof expenseAdapter[name] !== 'function')) {
      throw new TypeError('Facade에 지출 Adapter의 필수 기능이 필요합니다.')
    }
    if (!budgetRepository || budgetMethods.some((name) => typeof budgetRepository[name] !== 'function')) {
      throw new TypeError('Facade에 예산 Repository의 필수 기능이 필요합니다.')
    }
    if (typeof createExpenseRecord !== 'function') {
      throw new TypeError('Facade에 Factory Method 생성 함수가 필요합니다.')
    }
    this.expenseAdapter = expenseAdapter
    this.budgetRepository = budgetRepository
    this.createExpenseRecord = createExpenseRecord
  }

  /** Load two independent Firestore collections using one UI operation. */
  async loadWallet(userId) {
    const [expenses, budgets] = await Promise.all([
      this.expenseAdapter.list(userId),
      this.budgetRepository.getAll(userId),
    ])
    return { expenses, budgets }
  }

  /** The UI does not need to know the Factory Method or Adapter separately. */
  async saveExpense(userId, values, editingId = null) {
    const record = this.createExpenseRecord(values)
    if (editingId !== null && editingId !== undefined) {
      return this.expenseAdapter.edit(userId, editingId, record)
    }
    return this.expenseAdapter.create(userId, record)
  }

  async removeExpense(userId, expenseId) {
    return this.expenseAdapter.delete(userId, expenseId)
  }

  async saveBudget(userId, monthKey, amount) {
    return this.budgetRepository.save(userId, monthKey, amount)
  }
}
