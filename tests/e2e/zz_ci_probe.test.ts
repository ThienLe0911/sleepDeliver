import { expect, test } from '@playwright/test';

// Tạm thời (F19-TC-06): cố ý đỏ để quan sát CI thất bại; sẽ bị hoàn lại ngay.
test('F19-TC-06 thất bại có chủ đích', () => {
  expect(1).toBe(2);
});
