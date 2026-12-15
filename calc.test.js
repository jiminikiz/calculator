import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initial, press, recallExpr } from './calc.js';

const run = (keys, s = initial()) => keys.reduce(press, s);

test('precedence', () => {
  assert.equal(run([...'2+3*4', '=']).entry, '14');
});

test('result becomes the next entry', () => {
  const s = run([...'4263.03-50=', '-', '1', '3', '=']);
  assert.equal(s.entry, '4200.03');
  assert.equal(s.lastExpr, '4213.03 − 13');
});

test('a digit after = starts over', () => {
  assert.equal(run([...'2+2=', '7']).entry, '7');
});

test('float noise is tidied', () => {
  assert.equal(run([...'0.1+0.2=']).entry, '0.3');
});

test('operator replaces operator', () => {
  assert.equal(run([...'5+*2=']).entry, '10');
});

test('leading minus', () => {
  assert.equal(run([...'-5+2=']).entry, '-3');
});

test('percent', () => {
  assert.equal(run([...'200*5%=']).entry, '10');
});

test('divide by zero is an error, not a history entry', () => {
  const s = run([...'1/0=']);
  assert.equal(s.error, true);
  assert.equal(s.history.length, 0);
});

test('back steps into the previous number', () => {
  const s = run([...'12+', 'back', 'back']);
  assert.equal(s.entry, '1');
});

test('history newest first', () => {
  const s = run([...'1+1=', ...'*3=']);
  assert.deepEqual(s.history.map((h) => h.result), ['6', '2']);
});

test('minus after an operator makes the next number negative', () => {
  assert.equal(run([...'-5*-3=']).entry, '15');
  assert.equal(run([...'-6/-3=']).entry, '2');
  assert.equal(run([...'2*-3=']).entry, '-6');
  assert.equal(run([...'5--3=']).entry, '8');
  assert.equal(run([...'5+-3=']).entry, '2');
});

test('operator after a lone minus replaces the operator', () => {
  const s = run([...'5*-+2=']);
  assert.equal(s.lastExpr, '5 + 2');
  assert.equal(s.entry, '7');
});

test('± flips the sign of the entry', () => {
  assert.equal(run(['5', 'neg']).entry, '-5');
  assert.equal(run(['5', 'neg', 'neg']).entry, '5');
  assert.equal(run([...'5*3', 'neg', '=']).entry, '-15');
  assert.equal(run([...'5*', 'neg', '3', '=']).entry, '-15');
});

test('± on a result keeps it as the result', () => {
  const s = run([...'2+3=', 'neg', '*', '2', '=']);
  assert.equal(s.entry, '-10');
});

test('typing after an error clears it', () => {
  const s = run([...'1/0=', '5']);
  assert.equal(s.error, false);
  assert.equal(s.entry, '5');
});

test('a history expression loads back for editing', () => {
  const done = run([...'-5*-3+200*5%=']);
  const s = recallExpr(done, done.history[0].expr);
  assert.deepEqual(s.tokens, ['-5', '*', '-3', '+', '200', '*']);
  assert.equal(s.entry, '5%');
  assert.equal(s.evaluated, false);
  assert.equal(run(['back', 'back', '2', '='], s).entry, '415');
});
