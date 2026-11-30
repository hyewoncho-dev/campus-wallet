/** Real subsystem composition used by the React screen (Facade wiring). */
import { expenseRepository } from '../repositories/expenseRepository'
import { budgetRepository } from '../repositories/budgetRepository'
import { ExpenseRepositoryAdapter } from '../patterns/expenseRepositoryAdapter'
import { createExpenseRecord } from '../patterns/expenseFactory'
import { WalletFacade } from '../patterns/walletFacade'

export const walletService = new WalletFacade({
  expenseAdapter: new ExpenseRepositoryAdapter(expenseRepository),
  budgetRepository,
  createExpenseRecord,
})
