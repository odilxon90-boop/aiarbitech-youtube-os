import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { App } from '../app/App';
import { isPublicRoute, workspaceHref } from '../public-site/PublicSite';

afterEach(()=>vi.unstubAllGlobals());
describe('Creator AI public reconstruction', ()=>{
  it.each([['/','home'],['/welcome','home'],['/youtube-os/welcome','home'],['/login','login'],['/youtube-os/login','login'],['/register','register'],['/signup','register'],['/forgot-password','reset'],['/web-services','services']])('maps %s to %s',(url,route)=>expect(isPublicRoute(url!)).toBe(route));
  it('preserves the established workspace paths',()=>{
    expect(isPublicRoute('/youtube-os/')).toBeUndefined();
    expect(isPublicRoute('/youtube-os/creator')).toBeUndefined();
    expect(workspaceHref('workflow')).toBe('/youtube-os/workflow');
  });
  it('handles static hosting trailing slashes on workspace routes',()=>{
    vi.stubGlobal('window',{location:{pathname:'/youtube-os/creator/'},localStorage:{getItem:()=>null}});
    expect(renderToStaticMarkup(<App/>)).toContain('Creator Dashboard');
  });
  it.each([['/','Creator AI'],['/login','authentication is not connected'],['/register','Create your account'],['/forgot-password','Reset password']])('renders %s with %s',(pathname,content)=>{
    vi.stubGlobal('window',{location:{pathname},localStorage:{getItem:()=>null}});
    const html=renderToStaticMarkup(<App/>);
    expect(html).toContain(content!);
    if(pathname!=='/') expect(html).toContain('disabled');
  });
});
