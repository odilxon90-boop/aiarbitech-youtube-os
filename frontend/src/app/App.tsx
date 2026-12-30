import { PublicSite, isPublicRoute, publicHref, workspaceHref } from '../public-site/PublicSite';
import { AppShell } from './AppShell';
import { GlobalEcosystemHomePage } from '../pages/GlobalEcosystemHomePage';
import { CreatorDashboard } from '../pages/CreatorDashboard';
import { PresidentPanelPage } from '../pages/PresidentPanelPage';
import { GoalsPage } from '../pages/GoalsPage';
import { MusicStudioPage } from '../pages/MusicStudioPage';
import { HeirPanelPage } from '../pages/HeirPanelPage';
import { AdminPanelPage } from '../pages/AdminPanelPage';
import { GovernancePage } from '../pages/GovernancePage';
import { AISyncPage } from '../pages/AISyncPage';
import { WorkflowPage } from '../pages/WorkflowPage';
import { PromptRegistryPage } from '../pages/PromptRegistryPage';
import { OnboardingPage } from '../pages/OnboardingPage';
import { SuccessScorePage } from '../pages/SuccessScorePage';
import { TwinPage } from '../pages/TwinPage';
import { AIAssistantPage } from '../pages/AIAssistantPage';
import { AnalyticsPage } from '../pages/AnalyticsPage';
import { WalletPage } from '../pages/WalletPage';
import { SettingsPage } from '../pages/SettingsPage';
import type { PlatformFoundationClient } from '../platform/platform-client';

export interface AppProps {
  client?: PlatformFoundationClient;
}

export function App(_props: AppProps) {
  const publicRoute = isPublicRoute(window.location.pathname);
  if (publicRoute) return <PublicSite route={publicRoute} />;
  const path = window.location.pathname.replace(/^\/youtube-os(?=\/|$)/, '').replace(/\/+$/, '') || '/';
  const isCreatorRoute = path === '' || path === '/' || path === '/creator';
  const page = isCreatorRoute ? <CreatorDashboard />
    : path === '/president' ? <PresidentPanelPage />
    : path === '/goals' ? <GoalsPage />
    : path === '/music' ? <MusicStudioPage />
    : path === '/heir' ? <HeirPanelPage />
    : path === '/admin' ? <AdminPanelPage />
    : path === '/governance' ? <GovernancePage />
    : path === '/ai-sync' ? <AISyncPage />
    : path === '/workflow' ? <WorkflowPage />
    : path === '/prompts' ? <PromptRegistryPage />
    : path === '/onboarding' ? <OnboardingPage />
    : path === '/success' ? <SuccessScorePage />
    : path === '/twin' ? <TwinPage />
    : path === '/assistant' ? <AIAssistantPage />
    : path === '/analytics' ? <AnalyticsPage />
    : path === '/wallet' ? <WalletPage />
    : path === '/settings' ? <SettingsPage />
    : <GlobalEcosystemHomePage />;
  return <AppShell>{import.meta.env.MODE === 'clone-preview' && <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-400/20 bg-slate-950 px-5 py-3 text-sm text-amber-100"><span>Development preview · YouTube OS repository workspace · no API connection or publishing</span><div className="flex flex-wrap gap-4"><a className="underline" href={publicHref('home')}>Creator AI home</a><a className="underline" href={workspaceHref('creator')}>Dashboard</a><a className="underline" href={workspaceHref('workflow')}>Workflow</a><a className="underline" href={workspaceHref('assistant')}>AI Assistant</a><a className="underline" href={workspaceHref('analytics')}>Analytics</a></div></div>}{page}</AppShell>;
}
