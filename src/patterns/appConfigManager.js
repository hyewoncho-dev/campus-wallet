/**
 * Singleton Pattern
 * Campus Wallet의 공통 설정을 하나의 객체로 관리한다.
 */

// 외부에서 직접 객체를 만들지 못하도록 사용하는 값
const creationToken = Symbol("AppConfigManager");

export class AppConfigManager {
  static #instance = null;

  constructor(token) {
    // 직접 new AppConfigManager() 호출 금지
    if (token !== creationToken) {
      throw new Error("getInstance()를 사용해서 객체를 가져오세요.");
    }

    // Campus Wallet 공통 설정
    this.defaultBudget = 300000;
    this.warningThreshold = 0.7;
    this.limitThreshold = 1.0;

    // 설정값 변경 방지
    Object.freeze(this);
  }

  // 프로그램에서 하나의 인스턴스만 사용
  static getInstance() {
    if (AppConfigManager.#instance === null) {
      AppConfigManager.#instance = new AppConfigManager(creationToken);
    }

    return AppConfigManager.#instance;
  }

  // 기본 월 예산
  getDefaultBudget() {
    return this.defaultBudget;
  }

  // 주의 알림 기준: 70%
  getWarningThreshold() {
    return this.warningThreshold;
  }

  // 한도 도달 기준: 100%
  getLimitThreshold() {
    return this.limitThreshold;
  }

  // 금액을 원화로 표시
  formatWon(amount) {
    return `${Number(amount).toLocaleString("ko-KR")}원`;
  }
}

// 여러 파일에서 공유할 단일 설정 객체
export const appConfigManager = AppConfigManager.getInstance();
