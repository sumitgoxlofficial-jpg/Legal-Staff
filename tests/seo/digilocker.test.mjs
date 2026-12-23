import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const source = readFileSync('supabase/functions/digilocker/index.ts','utf8');
const logic = source.split('// logic:start\n')[1].split('// logic:end')[0];
const { nameMatch, identityFrom } = await import('data:text/javascript,' + encodeURIComponent(stripTypeScriptTypes(logic)));

test('require complete matching names including non-Latin scripts', () => {
  assert.ok(nameMatch('TEST  ALPHA', 'test alpha'));
  assert.ok(nameMatch('परीक्षण', 'परीक्षण'));
  for (const candidate of ['Test', 'T Alpha', 'Test Alpha Two', '', '  '])
    assert.equal(nameMatch(candidate, 'Test Alpha'), false);
});

test('ignore unvalidated claims and unrelated identity fields', () => {
  const id_token = 'header.' + Buffer.from(JSON.stringify({name:'test', sub:'untrusted'})).toString('base64url') + '.signature';
  assert.deepEqual(identityFrom({id_token}), {name:'', sub:''});
  assert.deepEqual(identityFrom({name:'test', digilockerid:'fixture', extra:'private'}), {name:'test', sub:'fixture'});
});
