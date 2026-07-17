const test = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword } = require('../auth');

test('hashPassword creates a secure hash and verifyPassword matches it', async () => {
  const password = 'strongPassword123';
  const hash = await hashPassword(password);

  assert.notEqual(hash, password);
  assert.match(hash, /\$2[aby]\$/);
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword('wrongPassword', hash), false);
});
