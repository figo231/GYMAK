// @vitest-environment jsdom
import {describe,it,expect,vi} from 'vitest';
import {createElement as h} from 'react';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {MemoryRouter,Routes,Route,useNavigate} from 'react-router-dom';
import RouteEffects from '../src/components/RouteEffects';
import {titleForPath,ownsTitle,ROUTE_TITLE_KEYS} from '../src/lib/routeTitles';
import {EN} from '../src/lib/i18n/en';import {EN_EXTRA} from '../src/lib/i18n/enExtra';
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
describe('route titles',()=>{
 it('known paths get a title, unknown get the app name, trailing slash ok',()=>{expect(titleForPath('/history')).toBe('تقدّمي — GYMAK');expect(titleForPath('/history/')).toBe('تقدّمي — GYMAK');expect(titleForPath('/nope')).toBe('GYMAK');expect(titleForPath('/')).toContain('GYMAK');});
 it('exercise pages keep their own title',()=>{expect(ownsTitle('/exercise/abc')).toBe(true);expect(ownsTitle('/exercises')).toBe(false);});
 it('every title has English',()=>{for(const k of ROUTE_TITLE_KEYS)expect(EN[k]||EN_EXTRA[k],k).toBeTruthy();});
});
describe('RouteEffects',()=>{
 it('sets the title and scrolls to top on a new page, not on back',async()=>{
  const sc=vi.fn();window.scrollTo=sc;let nav;
  function Nav(){nav=useNavigate();return null;}
  const el=document.createElement('div');const root=createRoot(el);
  await act(async()=>{root.render(h(MemoryRouter,{initialEntries:['/']},h(Nav),h(RouteEffects),h(Routes,null,h(Route,{path:'*',element:null}))));});
  expect(document.title).toContain('GYMAK');
  sc.mockClear();
  await act(async()=>{nav('/food');});
  expect(document.title).toBe('الأكل — GYMAK');expect(sc).toHaveBeenCalledWith(0,0);
  sc.mockClear();
  await act(async()=>{nav(-1);});
  expect(sc).not.toHaveBeenCalled();expect(document.title).toContain('GYMAK');
  document.title='custom';await act(async()=>{nav('/exercise/x');});expect(document.title).toBe('custom');
  await act(async()=>{root.unmount();});
 });
});
