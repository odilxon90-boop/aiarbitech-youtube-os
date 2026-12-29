import { PlatformError } from '../shared/errors.js';
export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
}
export interface OnboardingStatus {
  userId: string;
  completedStepIds: readonly string[];
  progress: number;
  complete: boolean;
  recommendations: readonly string[];
}
const steps: readonly OnboardingStep[] = [
  ['profile', 'Create your profile', 'Add your creator identity and preferences.'],
  ['goal', 'Choose your goal', 'Select Revenue, Brand, Media, or Education.'],
  ['experience', 'Set experience level', 'Choose Beginner, Intermediate, Professional, or Enterprise.'],
  ['niche', 'Choose your niche', 'Select Video, Music, Shorts, or Education.'],
  ['recommendations', 'Review AI recommendations', 'Review mock recommendations for your choices.'],
  ['channel', 'Create your channel', 'Create a mock channel workspace.'],
  ['google', 'Connect Google', 'Confirm mock Google connection.'],
  ['readiness', 'Run AI readiness audit', 'Review a mock readiness audit.'],
  ['project', 'Create your first project', 'Create a mock content project.'],
].map(([id, title, description]) => ({ id: id!, title: title!, description: description! }));
export class OnboardingService {
  private readonly completed = new Map<string, Set<string>>();
  constructor(private readonly mockOnly = false) {}
  private assertAvailable(): void {
    if (!this.mockOnly) throw new PlatformError(503, 'ONBOARDING_UNAVAILABLE', 'Authorized creator onboarding is not connected.', true);
  }
  steps(): readonly OnboardingStep[] { this.assertAvailable(); return structuredClone(steps); }
  submitStep(userId: string, stepId: string, data: unknown): OnboardingStatus {
    this.assertAvailable();
    if (!steps.some((step) => step.id === stepId)) throw new PlatformError(404, 'ONBOARDING_STEP_NOT_FOUND', 'Onboarding step was not found.');
    if (!data || typeof data !== 'object' || Array.isArray(data) || JSON.stringify(data).length > 16000) throw new PlatformError(400,'INVALID_ONBOARDING_DATA','A bounded onboarding data object is required.');
    let entries = this.completed.get(userId);
    if (!entries) {
      if (this.completed.size >= 1000) throw new PlatformError(409,'ONBOARDING_FIXTURE_LIMIT','Mock onboarding capacity reached.');
      entries = new Set(); this.completed.set(userId, entries);
    }
    // Store completion flags only, never caller-provided profile or credential data.
    entries.add(stepId);
    return this.status(userId);
  }
  status(userId: string): OnboardingStatus {
    this.assertAvailable();
    const completedStepIds = [...(this.completed.get(userId) ?? [])];
    return { userId, completedStepIds, progress: Math.round((completedStepIds.length / steps.length) * 100),
      complete: completedStepIds.length === steps.length,
      recommendations: ['Mock recommendation: begin with a focused weekly content cadence.', 'Mock recommendation: use the AI Quality Gate before publishing.', 'Mock recommendation: create a short-form pilot project first.'] };
  }
  complete(userId: string): OnboardingStatus {
    const status = this.status(userId);
    if (!status.complete) throw new PlatformError(400,'ONBOARDING_INCOMPLETE','All nine onboarding steps must be completed.');
    return status;
  }
}
