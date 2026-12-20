import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { policyLinks } from '../src/lib/policies.ts';

test('가입과 푸터의 두 정책이 서로 다른 실제 PDF를 가리킨다', () => {
  const links = new Set(Object.values(policyLinks));
  assert.equal(links.size, 2);
  for (const path of links) {
    const pdf = readFileSync(new URL('../public' + path, import.meta.url));
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
    assert.match(pdf.subarray(-100).toString(), /%%EOF/);
  }
});
