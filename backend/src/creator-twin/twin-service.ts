import { randomUUID } from 'node:crypto';
import { PlatformError } from '../shared/errors.js';
export type TwinStatus = 'INACTIVE' | 'LEARNING' | 'ACTIVE' | 'ERROR';
export interface TwinDecision { id: string; timestamp: string; decision: string; outcome: 'SUCCESS' | 'REVIEW' | 'FAILED'; performanceNote: string; }
export interface TwinLearningEntry { id: string; timestamp: string; source: string; summary: string; }
export interface TwinRecommendation { id: string; idea: string; confidencePercent: number; rationale: string; }
const decisions: readonly TwinDecision[] = Array.from({ length: 10 }, (_, index) => ({ id: `decision-${String(index + 1).padStart(2, '0')}`, timestamp: `2026-08-09T${String(12 - Math.floor(index / 2)).padStart(2, '0')}:${String(index * 6).padStart(2, '0')}:00.000Z`, decision: `Mock decision ${index + 1}: prioritize creator style alignment.`, outcome: (['SUCCESS', 'REVIEW', 'SUCCESS', 'SUCCESS', 'FAILED'][index % 5]!) as TwinDecision['outcome'], performanceNote: 'Mock decision performance recorded.' }));
const recommendations: readonly TwinRecommendation[] = Array.from({ length: 5 }, (_, index) => ({ id: `recommendation-${index + 1}`, idea: `Mock content idea ${index + 1}`, confidencePercent: 92 - index * 4, rationale: 'Based on mock creator style and past mock decisions.' }));
interface MockTwinState { status: TwinStatus; learningEntries: TwinLearningEntry[] }
export class TwinService {
  private readonly states = new Map<string,MockTwinState>();
  constructor(private readonly mockOnly = false) {}
  private assertAvailable(): void { if (!this.mockOnly) throw new PlatformError(503,'TWIN_UNAVAILABLE','Authorized creator twin is not connected.',true); }
  private state(ownerId: string, write = false): MockTwinState {
    this.assertAvailable();
    let state=this.states.get(ownerId);
    if(!state){state={status:'LEARNING',learningEntries:[]};if(write){if(this.states.size>=1000)throw new PlatformError(409,'TWIN_FIXTURE_LIMIT','Mock twin capacity reached.');this.states.set(ownerId,state);}}
    return state;
  }
  statusInfo(ownerId: string) { const s=this.state(ownerId);return {status:s.status,autonomyEnabled:false,networkRequestPerformed:false,mode:'MOCK_ONLY',learningCount:s.learningEntries.length}; }
  activate(ownerId: string) { this.state(ownerId,true).status='ACTIVE';return this.statusInfo(ownerId); }
  deactivate(ownerId: string) { this.state(ownerId,true).status='INACTIVE';return this.statusInfo(ownerId); }
  decisions(ownerId: string): readonly TwinDecision[] { this.state(ownerId);return structuredClone(decisions); }
  learn(ownerId: string, source: unknown, summary: unknown): TwinLearningEntry {
    this.assertAvailable();
    if(typeof source!=='string'||!source.trim()||source.length>160||typeof summary!=='string'||!summary.trim()||summary.length>2000)throw new PlatformError(400,'INVALID_TWIN_LEARNING','Bounded source and summary are required.');
    const state=this.state(ownerId,true);
    if(state.learningEntries.length>=100)throw new PlatformError(409,'TWIN_LEARNING_LIMIT','Mock learning capacity reached.');
    const entry={id:`learning-${randomUUID()}`,timestamp:new Date().toISOString(),source:source.trim(),summary:summary.trim()};
    state.learningEntries.unshift(entry);state.status='LEARNING';return structuredClone(entry);
  }
  recommendations(ownerId: string): readonly TwinRecommendation[] { this.state(ownerId);return structuredClone(recommendations); }
}
