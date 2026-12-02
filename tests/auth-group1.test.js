import {beforeEach,it,expect} from 'vitest';
import {validAge,validSignupAge,MIN_SIGNUP_AGE} from '../src/lib/privateAge';
import {markTermsPending,termsPendingFor,clearTermsPending} from '../src/lib/termsPending';
import {translateAuthError} from '../src/lib/authErrors';
beforeEach(()=>localStorage.clear());
it('minimum signup age is 13 but stored ages 1-120 stay readable',()=>{
  expect(MIN_SIGNUP_AGE).toBe(13);
  expect(validSignupAge(12)).toBe(false);expect(validSignupAge(13)).toBe(true);expect(validSignupAge(120)).toBe(true);expect(validSignupAge(121)).toBe(false);
  expect(validAge(10)).toBe(true);
});
it('terms-pending flag is per email and clears',()=>{
  markTermsPending(' A@B.com ');
  expect(termsPendingFor('a@b.com')).toBe(true);expect(termsPendingFor('other@b.com')).toBe(false);
  clearTermsPending();expect(termsPendingFor('a@b.com')).toBe(false);
});
it('user-not-found no longer reveals that the account is missing',()=>{
  expect(translateAuthError({message:'User not found'})).not.toMatch(/مش مسجل/);
});
