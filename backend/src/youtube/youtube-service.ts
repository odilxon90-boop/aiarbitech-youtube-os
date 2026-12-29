import { randomUUID } from 'node:crypto';
import { PlatformError } from '../shared/platform-error.js';
import type { YouTubeChannelMetadata, YouTubeUploadInput, YouTubeVideoSummary } from './youtube-real-client.js';

type FixtureMetadata = YouTubeChannelMetadata & { mockOnly: true; networkRequestPerformed: false };
type FixtureVideo = YouTubeVideoSummary & { mockOnly: true; networkRequestPerformed: false };

export class YouTubeService {
  // The runtime has no verified per-creator OAuth channel binding yet. Credentials
  // present in environment variables are not authorization to read or upload.
  constructor(_source: NodeJS.ProcessEnv = process.env, private readonly mockOnly = false) {}

  status() {
    return {
      status: 'DEGRADED',
      mode: this.mockOnly ? 'MOCK_FALLBACK' : 'NOT_VERIFIED',
      readConfigured: false,
      uploadConfigured: false,
      fallbackEnabled: this.mockOnly,
      mockOnly: this.mockOnly,
      realUploadEnabled: false,
      checkedAt: new Date().toISOString(),
    };
  }

  private requireFixture(): void {
    if (!this.mockOnly) throw new PlatformError(503, 'YOUTUBE_BINDING_NOT_VERIFIED', 'Verified creator-specific YouTube authorization is not available. No external request was performed.', true);
  }

  private checkChannel(channelId: string): void {
    if (typeof channelId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(channelId)) {
      throw new PlatformError(400, 'INVALID_YOUTUBE_CHANNEL', 'A bounded channel identifier is required.');
    }
  }

  async getChannelMetadata(channelId: string): Promise<FixtureMetadata> {
    this.requireFixture(); this.checkChannel(channelId);
    return {
      channelId,
      title: `Mock Channel ${channelId}`,
      description: 'Synthetic channel fixture; not YouTube data.',
      subscriberCount: 120000, viewCount: 8400000, videoCount: 240,
      uploadsPlaylistId: null, thumbnailUrl: null, fetchedAt: new Date().toISOString(),
      mockOnly: true, networkRequestPerformed: false,
    };
  }

  async listVideos(channelId: string, maxResults = 10): Promise<readonly FixtureVideo[]> {
    this.requireFixture(); this.checkChannel(channelId);
    if (!Number.isInteger(maxResults) || maxResults < 1 || maxResults > 50) throw new PlatformError(400, 'INVALID_VIDEO_QUERY', 'maxResults must be between 1 and 50.');
    const fixture: FixtureVideo = { videoId: `fixture-${channelId}-video-1`, title: 'Mock Creator Growth Playbook', description: 'Synthetic video fixture; not YouTube data.', publishedAt: '2026-01-01T00:00:00.000Z', viewCount: 45000, likeCount: 2400, commentCount: 180, thumbnailUrl: null, mockOnly: true, networkRequestPerformed: false };
    return [fixture].slice(0, maxResults);
  }

  async uploadVideo(input: YouTubeUploadInput) {
    this.requireFixture(); this.checkChannel(input.channelId);
    if (input.privacyStatus !== undefined && input.privacyStatus !== 'private') {
      throw new PlatformError(400, 'YOUTUBE_PRIVATE_PILOT_ONLY', 'Only a private pilot can be prepared.');
    }
    return {
      channelId: input.channelId, title: input.title,
      state: 'DEMO_ONLY' as const, uploaded: false as const,
      videoId: null, uploadId: null, publishedAt: null,
      fixtureReceiptId: randomUUID(), privacyStatus: 'private' as const,
      mockOnly: true as const, networkRequestPerformed: false as const,
    };
  }
}
