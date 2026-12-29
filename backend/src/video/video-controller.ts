import type { FastifyRequest } from 'fastify';
import { requirePermission } from '../shared/auth.js';
import { PlatformError } from '../shared/errors.js';
import type { VideoService } from './video-service.js';

export class VideoController {
  constructor(private readonly service: VideoService) {}

  ideas(request: FastifyRequest<{ Querystring: { genre?: string } }>) {
    requirePermission(request, 'video:read');
    if (request.query.genre !== undefined && (typeof request.query.genre!=='string'||request.query.genre.trim() === '')) {
      throw new PlatformError(400, 'INVALID_VIDEO_IDEA_QUERY', 'genre must not be blank.');
    }
    return { ideas: this.service.ideas(request.query.genre) };
  }

  script(request: FastifyRequest<{ Params: { scriptId: string } }>) {
    const owner=requirePermission(request, 'video:read').subject;
    const script = this.service.getScript(owner,request.params.scriptId);
    if (!script) {
      throw new PlatformError(404, 'NOT_FOUND', `Script ${request.params.scriptId} was not found.`);
    }
    return script;
  }

  generate(request: FastifyRequest<{ Body: { topic?: string; style?: string; length?: string } }>) {
    const owner=requirePermission(request, 'video:write').subject;
    const text=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max?value.trim():undefined;
    const topic = text(request.body?.topic,1024);
    const style = text(request.body?.style,128);
    const length = text(request.body?.length,64);
    if (!topic || !style || !length) {
      throw new PlatformError(400, 'BAD_REQUEST', 'topic, style, and length are required.');
    }
    return { script: this.service.generateScript(owner,topic, style, length) };
  }

  projects(request: FastifyRequest) {
    const owner=requirePermission(request, 'video:read').subject;
    return { projects: this.service.listProjects(owner) };
  }

  project(request: FastifyRequest<{ Params: { projectId: string } }>) {
    const owner=requirePermission(request, 'video:read').subject;
    const project = this.service.getProject(owner,request.params.projectId);
    if (!project) {
      throw new PlatformError(404, 'NOT_FOUND', `Project ${request.params.projectId} was not found.`);
    }
    return project;
  }
}
