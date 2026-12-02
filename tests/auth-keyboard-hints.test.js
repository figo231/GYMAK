import {it,expect} from 'vitest';import {readFileSync} from 'node:fs';
const f=p=>readFileSync(p,'utf8');
it('auth inputs show the right keyboard action key',()=>{
 expect(f('src/pages/Auth/AuthShell.jsx')).toMatch(/enterKeyHint="next"\s*\{\.\.\.extra\}/);
 expect(f('src/pages/Auth/Login.jsx')).toMatch(/current-password" enterKeyHint="go"/);
 expect(f('src/pages/Auth/Register.jsx')).toMatch(/new-password" enterKeyHint="go"/);
 expect(f('src/pages/Auth/ResetPassword.jsx')).toMatch(/new-password" enterKeyHint="go"/);
 expect(f('src/pages/Auth/ForgotPassword.jsx')).toMatch(/enterKeyHint="send"/);
});
