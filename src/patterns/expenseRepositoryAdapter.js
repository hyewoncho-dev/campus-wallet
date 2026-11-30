/**
 * Adapter (GoF / Object Adapter)
 *
 * Target interface required by the UI: list / create / edit / delete.
 * Adaptee: the existing Firebase expenseRepository, which exposes
 * getAll / add / update / remove.
 *
 * The adapter translates both method names and Firestore-facing records
 * into a stable UI model (id, amount number, date YYYY-MM-DD, etc.).
 * The existing repository and Firestore paths/rules are not changed.
 */

function toDateKey(value) {
  if (typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)) {
    return value
  }

  // Also accept a legacy JS Date or Firestore Timestamp without importing
  // the Firebase SDK into the adapter (so it can be tested independently).
  const date = value instanceof Date
    ? value
    : (value && typeof value.toDate === 'function' ? value.toDate() : null)

  if (date instanceof Date && !Number.isNaN(date.getTime())) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  throw new Error('지출 날짜를 YYYY-MM-DD로 변환할 수 없습니다.')
}

function toAmount(value) {
  const number = Number(value)
  if (!Number.isSafeInteger(number) || number <= 0) {
    throw new Error('지출 금액은 1원 이상의 정수여야 합니다.')
  }
  return number
}

/** Target: methods usable directly by the React UI. */
export class ExpenseRepositoryAdapter {
  constructor(repository) {
    const required = ['getAll', 'add', 'update', 'remove']
    if (!repository || required.some((method) => typeof repository[method] !== 'function')) {
      throw new TypeError('기존 지출 Repository의 필수 메서드가 필요합니다.')
    }
    this.adaptee = repository
  }

  /** Convert data returned by Firestore to a stable UI record. */
  toViewModel(record) {
    if (!record || record.id === undefined || record.id === null || !String(record.id).trim()) {
      throw new Error('지출 ID가 필요합니다.')
    }
    return {
      id: String(record.id),
      amount: toAmount(record.amount),
      category: typeof record.category === 'string' && record.category.trim() ? record.category : '기타',
      description: typeof record.description === 'string' ? record.description : '',
      date: toDateKey(record.date),
    }
  }

  /** Convert a UI/form record to the exact fields stored by the existing Repository. */
  toStorageRecord(record) {
    return {
      amount: toAmount(record.amount),
      category: record.category,
      description: record.description,
      date: toDateKey(record.date),
    }
  }

  async list(userId) {
    const records = await this.adaptee.getAll(userId)
    if (!Array.isArray(records)) throw new TypeError('Repository는 지출 배열을 반환해야 합니다.')
    return records.map((record) => this.toViewModel(record))
  }

  async create(userId, record) {
    const payload = this.toStorageRecord(record)
    const id = await this.adaptee.add(userId, payload)
    return this.toViewModel({ id, ...payload })
  }

  async edit(userId, id, record) {
    const payload = this.toStorageRecord(record)
    await this.adaptee.update(userId, id, payload)
    return this.toViewModel({ id, ...payload })
  }

  async delete(userId, id) {
    await this.adaptee.remove(userId, id)
  }
}
