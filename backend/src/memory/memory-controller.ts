import { type PreferencesPayload, MemoryService } from './memory-service.js';

export function createMemoryController(seedFixtures = false) {
  const service = new MemoryService(seedFixtures);
  return {
    getSummary: (owner: string) => service.getMemorySummary(owner),
    getPreferences: (owner: string) => service.getPreferences(owner),
    updatePreferences: (owner: string, payload: PreferencesPayload) => service.replacePreferences(owner, payload),
    getDecisions: (owner: string) => service.getDecisions(owner),
    addLearning: (owner: string, entry: { event: string; result: string }) => service.addLearningEntry(owner, entry),
  };
}
