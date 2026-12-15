// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import assert from 'node:assert/strict'
import test from 'node:test'

const origin = new URL(process.env.APP_URL || 'http://127.0.0.1:4175').origin

test('Регистрация с Origin страницы проходит через прокси до проверки полей', async () => {
  // An empty request checks routing without creating an account.
  const response = await fetch(origin + '/api/v1/auth/register', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: '{}',
  })
  assert.equal(response.status, 400)
  const { fieldErrors } = await response.json()
  assert.ok(fieldErrors.email)
  assert.ok(fieldErrors.password)
})
