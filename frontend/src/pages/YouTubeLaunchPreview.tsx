import { useState } from 'react';
import './youtube-launch-preview.css';
import cinemaHero from '../assets/yt-cinema-hero.webp';
import cinemaGallery from '../assets/yt-cinema-gallery.webp';

type Lang = 'uz' | 'en';
type Group = 'All' | 'Creator' | 'Studio' | 'Intelligence' | 'Governance' | 'Finance';
type Module = { name: string; group: Exclude<Group, 'All'>; description: [string, string]; reviewed?: boolean; external?: boolean; icon: string };
const modules: Module[] = [
  { name:'Creator Dashboard',group:'Creator',icon:'▦',description:['Kanallar va ish jarayonini bir joyda kuzating.','A single workspace for channels and creator projects.'] },
  { name:'AI Assistant',group:'Creator',icon:'✳',description:['G‘oya, ssenariy va shaxsiy tavsiyalar.','Ideas, scripts and personal guidance.'] },
  { name:'Analytics Center',group:'Creator',icon:'▥',external:true,description:['Real YouTube statistikasi va tahlil.','Verified YouTube performance and analytics.'] },
  { name:'Goal Center',group:'Creator',icon:'◎',reviewed:true,description:['Maqsadlar va natijalar rejalari.','Private goals and progress planning.'] },
  { name:'Workflow Center',group:'Creator',icon:'≋',reviewed:true,description:['Kontent ishlab chiqarish bosqichlari.','Organize the steps of content production.'] },
  { name:'Memory Center',group:'Intelligence',icon:'▤',reviewed:true,description:['Shaxsiy bilim va kontekst, alohida saqlash.','Owner-scoped knowledge and context.'] },
  { name:'Intelligence Center',group:'Intelligence',icon:'◇',description:['Kanal strategiyasi, tavsiyalar va tahlil.','Channel strategy and evidence-based suggestions.'] },
  { name:'Music Studio',group:'Studio',icon:'♫',external:true,description:['Original yoki huquqi tasdiqlangan audio.','Original or authorized sound production.'] },
  { name:'Video Studio',group:'Studio',icon:'▶',reviewed:true,external:true,description:['Ssenariy, kadrlar, render va sifat nazorati.','Script previews, scenes, rendering and quality.'] },
  { name:'Genre Recommendation',group:'Studio',icon:'≋',description:['Kontent yo‘nalishi va audio uslubi.','Content genres and sound direction.'] },
  { name:'Quality Gate',group:'Studio',icon:'✓',description:['Nashrdan oldin sifat va siyosat tekshiruvi.','Pre-publication quality and policy review.'] },
  { name:'Creator Onboarding',group:'Creator',icon:'⊕',description:['Yangi ijodkorlar uchun bosqichma-bosqich yo‘l.','A guided path for new creators.'] },
  { name:'Creator Success Score',group:'Intelligence',icon:'◉',description:['Dalilga asoslangan rivojlanish bahosi.','Evidence-based progress assessment.'] },
  { name:'Creator Twin',group:'Intelligence',icon:'◎',description:['Shaxsiy strategiya va ssenariy modellari.','Personal strategy and scenario modeling.'] },
  { name:'Prompt Registry',group:'Intelligence',icon:'▤',reviewed:true,description:['Global prompt versiyalari va tekshiruvlari.','Global prompt versions and reviews.'] },
  { name:'AI Workflow Engine',group:'Intelligence',icon:'≋',reviewed:true,description:['Tekshirilgan ish jarayoni; real ijro alohida.','Validated workflow state; real execution is separate.'] },
  { name:'AI Director Sync',group:'Intelligence',icon:'◈',external:true,description:['Markaziy AI Core bilan ruxsatli ulanish.','Authorized linkage to the central AI Core.'] },
  { name:'President Panel',group:'Governance',icon:'▣',description:['Strategik boshqaruv va tasdiqlar.','Executive review and approvals.'] },
  { name:'Heir Panel',group:'Governance',icon:'◫',description:['Cheklangan kuzatuv va davomiylik.','Scoped oversight and continuity.'] },
  { name:'Admin Panel',group:'Governance',icon:'⚙',description:['Ruxsatli operatsion boshqaruv.','Authorized operational administration.'] },
  { name:'Permission Matrix',group:'Governance',icon:'▥',reviewed:true,description:['Rol va ruxsat chegaralari.','Role and permission boundaries.'] },
  { name:'Global Contract',group:'Governance',icon:'▧',external:true,description:['Core bilan API va event shartnomasi.','API and event contract with Core.'] },
  { name:'Platform Boundary',group:'Governance',icon:'▢',description:['Mustaqil platforma, markaziy qoidalar.','Independent platform, central governance.'] },
  { name:'Creator Wallet · MCN',group:'Finance',icon:'◈',external:true,description:['70/30 rejalashtirilgan ulush; tasdiq va settlement kutilmoqda.','Planned 70/30 allocation; approval and settlement pending.'] },
];
const groups: Group[] = ['All','Creator','Studio','Intelligence','Governance','Finance'];
const t = (lang: Lang, uz: string, en: string) => lang === 'uz' ? uz : en;
const groupLabel = (lang: Lang, group: Group) => t(lang, {All:'Hammasi',Creator:'Ijodkor',Studio:'Studio',Intelligence:'AI',Governance:'Boshqaruv',Finance:'Moliya'}[group], group);
export function YouTubeLaunchPreview() {
  const [lang,setLang] = useState<Lang>('uz');
  const [group,setGroup] = useState<Group>('All');
  const [selected,setSelected] = useState<Module>(modules[8]!);
  const [query,setQuery] = useState('');
  const filtered = modules.filter(m=>(group==='All'||m.group===group)&&m.name.toLowerCase().includes(query.toLowerCase().trim()));
  const tested = modules.filter(m=>m.reviewed).length;
  const status = (m:Module)=>m.reviewed?t(lang,'Qisman sinovdan o‘tgan','Partially tested'):m.external?t(lang,'Integratsiya kutilmoqda','Integration pending'):t(lang,'Tekshiruvda','In review');
  return <div className="ytlp ytlp-cinema ytlp-media-first">
    <header className="ytlp-header">
      <a className="ytlp-brand" href="#start" aria-label="AIArbiTech YouTube OS"><span className="ytlp-symbol"><svg viewBox="0 0 42 42" aria-hidden="true"><path d="M9 6h24l7 15-7 15H9L2 21Z" fill="none" stroke="currentColor" strokeWidth="1.6"/><path d="M16 13 29 21 16 29Z" fill="currentColor"/></svg></span><span><strong>AIArbiTech<span className="ytlp-brand-accent">.</span></strong><small>YOUTUBE OPERATING SYSTEM</small></span></a>
      <nav aria-label={t(lang,'Bo‘limlar','Navigation')}><a href="#start">{t(lang,'Home','Home')}</a><a href="#capabilities">{t(lang,'Video','Video')}</a><a href="#capabilities" onClick={()=>{setGroup('Studio');setQuery('');}}>{t(lang,'AI Studios','AI Studios')}</a><a href="#workspace">{t(lang,'Creator OS','Creator OS')}</a><a href="#roadmap">{t(lang,'Ecosystem','Ecosystem')}</a></nav>
      <div className="ytlp-language"><button type="button" aria-pressed={lang==='uz'} onClick={()=>setLang('uz')}>UZ</button><button type="button" aria-pressed={lang==='en'} onClick={()=>setLang('en')}>EN</button></div>
      <span className="ytlp-private"><i/> {t(lang,'Yopiq staging','Private staging')}</span>
    </header>
    <main id="start" className="ytlp-main">
      <section className="ytlp-hero ytlp-hero-media" style={{backgroundImage:`linear-gradient(90deg,rgba(4,5,8,.89) 0%,rgba(6,8,12,.55) 34%,rgba(5,7,10,.05) 72%),linear-gradient(0deg,#08090c 0%,transparent 28%),url("${cinemaHero}")`}}>
        <div className="ytlp-hero-text">
          <p className="ytlp-kicker"><span className="ytlp-new">CREATIVE OS</span> AIARBITECH ORIGINAL</p>
          <h1>{t(lang,'Tasavvuringiz.','Your vision.')}<br/><span>{t(lang,'Sizning kinoyingiz.','Your cinema.')}</span></h1>
          <p className="ytlp-hero-sub">{t(lang,'AI bilan yangi ijod davri.','A new era of creation with AI.')}</p>
          <p className="ytlp-hero-copy">{t(lang,'G‘oyadan kadrgacha. Ssenariydan YouTube kanaligacha. Barcha ijodiy vositalaringiz bitta mustaqil media platformada.','From a single idea to a finished scene. From script to YouTube channel. Your creative tools, one independent media platform.')}</p>
          <div className="ytlp-actions"><a className="ytlp-primary" href="#capabilities">{t(lang,'Studiyalarni ko‘rish','Explore studios')}</a><a className="ytlp-ghost" href="#workspace">{t(lang,'Creator workspace','Creator workspace')}</a></div>
          <p className="ytlp-caption">{t(lang,'Yopiq design preview • real AI, Google va to‘lov integratsiyalari hozircha yopiq.','Private design preview • Live AI, Google and payment integrations are inactive.')}</p>
        </div>
        <div className="ytlp-shot-caption"><span>AIARBITECH CONCEPT / 001</span><strong>{t(lang,'Kelajak kadri','A frame from tomorrow')}</strong><small>{t(lang,'Original yaratilgan tasvir · demo, video emas','Original generated still · illustration, not video')}</small></div>
        <div className="ytlp-film-top"><span>16:9 / CONCEPT FILM STILL</span><span>STAGING</span></div>
      </section>
      <section className="ytlp-inspiration" aria-label={t(lang,'Ijodiy vizual namunalar','Creative visual samples')}>
        <div className="ytlp-visual-head"><div><p className="ytlp-kicker">THE CREATIVE COLLECTION</p><h2>{t(lang,'Tasavvur chegarasiz.','Every frame is a possibility.')}</h2></div><span>{t(lang,'Original AI vizual konseptlar','Original AI visual concepts')}</span></div>
        <div className="ytlp-media-shots">{[
          {name:'Beyond Earth',label:t(lang,'Kinematik Hikoya','Cinematic storytelling'),position:'left'},
          {name:'Chromatic Muse',label:t(lang,'Vizual kreativlik','Visual creativity'),position:'center'},
          {name:'Silent Worlds',label:t(lang,'Atmosferali sahna','Atmospheric scenes'),position:'right'}
        ].map(shot=><article key={shot.name} className={`ytlp-shot ${shot.position}`} style={{backgroundImage:`linear-gradient(0deg,rgba(0,0,0,.8),transparent 55%),url("${cinemaGallery}")`}}><div className="ytlp-shot-label"><span>AI CONCEPT</span><h3>{shot.name}</h3><p>{shot.label}</p></div></article>)}</div>
      </section>
      <section id="capabilities" className="ytlp-feature-section"><div className="ytlp-section-heading"><div><p className="ytlp-kicker">02 / {t(lang,'Imkoniyatlar','CAPABILITIES')}</p><h2>{t(lang,'Butun ijodiy sikl.','The complete creative cycle.')}</h2></div><p>{t(lang,'Barcha xizmatlar bir arxitekturada; tayyor bo‘lganlari sinovdan keyin ochiladi.','Every capability in one architecture; release only after verification.')}</p></div>
        <div className="ytlp-scroll-features">{[
          {label:'AI',title:t(lang,'G‘oya va ssenariy','Concept & script'),text:t(lang,'AI Assistant, Memory, Goals, Intelligence va Prompt Registry.','AI Assistant, Memory, Goals, Intelligence and Prompt Registry.'),className:'intel',group:'Intelligence' as Group},
          {label:'▶',title:t(lang,'Kino va media','Cinema & media'),text:t(lang,'Video Studio, Music Studio, Genre va Quality Gate.','Video Studio, Music Studio, Genre and Quality Gate.'),className:'cinema',group:'Studio' as Group},
          {label:'◈',title:t(lang,'Rivojlanish va daromad','Growth & revenue'),text:t(lang,'Analytics, Workflow, Success Score, Wallet va MCN.','Analytics, Workflow, Success Score, Wallet and MCN.'),className:'growth',group:'Creator' as Group},
        ].map(f=><a key={f.title} className={`ytlp-feature ${f.className}`} href="#workspace" onClick={()=>{setGroup(f.group);setQuery('');setSelected(modules.find(m=>m.group===f.group)!);}}><span className="ytlp-feature-art" style={{backgroundImage:`linear-gradient(0deg,#0007,transparent),url("${cinemaGallery}")`}}><span>{f.label}</span></span><div><h3>{f.title}</h3><p>{f.text}</p><small>{t(lang,'Sinov va ulanish holati','Review readiness')}</small></div></a>)}</div>
      </section>
      <div className="ytlp-rail"><span>AIARBITECH <b>OS</b></span><span><i/> {t(lang,'23 modul','23 core modules')}</span><span><i/> {tested}/23 {t(lang,'qisman tekshirilgan','partially reviewed')}</span><span><i/> {t(lang,'70/30 MCN reja','70/30 planned MCN')}</span><span><i/> {t(lang,'Real to‘lov yopiq','No live settlement')}</span></div>
      <section id="workspace" className="ytlp-section"><div className="ytlp-section-heading"><div><p className="ytlp-kicker">03 / CREATOR COMMAND CENTER</p><h2>{t(lang,'Boshqaruv markazi','Mission control')}</h2></div><p>{t(lang,'Toifani tanlang, modul holatini ko‘ring. Faol bo‘lmagan amallar bloklangan.','Select a domain and inspect module readiness. Inactive actions stay locked.')}</p></div>
        <div className="ytlp-console"><aside className="ytlp-console-nav"><div className="ytlp-console-brand"><span>AI</span><div><strong>OS STUDIO</strong><small>WORKSPACE PREVIEW</small></div></div><p>{t(lang,'Modullar','MODULES')}</p><div className="ytlp-filters" role="group" aria-label={t(lang,'Modul toifalari','Module categories')}>{groups.map(g=><button type="button" key={g} aria-pressed={group===g} onClick={()=>{setGroup(g);setQuery('');if(g!=='All'&&selected.group!==g)setSelected(modules.find(m=>m.group===g)!);}}><span>{groupLabel(lang,g)}</span><small>{g==='All'?modules.length:modules.filter(m=>m.group===g).length}</small></button>)}</div><div className="ytlp-console-lock"><i/> {t(lang,'Integratsiyalar yopiq','Integrations locked')}</div></aside>
          <div className="ytlp-console-main"><div className="ytlp-console-top"><div><span>{groupLabel(lang,group)}</span><strong>{t(lang,'Funksiyalar katalogi','Capability registry')}</strong></div><label><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t(lang,'Modul qidiring','Search modules')} aria-label={t(lang,'Modul qidirish','Search modules')}/></label></div><div className="ytlp-grid">{filtered.map(m=><button type="button" key={m.name} aria-pressed={selected===m} className="ytlp-card" onClick={()=>setSelected(m)}><span className="ytlp-icon">{m.icon}</span><span><strong>{m.name}</strong><small>{m.description[lang==='uz'?0:1]}</small></span><span className={m.reviewed?'ytlp-status ytlp-reviewed':'ytlp-status'}>{status(m)}</span></button>)}{filtered.length===0&&<p className="ytlp-empty">{t(lang,'Modul topilmadi.','No matching module.')}</p>}</div></div>
          <aside className="ytlp-detail" aria-live="polite"><p className="ytlp-kicker">{t(lang,'TANLANGAN MODUL','SELECTED MODULE')}</p><span className="ytlp-detail-icon">{selected.icon}</span><h3>{selected.name}</h3><p>{selected.description[lang==='uz'?0:1]}</p><span className={selected.reviewed?'ytlp-status ytlp-reviewed':'ytlp-status'}>{status(selected)}</span><div className="ytlp-lock"><strong>{t(lang,'Faoliyat hozircha yopiq','Execution is currently locked')}</strong><p>{t(lang,'Ushbu bo‘lim faqat ruxsatlar, sinov va integratsiya tasdiqlangach yoqiladi.','This module opens only after permissions, testing and integration are approved.')}</p></div><button disabled type="button" className="ytlp-disabled">{t(lang,'Funksiya hali faol emas','Not yet available')}</button></aside>
        </div>
      </section>
      <section id="roadmap" className="ytlp-section ytlp-roadmap"><div><p className="ytlp-kicker">04 / {t(lang,'Nazoratli ishga tushirish','CONTROLLED RELEASE')}</p><h2>{t(lang,'Dizayndan ekotizimgacha.','From vision to ecosystem.')}</h2></div><div className="ytlp-phases">{[[t(lang,'Dizayn va sinov','Design & testing'),t(lang,'Joriy bosqich','Current stage')],[t(lang,'Core va Google integratsiyasi','Core & Google integration'),t(lang,'Tasdiq kutilmoqda','Pending verification')],[t(lang,'Lokal AI render va nashr','Local AI render & publishing'),t(lang,'Yopiq','Locked')],[t(lang,'MCN va real settlement','MCN & actual settlement'),t(lang,'Yopiq','Locked')]].map(([title,subtitle],i)=><div key={title}><span>0{i+1}</span><h3>{title}</h3><p>{subtitle}</p></div>)}</div></section>
    </main><footer className="ytlp-footer"><div className="ytlp-brand"><span className="ytlp-symbol">▶</span><span><strong>AIArbiTech.</strong><small>YOUTUBE OS</small></span></div><span>{t(lang,'Mustaqil platforma · Yopiq rivojlantirish ko‘rinishi','Independent platform · Private development preview')}</span></footer>
  </div>;
}
