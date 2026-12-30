import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FormEvent, ReactNode } from 'react';
import { capabilities, faqs, languages, modules, packages, stacks, steps, translation, type Locale } from './content';
import { previewIdentity } from '../services/global-api/auth';
import './public-site.css';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const publicHref = (route: string) => route === 'home' ? (base ? base + '/welcome' : '/') : `${base}/${route}`;
export const workspaceHref = (route = 'creator') => `/youtube-os/${route}`;
export function isPublicRoute(pathname: string) {
  const path = pathname.replace(/^\/youtube-os(?=\/|$)/, '').replace(/\/$/, '') || '/';
  if (pathname === '/') return 'home';
  return ({ '/welcome':'home','/login':'login','/register':'register','/signup':'register','/forgot-password':'reset','/web-services':'services' } as Record<string,string>)[path];
}
function useLocale() {
  const [locale, setLocale] = useState<Locale>(() => {
    if (typeof window === 'undefined') return 'en';
    try { const v = window.localStorage?.getItem('creator-public-locale'); return v === 'uz' || v === 'ru' ? v : 'en'; } catch { return 'en'; }
  });
  const choose = (value: Locale) => { setLocale(value); try { window.localStorage?.setItem('creator-public-locale',value); } catch {} };
  return { locale, choose, t:(value:string) => translation[locale][value] ?? value };
}
function Brand({auth=false}:{auth?:boolean}) {
  return <a className={auth?'cp-auth-brand':'cp-brand'} href={publicHref('home')}><span className="cp-logo" aria-hidden="true">{auth?'▣':'▶'}</span><span>{auth?'AI YouTuber':'Creator AI'}</span></a>;
}
function Language({locale,choose}:{locale:Locale;choose:(l:Locale)=>void}) {
  return <label className="cp-language" data-locale={locale}><span aria-hidden="true">◎</span><select aria-label="Language" value={locale} onChange={e=>choose(e.target.value as Locale)}>{languages.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>;
}
function Dialog({title,children,close}:{title:string;children:ReactNode;close:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{ref.current?.showModal();return()=>ref.current?.close()},[]);
  return <dialog ref={ref} className="cp-dialog" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}><div className="cp-dialog-inner"><button className="cp-close" onClick={close} aria-label="Close">×</button><h2>{title}</h2>{children}</div></dialog>;
}
const phrases=['Ideas and content plan','Video creation','Content review','Publishing and analytics','One workspace'];
const nav=[['Home','home'],['Features','features'],['How it works','how'],['Pricing','pricing'],['Terms','terms'],['Contact','contact']] as const;

