import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { PlatformError } from '../shared/errors.js';

export interface PromptVersion {
  version: number;
  content: string;
  createdAt: string;
}
export interface PromptPerformance {
  successRatePercent: number;
  averageTokens: number;
  averageLatencyMs: number;
}
export interface Prompt {
  id: string;
  name: string;
  content: string;
  model: 'gpt-4' | 'gpt-3.5' | 'claude';
  temperature: number;
  maxTokens: number;
  versions: readonly PromptVersion[];
  performance: PromptPerformance;
}
export interface PromptInput {
  name: string;
  content: string;
  model: Prompt['model'];
  temperature: number;
  maxTokens: number;
}
const promptNames = ['Video idea planner', 'Script writer', 'Music brief', 'Video storyboard', 'Thumbnail concept', 'Quality reviewer', 'Publish metadata', 'Retention analyst', 'Channel strategy', 'Comment responder'];
function mockPrompts(): Prompt[] { return promptNames.map((name, index) => {
  const versions = [1, 2, 3].map((version) => ({ version, content: `Mock ${name.toLowerCase()} prompt version ${version}.`, createdAt: `2026-0${version}-01T00:00:00.000Z` }));
  return {
    id: `prompt-${String(index + 1).padStart(2, '0')}`, name, content: versions[2]!.content,
    model: (['gpt-4', 'claude', 'gpt-3.5'][index % 3]!) as Prompt['model'],
    temperature: 0.4 + (index % 4) / 10, maxTokens: 1024 + index * 128, versions,
    performance: { successRatePercent: 84 + index, averageTokens: 650 + index * 25, averageLatencyMs: 420 + index * 30 },
  };
}); }
const promptInputSchema = z.object({
  name: z.string().trim().min(1).max(160),
  content: z.string().trim().min(1).max(16000),
  model: z.enum(['gpt-4', 'gpt-3.5', 'claude']),
  temperature: z.number().finite().min(0).max(2),
  maxTokens: z.number().int().min(1).max(32768),
}).strict();
function checkedInput(value: unknown): PromptInput {
  const result = promptInputSchema.safeParse(value);
  if (!result.success) throw new PlatformError(400, 'INVALID_PROMPT', 'A bounded valid prompt configuration is required.');
  return result.data;
}
export class PromptService {
  private readonly prompts: Prompt[];
  constructor(private readonly mockOnly = false) {
    this.prompts = mockOnly ? mockPrompts() : [];
  }
  private assertMockAvailable(): void {
    if (!this.mockOnly) throw new PlatformError(503, 'PROMPT_REGISTRY_UNAVAILABLE', 'The authoritative Global Ecosystem prompt registry is not connected.', true);
  }
  list(): readonly Prompt[] { this.assertMockAvailable(); return structuredClone(this.prompts); }
  get(id: string): Prompt { this.assertMockAvailable(); return structuredClone(this.find(id)); }
  create(value: unknown): Prompt {
    this.assertMockAvailable();
    const input = checkedInput(value);
    if (this.prompts.length >= 1000) throw new PlatformError(409, 'MOCK_PROMPT_LIMIT', 'Mock prompt capacity is reached.');
    const prompt: Prompt = { id: `prompt-${randomUUID()}`, ...input, versions: [{ version: 1, content: input.content, createdAt: new Date().toISOString() }], performance: { successRatePercent: 0, averageTokens: 0, averageLatencyMs: 0 } };
    this.prompts.unshift(prompt);
    return structuredClone(prompt);
  }
  update(id: string, value: unknown): Prompt {
    this.assertMockAvailable();
    const input = checkedInput(value);
    const prompt = this.find(id);
    if (prompt.versions.length >= 100) throw new PlatformError(409, 'MOCK_VERSION_LIMIT', 'Mock prompt version capacity is reached.');
    const version = prompt.versions.length + 1;
    const next = { ...prompt, ...input, versions: [...prompt.versions, { version, content: input.content, createdAt: new Date().toISOString() }] };
    this.prompts[this.prompts.indexOf(prompt)] = next;
    return structuredClone(next);
  }
  delete(id: string): { id: string; deleted: true } {
    this.assertMockAvailable();
    const prompt = this.find(id);
    this.prompts.splice(this.prompts.indexOf(prompt), 1);
    return { id, deleted: true };
  }
  performance(): readonly Pick<Prompt, 'id' | 'name' | 'performance'>[] {
    this.assertMockAvailable();
    return structuredClone(this.prompts.map(({ id, name, performance }) => ({ id, name, performance })));
  }
  private find(id: string): Prompt {
    const prompt = this.prompts.find((item) => item.id === id);
    if (!prompt) throw new PlatformError(404, 'PROMPT_NOT_FOUND', 'Prompt was not found.');
    return prompt;
  }
}
