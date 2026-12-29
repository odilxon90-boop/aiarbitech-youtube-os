import { randomUUID } from 'node:crypto';
import { PlatformError } from '../shared/platform-error.js';
export type SyncStatus = 'ACTIVE' | 'IDLE' | 'ERROR' | 'DISCONNECTED';
export type ConflictResolution = 'UNRESOLVED' | 'ACCEPT_LOCAL' | 'ACCEPT_GLOBAL' | 'MANUAL_OVERRIDE';

export interface SyncEvent {
  id: string;
  timestamp: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILED';
  detail: string;
}

export interface SyncConflict {
  id: string;
  subject: string;
  localDecision: string;
  globalRecommendation: string;
  resolution: ConflictResolution;
}

export interface AIModelVersion {
  id: string;
  name: string;
  version: string;
  scope: 'LOCAL_DIRECTOR' | 'GLOBAL_AI_CORE';
  active: boolean;
  releasedAt: string;
}

export interface ForceSyncResult {
  id: string;
  status: 'SUCCESS';
  syncedAt: string;
  detail: string;
  mockOnly: true;
  networkRequestPerformed: false;
}

const history: readonly SyncEvent[] = Array.from({ length: 20 }, (_, index) => ({
  id: `sync-${String(index + 1).padStart(2, '0')}`,
  timestamp: `2026-08-09T${String(18 - Math.floor(index / 3)).padStart(2, '0')}:${String((index * 7) % 60).padStart(2, '0')}:00.000Z`,
  status: index % 8 === 0 ? 'WARNING' : 'SUCCESS',
  detail: index % 8 === 0 ? 'Mock recommendation requires review.' : 'Mock director recommendation synchronized.',
}));

const conflicts: SyncConflict[] = [
  ['conflict-01', 'video-aurora', 'Publish now', 'Schedule for 18:00', 'UNRESOLVED'],
  ['conflict-02', 'video-horizon', 'Use concise title', 'Use keyword-first title', 'ACCEPT_GLOBAL'],
  ['conflict-03', 'channel-byte-sized', 'Daily cadence', 'Three uploads weekly', 'ACCEPT_LOCAL'],
  ['conflict-04', 'video-draft', 'Include CTA', 'Remove CTA', 'MANUAL_OVERRIDE'],
  ['conflict-05', 'channel-creator-lab', 'Retention target 60%', 'Retention target 65%', 'UNRESOLVED'],
].map(([id, subject, localDecision, globalRecommendation, resolution]) => ({
  id: id!,
  subject: subject!,
  localDecision: localDecision!,
  globalRecommendation: globalRecommendation!,
  resolution: resolution as ConflictResolution,
}));

const models: readonly AIModelVersion[] = [
  { id: 'model-01', name: 'AIArbiTech Director', version: '1.4.0', scope: 'LOCAL_DIRECTOR', active: true, releasedAt: '2026-07-15T00:00:00.000Z' },
  { id: 'model-02', name: 'Global AI Core Recommendations', version: '3.2.1', scope: 'GLOBAL_AI_CORE', active: true, releasedAt: '2026-08-01T00:00:00.000Z' },
  { id: 'model-03', name: 'Global AI Core Safety', version: '2.8.0', scope: 'GLOBAL_AI_CORE', active: true, releasedAt: '2026-07-28T00:00:00.000Z' },
];

export class AISyncService {
  private readonly conflicts=structuredClone(conflicts);
  private readonly history=structuredClone([...history]);

  getStatus() {
    return { status: 'ACTIVE' as SyncStatus, connectionHealth: 'HEALTHY', lastSynchronizedAt: this.history[0]!.timestamp, mockOnly: true, networkRequestPerformed: false };
  }
  getHistory(): readonly SyncEvent[] { return structuredClone(this.history); }
  forceSync(): ForceSyncResult {
    const result:ForceSyncResult={id:'fixture-sync-'+randomUUID(),status:'SUCCESS',syncedAt:new Date().toISOString(),detail:'Synthetic only; no external synchronization or recommendation was executed.',mockOnly:true,networkRequestPerformed:false};
    this.history.unshift({id:result.id,timestamp:result.syncedAt,status:result.status,detail:result.detail});
    if(this.history.length>100)this.history.length=100;
    return result;
  }
  getConflicts(): readonly SyncConflict[] { return structuredClone(this.conflicts); }
  resolveConflict(id: string, resolution: Exclude<ConflictResolution, 'UNRESOLVED'>): SyncConflict {
    if(!(["ACCEPT_LOCAL","ACCEPT_GLOBAL","MANUAL_OVERRIDE"] as const).includes(resolution))throw new PlatformError(400,"INVALID_SYNC_RESOLUTION","Unknown fixture conflict resolution.");
    const conflict = this.conflicts.find((item) => item.id === id);
    if (!conflict) throw new PlatformError(404,"SYNC_CONFLICT_NOT_FOUND","Conflict not found.");
    conflict.resolution = resolution;
    return structuredClone(conflict);
  }
  getModels(): readonly AIModelVersion[] { return structuredClone(models); }
}