export function PublicSite({route}:{route:string}) {
  const {locale,choose,t}=useLocale();
  const [dark,setDark]=useState(false);
  const [phrase,setPhrase]=useState(0);
  const [active,setActive]=useState('home');
  const [menu,setMenu]=useState(false);
  const [modal,setModal]=useState<{title:string;content:ReactNode}|null>(null);
  useEffect(()=>{if(route==='services') document.getElementById('pricing')?.scrollIntoView();},[route]);
  useEffect(()=>{const id=setInterval(()=>setPhrase(i=>(i+1)%phrases.length),3200);return()=>clearInterval(id)},[]);
  const go=(id:string)=>{
    setMenu(false);setActive(id);
    if(id==='terms') { setModal({title:t('Terms'),content:<><p>Creator AI is an independent YouTube OS interface in development. The original revenue-share concept is not an active agreement. No subscription, commission or payment is processed by this copy.</p><p>Production terms, privacy notices, Google OAuth and payment require governance review and approved Global Ecosystem contracts.</p></>});return; }
    if(id==='contact') { setModal({title:t('Contact'),content:<><p>This is a private development preview. Public contact details and contact form delivery have not been configured.</p><p>Access, security and platform integration remain governed by the Arbitech Global Ecosystem.</p></>});return; }
    document.getElementById(id)?.scrollIntoView({behavior:'smooth'});
  };
  const openModule=(index:number)=>{const m=modules[index]!;setModal({title:t(m.name),content:<><p>{m.description}</p><p>{m.detail}</p><div className="cp-module-links">{m.routes.map(([label,path])=><a key={path} href={workspaceHref(path!)}>{label}</a>)}</div><small>Development preview · no live provider operations.</small></>})};
  const openPackage=(index:number)=>{const m=packages[index]!;setModal({title:m.title,content:<><p><strong>{m.price}</strong> — original reference offer.</p><p>Website development is outside the YouTube OS domain. This card is retained for visual fidelity; orders, invoices and Payoneer payments are not activated in this platform.</p></>})};
  if(route==='login'||route==='register'||route==='reset') return <AuthPage route={route}/>;
  return <div className={'cp-site'+(dark?' cp-dark':'')} lang={locale}>
    <header className="cp-header"><Brand/><nav aria-label="Main navigation" className={menu?'cp-nav open':'cp-nav'}>{nav.map(([label,id])=><button key={id} onClick={()=>go(id)} className={active===id?'cp-active':''}>{t(label)}</button>)}</nav><div className="cp-header-tools"><button className="cp-theme" onClick={()=>setDark(d=>!d)} aria-label="Toggle theme">{dark?'☾':'☼'}</button><Language locale={locale} choose={choose}/><a className="cp-sign" href={publicHref('login')}>{t('Sign in')}</a><button className="cp-menu" onClick={()=>setMenu(v=>!v)} aria-expanded={menu} aria-label="Open menu">☰</button></div></header>
    <main className="cp-main">
      <section id="home" className="cp-hero"><div className="cp-hero-content"><div className="cp-pill"><i/>{t('ECOSYSTEM FOR YOUTUBE CREATORS')}</div><h1>Creator AI<span className="cp-rotating" key={phrase}>{t(phrases[phrase]!)}</span>{t('Ecosystem')}</h1><p>{t('Plan your content, create video with AI and run your YouTube channel in one place.')}</p><a className="cp-gold cp-hero-cta" href={publicHref('register')}>{t('Create an account')}</a></div></section>
      <section className="cp-section cp-capabilities" id="capabilities"><div className="cp-container"><div className="cp-heading"><div className="cp-eyebrow">{t('Capabilities')}</div><h2>{t('What the ecosystem gives you.')}</h2><p>{t('Content planning, AI production, review before publishing and channel management, in one place.')}</p></div><div className="cp-cap-grid">{capabilities.map(c=><article key={c.label} className="cp-cap-card"><div className="cp-cap-top"><span className="cp-card-icon" aria-hidden="true">{c.icon}</span><span className="cp-tag">{c.label}</span></div><div className="cp-cap-body"><span className="cp-micro">{c.tag}</span><h3>{t(c.title)}</h3><p>{c.body}</p></div><div className="cp-cap-foot"><i/>{c.foot}</div></article>)}</div></div></section>
      <section id="features" className="cp-section cp-features"><div className="cp-container"><div className="cp-heading cp-center"><div className="cp-eyebrow">{t('What you get')}</div><h2>{t('One place for your creativity')}</h2><p>{t('You choose the direction. The ecosystem joins the tools together, from idea to publication.')}</p></div><div className="cp-feature-grid">{modules.map((m,i)=><button className="cp-feature-card" key={m.name} onClick={()=>openModule(i)}><div className="cp-feature-top"><span className="cp-card-icon" aria-hidden="true">{m.icon}</span><span className="cp-micro">{String(i+1).padStart(2,'0')} / {m.tag}</span></div><h3>{t(m.name)}</h3><p>{m.description}</p><span className="cp-open">{t('Open')} <span>↗</span></span></button>)}</div></div></section>
      <section id="integrations" className="cp-stack"><div className="cp-heading cp-center"><div className="cp-eyebrow">{t('Integrations and stack')}</div><h2>Works <em>with</em></h2><p>Technology landscape · providers shown for reference, not connected.</p></div>{stacks.map((row,i)=><div key={i} className="cp-marquee"><div className={'cp-marquee-inner cp-marquee-'+i}>{[...row,...row].map((name,j)=><div key={j} className="cp-stack-chip" aria-hidden={j>=row.length}><span className={'cp-tech cp-tech-'+(j%5)}>{name==='YouTube'?'▶':name==='React'?'⚛':name==='GitHub'?'◉':name.slice(0,2)}</span>{name}</div>)}</div></div>)}</section>
      <section id="how" className="cp-section cp-how"><div className="cp-container"><div className="cp-heading cp-center"><div className="cp-eyebrow">{t('How it works')}</div><h2>{t('From idea to published video')}</h2><p>{t('Five steps from connecting your channel to tracking the results.')}</p></div><div className="cp-steps">{steps.map(([name,desc,icon],i)=><article key={name}><span className="cp-step-number">0{i+1}</span><span className="cp-step-icon" aria-hidden="true">{icon}</span><h3>{t(name)}</h3><p>{desc}</p></article>)}</div></div></section>
      <section id="faq" className="cp-section cp-faq"><div className="cp-container"><div className="cp-heading cp-center"><div className="cp-eyebrow">{t('Got Questions?')}</div><h2>{t('Frequently Asked')}</h2></div><div className="cp-faq-grid">{faqs.map(([q,a])=><details key={q}><summary>{q}<span>+</span></summary><p>{a}</p></details>)}</div></div></section>
      <section id="pricing" className="cp-section cp-pricing"><div className="cp-container"><div className="cp-heading cp-center"><div className="cp-eyebrow">{t('Services')} · Original reference</div><p>In step with artificial intelligence</p><h2>{t('Website development')}</h2><p>Landing pages, corporate sites, online stores and web platforms, built with artificial intelligence technology in hours and days, under an official contract.</p><p className="cp-disclaimer">Reference only — independent Arbitech website services, not an active YouTube OS product. No orders or payments.</p></div><div className="cp-benefits"><span>✓ Official contract for residents of Uzbekistan and foreign citizens</span><span>✓ Payoneer payment concept</span></div><div className="cp-pricing-grid">{packages.map((p,i)=><article key={p.name} className={'cp-price-card'+(i===1?' popular':'')}>{i===1&&<span className="cp-popular">Popular</span>}<p className="cp-eyebrow">{p.name}</p><h3>{p.title}</h3><strong>{p.price}</strong><p className="cp-price-sub">Built with artificial intelligence technology</p><ul>{p.features.map(f=><li key={f}>✓ {f}</li>)}</ul><dl>{['Delivery','Pages','Revision rounds','Support'].map((l,j)=><div key={l}><dt>{l}</dt><dd>{p.meta[j]}</dd></div>)}</dl><button className="cp-price-button" onClick={()=>openPackage(i)}>{t('Order')}</button></article>)}</div></div></section>
      <section className="cp-start"><div className="cp-heading cp-center"><div className="cp-eyebrow">{t('Start here')}</div><h2>{t('Your next idea starts here.')}</h2><p>{t('Create a profile, explore the tools and set up the workspace for your channel.')}</p><div className="cp-start-actions"><a className="cp-gold" href={publicHref('register')}>{t('Create an account')}</a><a className="cp-outline" href={publicHref('login')}>{t('Sign in')}</a></div></div></section>
    </main>
    <footer className="cp-footer"><div className="cp-footer-grid"><div><Brand/><p>An ecosystem for YouTube creators: plan content, create video with AI, review it and publish from one workspace.</p><a className="cp-quiet-link" href={workspaceHref()}>{t('Preview workspace')}</a></div><div><h4>Sections</h4>{[['What you get','features'],['Integrations','integrations'],['How it works','how'],['FAQ','faq']].map(([label,id])=><button key={id} onClick={()=>go(id!)}>{t(label!)}</button>)}</div><div><h4>Ecosystem</h4>{modules.filter((_,i)=>[0,2,4,5].includes(i)).map((m,i)=><button key={m.name} onClick={()=>openModule([0,2,4,5][i]!)}>{t(m.name)}</button>)}</div><div><h4>Contact</h4><button onClick={()=>go('contact')}>◎ Contact</button><div className="cp-footer-status">AIArbiTech YouTube OS<br/>Development preview</div></div></div><div className="cp-copyright"><span>© 2026 Creator AI. All rights reserved.</span><div><button onClick={()=>setModal({title:'Privacy Policy',content:<p>This preview does not collect account information, submit contact data, process payments or connect to YouTube. Production privacy and account management require approved platform contracts.</p>})}>Privacy Policy</button><button onClick={()=>go('terms')}>Terms of Service</button></div></div></footer>
    {modal&&<Dialog title={modal.title} close={()=>setModal(null)}>{modal.content}</Dialog>}
  </div>;
}
function AuthPage({route}:{route:string}) {
  const {locale,choose,t}=useLocale();
  const [light,setLight]=useState(false);
  const [notice,setNotice]=useState<string>();
  const showPreview=()=>setNotice(previewIdentity().message);
  const register=route==='register',reset=route==='reset';
  const title=register?'Create your account':reset?'Reset password':'Sign in';
  const subtitle=register?'Start producing videos with AI in minutes':reset?'Enter your account email to request a password reset.':'Welcome back — sign in to your creator account';
  const handle=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();e.currentTarget.reset();showPreview()};
  return <div className={'cp-auth'+(light?' cp-auth-light':'')} lang={locale}><header className="cp-auth-header"><a className="cp-auth-back" href={publicHref('home')}>‹ &nbsp; AI YouTuber</a><div><Language locale={locale} choose={choose}/><button aria-label="Theme" onClick={()=>setLight(l=>!l)}>{light?'☾':'☼'}</button></div></header><div className="cp-orbits" aria-hidden="true">{[1,2,3,4,5,6,7].map((n,i)=><span className="cp-orbit" key={n} style={{'--i':i+1} as CSSProperties}/>)}{['✦','▷','◎','▤','▥','▣','◈'].map((s,i)=><div className={'cp-float cp-float-'+i} key={s}>{s}</div>)}</div><main className="cp-auth-main"><div className="cp-auth-card"><Brand auth/><h1>{t(title)}</h1><p className="cp-auth-subtitle">{t(subtitle)}</p><div className="cp-auth-divider"><span>{register?t('Email'):reset?'Recovery':'Or continue with Google'}</span></div><p className="cp-auth-notice" role="note">Development preview — authentication is not connected. Do not enter real credentials.</p><form onSubmit={handle} autoComplete="off">{register&&<label>{t('Full name')} <b>*</b><input name="name" autoComplete="off" required disabled/></label>}<label>{t('Email')} <b>*</b><input type="email" name="email" autoComplete="off" required disabled/></label>{!reset&&<label>{t('Password')} <b>*</b><input name="password" type="password" autoComplete="off" minLength={register?10:1} required disabled/>{register&&<small>{t('At least 10 characters.')}</small>}</label>}{!register&&!reset&&<a className="cp-forgot" href={publicHref('forgot-password')}>{t('Forgot password?')}</a>}{register&&<label className="cp-checkbox"><input type="checkbox" disabled/>I want to receive product news and tips by email</label>}<button type="button" className="cp-auth-submit" onClick={showPreview}>{t(register?'Create account':reset?'Send reset link':'Sign in')}</button>{notice&&<p className="cp-auth-notice" role="status">{notice}</p>}</form><p className="cp-auth-bottom">{register?<>{t('Already have an account?')} <a href={publicHref('login')}>{t('Sign in')}</a></>:reset?<a href={publicHref('login')}>{t('Back to sign in')}</a>:<>{t('Don’t have an account?')} <a href={publicHref('register')}>{t('Create one')}</a></>}</p><a className="cp-auth-preview" href={workspaceHref()}>{t('Preview workspace')}</a></div></main></div>;
}
