import {describe,it,expect,beforeEach} from 'vitest';
import {readFileSync} from 'node:fs';

const txSrc = readFileSync('src/lib/i18n/tx.js','utf8');
const mainSrc = readFileSync('src/main.jsx','utf8');
const programsSrc = readFileSync('src/pages/Programs/Programs.jsx','utf8');

describe('the English dictionary is loaded on demand',()=>{
 it('tx.js pulls the dictionaries with import(), not a static import',()=>{
  expect(txSrc).not.toMatch(/import\s*\{\s*EN\s*\}/);
  expect(txSrc).not.toMatch(/import\s*\{\s*EN_EXTRA\s*\}/);
  expect(txSrc).toMatch(/import\("\.\/en"\)/);
  expect(txSrc).toMatch(/import\("\.\/enExtra"\)/);
 });
 it('no other module keeps the dictionary in the first bundle',()=>{
  expect(programsSrc).not.toMatch(/i18n\/en"/);
  expect(programsSrc).not.toMatch(/i18n\/enExtra"/);
 });
 it('main.jsx loads it before the first render',()=>{
  expect(mainSrc).toMatch(/loadDict\(\)/);
  expect(mainSrc).toMatch(/dictReady/);
 });
});

describe('tx() before and after the dictionary lands',()=>{
 beforeEach(()=>{localStorage.setItem('gymak_state_v1',JSON.stringify({settings:{lang:'en'}}));});
 it('keeps the Arabic source until loaded, then translates',async()=>{
  const {tx,loadDict,dictLoaded,makeT}=await import('../src/lib/i18n/tx');
  expect(dictLoaded()).toBe(false);
  expect(tx('اقفل')).toBe('اقفل');
  await loadDict();
  expect(dictLoaded()).toBe(true);
  expect(tx('اقفل')).toBe('Close');
  expect(makeT('en')('اقفل')).toBe('Close');
  expect(makeT('ar')('اقفل')).toBe('اقفل');
 });
 it('loadDict() does nothing for an Arabic account',async()=>{
  localStorage.setItem('gymak_state_v1',JSON.stringify({settings:{lang:'ar'}}));
  const {loadDict,dictLoaded,tx}=await import('../src/lib/i18n/tx');
  expect(await loadDict()).toBe(null);
  expect(dictLoaded()).toBe(false);
  expect(tx('اقفل')).toBe('اقفل');
 });
});
