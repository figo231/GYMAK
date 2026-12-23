import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {EN} from '../src/lib/i18n/en';
import {EN_EXTRA} from '../src/lib/i18n/enExtra';

// The answer engine builds whole replies from inline Arabic strings, so it was
// left out of the two coverage scans and twenty of its answers stayed Arabic on
// an English account. This scans it the same way those scans scan the rest.
const src = readFileSync('src/pages/AiCoach/answerEngine.js','utf8');
function arabicKeys(){
  const out=new Set();
  for(const m of src.matchAll(/\btx\(\s*"((?:[^"\\\n]|\\.)*)"\s*\)/g))out.add(JSON.parse('"'+m[1]+'"'));
  for(const m of src.matchAll(/\btxf\(\s*"((?:[^"\\\n]|\\.)*)"/g))out.add(JSON.parse('"'+m[1]+'"'));
  for(const m of src.matchAll(/\btxf\(\s*`((?:[^`\\]|\\.)*)`/g))out.add(m[1].replace(/\\`/g,'`').replace(/\\"/g,'"'));
  return [...out].filter(k=>/[\u0600-\u06FF]/.test(k));
}
describe('English coverage of the AI coach answers',()=>{
 it('finds the strings at all',()=>{expect(arabicKeys().length).toBeGreaterThan(30);});
 it('every Arabic string the answer engine can show has an English entry',()=>{
  expect(arabicKeys().filter(k=>!EN[k]&&!EN_EXTRA[k])).toEqual([]);
 });
 it('the connector before a secondary muscle is translated, not concatenated raw',()=>{
  expect(src).not.toContain('" ومعاه " +');
  expect(EN[' ومعاه ']||EN_EXTRA[' ومعاه ']).toBeTruthy();
 });
});
