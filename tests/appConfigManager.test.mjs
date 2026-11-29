import test from "node:test";
import assert from "node:assert/strict";

import {
  AppConfigManager,
  appConfigManager,
} from "../src/patterns/appConfigManager.js";

// 테스트 1: 여러 번 호출해도 같은 객체인지 확인
test("Singleton은 동일한 인스턴스를 반환한다", () => {
  const a = AppConfigManager.getInstance();
  const b = AppConfigManager.getInstance();

  assert.strictEqual(a, b);
  assert.strictEqual(a, appConfigManager);
});

// 테스트 2: 직접 객체 생성을 막는지 확인
test("직접 생성하면 오류가 발생한다", () => {
  assert.throws(() => {
    new AppConfigManager();
  });
});

// 테스트 3: 공통 설정값 확인
test("기본 예산과 알림 기준이 올바르다", () => {
  const config = AppConfigManager.getInstance();

  assert.equal(config.getDefaultBudget(), 300000);
  assert.equal(config.getWarningThreshold(), 0.7);
  assert.equal(config.getLimitThreshold(), 1.0);
});

// 테스트 4: 원화 표시 확인
test("금액을 원화로 표시한다", () => {
  const config = AppConfigManager.getInstance();

  assert.equal(config.formatWon(10000), "10,000원");
});

// 테스트 5: 설정 객체 변경 방지 확인
test("설정 객체는 동결되어 있다", () => {
  const config = AppConfigManager.getInstance();

  assert.equal(Object.isFrozen(config), true);
});
