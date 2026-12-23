import {describe,it,expect} from 'vitest';
import {readFileSync,readdirSync} from 'node:fs';
import {currentPrivateAge} from '../src/lib/privateAge';

const sw=readFileSync('public/firebase-messaging-sw.js','utf8');
const makeSafe=()=>{const self={location:{origin:'https://gymak-eight.vercel.app'}};return new Function('self',`${sw.match(/function safePath\(p\)\{.*\}\n/)[0]}; return safePath;`)(self);};

describe('web push click path',()=>{
 const safe=makeSafe();
 it('opens same-origin relative paths',()=>{expect(safe('/food')).toBe('/food');expect(safe('/chat?id=3#x')).toBe('/chat?id=3#x');});
 it('falls back to / for anything else',()=>{
  for(const bad of [undefined,null,'',42,'food','https://evil.example/x','//evil.example','/\\evil.example','javascript:alert(1)','http://gymak-eight.vercel.app/x'])expect(safe(bad)).toBe('/');
 });
 it('stores the sanitized path on the notification and uses it on click',()=>{
  expect(sw).toContain('data:{path:safePath(payload.data?.deep_link||payload.data?.path)}');
  expect(sw).toContain('safePath(event.notification.data&&event.notification.data.path)');
 });
});

describe('android versionCode',()=>{
 const gradle=readFileSync('android/app/build.gradle','utf8');
 it('fails the build instead of falling back to 1',()=>{
  expect(gradle).toContain('GradleException');
  expect(gradle).toContain('versionCode gymakVersionCode()');
  expect(gradle).not.toMatch(/GYMAK_VERSION_CODE"\)\s*\?:\s*"1"/);
 });
 it('every workflow that runs gradle sets GYMAK_VERSION_CODE',()=>{
  const dir='.github/workflows';
  const files=readdirSync(dir,{withFileTypes:true}).filter(e=>e.isFile()&&/\.ya?ml$/.test(e.name)).map(e=>e.name);
  const read=(f)=>readFileSync(`${dir}/${f}`,'utf8');
  expect(files.filter(f=>/GYMAK_VERSION_CODE/.test(read(f))).length).toBeGreaterThan(0);
  // and nothing that runs gradle without it: gradle itself fails the build when it is missing
  for(const f of files){
   const src=read(f);
   if(/gradlew|assembleRelease|bundleRelease/.test(src))expect(src,f).toContain('GYMAK_VERSION_CODE');
  }
 });
});

describe('meal plan age read',()=>{
 it('currentPrivateAge still throws on corrupt data, and MealPlan wraps it',()=>{
  const bad={getItem:()=>'{not json'};
  expect(()=>currentPrivateAge('u1',bad)).toThrow();
  const src=readFileSync('src/pages/Food/MealPlan.jsx','utf8');
  expect(src).toContain('const safePrivateAge=id=>{try{return currentPrivateAge(id);}catch{return null;}};');
  expect(src).not.toMatch(/[^a-zA-Z]currentPrivateAge\(owner\)/);
 });
});
