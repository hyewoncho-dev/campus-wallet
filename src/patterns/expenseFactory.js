/**
 * Factory Method (GoF): 생성자가 아니라 Creator 하위 클래스의
 * createExpense() 메서드가 구체 지출 객체 생성을 결정한다.
 *
 * 화면은 createExpenseRecord()만 호출하므로 어떤 지출 클래스를
 * 생성하는지 직접 알 필요가 없다.
 */

export class ExpenseRecord {
  constructor({ amount, description, date }) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new Error('지출 금액은 1원 이상의 정수여야 합니다.')
    }
    if (typeof description !== 'string' || !description.trim()) {
      throw new Error('지출 내용이 필요합니다.')
    }
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error('날짜는 YYYY-MM-DD 형식이어야 합니다.')
    }
    this.amount = amount
    this.description = description.trim()
    this.date = date
  }

  get category() {
    throw new Error('구체 지출 클래스에서 category를 구현하세요.')
  }

  // Firestore Repository가 사용하는 형식과 동일하게 유지한다.
  toFirestore() {
    return {
      amount: this.amount,
      category: this.category,
      description: this.description,
      date: this.date,
    }
  }
}

// Concrete Products: 카테고리별 고유한 지출 타입
export class FoodExpense extends ExpenseRecord {
  get category() { return '식비' }
}
export class CafeExpense extends ExpenseRecord {
  get category() { return '카페' }
}
export class TransportExpense extends ExpenseRecord {
  get category() { return '교통' }
}
export class ShoppingExpense extends ExpenseRecord {
  get category() { return '쇼핑' }
}
export class OtherExpense extends ExpenseRecord {
  get category() { return '기타' }
}

// Creator: 생성 알고리즘을 하위 클래스가 결정하도록 강제한다.
export class ExpenseCreator {
  createExpense(_input) {
    throw new Error('하위 Creator에서 createExpense를 구현하세요.')
  }
}

// Concrete Creators: 각 클래스가 해당 Concrete Product를 생성
export class FoodExpenseCreator extends ExpenseCreator {
  createExpense(input) { return new FoodExpense(input) }
}
export class CafeExpenseCreator extends ExpenseCreator {
  createExpense(input) { return new CafeExpense(input) }
}
export class TransportExpenseCreator extends ExpenseCreator {
  createExpense(input) { return new TransportExpense(input) }
}
export class ShoppingExpenseCreator extends ExpenseCreator {
  createExpense(input) { return new ShoppingExpense(input) }
}
export class OtherExpenseCreator extends ExpenseCreator {
  createExpense(input) { return new OtherExpense(input) }
}

const creators = Object.freeze({
  식비: new FoodExpenseCreator(),
  카페: new CafeExpenseCreator(),
  교통: new TransportExpenseCreator(),
  쇼핑: new ShoppingExpenseCreator(),
  기타: new OtherExpenseCreator(),
})

export function getExpenseCreator(category) {
  if (!Object.prototype.hasOwnProperty.call(creators, category)) {
    throw new Error(`지원하지 않는 지출 카테고리입니다: ${String(category)}`)
  }
  return creators[category]
}

// App.jsx에서 사용하는 간단한 인터페이스
export function createExpenseRecord({ category, amount, description, date }) {
  const creator = getExpenseCreator(category)
  const expense = creator.createExpense({ amount, description, date })
  return expense.toFirestore()
}
