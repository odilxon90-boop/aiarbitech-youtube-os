import test from 'node:test';
import assert from 'node:assert/strict';
import { YouTubeService } from '../src/youtube/youtube-service.ts';
import { YouTubeRealClient } from '../src/youtube/youtube-real-client.ts';
const input={channelId:'synthetic-channel',title:'Original silent test',description:'Fixture',mimeType:'video/mp4',content:Uint8Array.from([0,1,2])};
const secureUrl='https://www.googleapis.com/upload/youtube/v3/videos?upload_id=synthetic-capability';
const json=(value)=>new Response(JSON.stringify(value),{status:200});
function scenario({channel=input.channelId, location=secureUrl, receipt={id:'ABCDEFGHIJK',snippet:{channelId:input.channelId},status:{privacyStatus:'private'}}}={}){
 const calls=[];
 const fetchImpl=async (url,init)=>{calls.push({url:String(url),init});
  if(calls.length===1)return json({items:[{id:channel}]});
  if(calls.length===2)return new Response(null,{status:200,headers:{Location:location}});
  if(calls.length===3)return json(receipt);
  throw new Error('Unexpected fetch');
 };
 const client=new YouTubeRealClient({accessToken:'synthetic-credential',fetchImpl});
 return {client,calls};
}
test('misleading production fallback is unavailable even if a credential is present',async()=>{
 const service=new YouTubeService({YOUTUBE_ACCESS_TOKEN:'synthetic-credential'});
 assert.equal(service.status().realUploadEnabled,false);
 assert.equal(service.status().fallbackEnabled,false);
 await assert.rejects(service.uploadVideo(input),{code:'YOUTUBE_BINDING_NOT_VERIFIED'});
 await assert.rejects(service.getChannelMetadata(input.channelId),{code:'YOUTUBE_BINDING_NOT_VERIFIED'});
 await assert.rejects(service.listVideos(input.channelId),{code:'YOUTUBE_BINDING_NOT_VERIFIED'});
});
test('explicit test simulation returns no video ID or publication time',async()=>{
 const service=new YouTubeService({},true);
 const result=await service.uploadVideo(input),other=await service.uploadVideo(input);
 assert.equal(result.state,'DEMO_ONLY');assert.equal(result.uploaded,false);
 assert.equal(result.videoId,null);assert.equal(result.uploadId,null);assert.equal(result.publishedAt,null);
 assert.equal(result.networkRequestPerformed,false);assert.notEqual(result.fixtureReceiptId,other.fixtureReceiptId);
 assert.equal((await service.getChannelMetadata(input.channelId)).mockOnly,true);
 await assert.rejects(service.uploadVideo({...input,privacyStatus:'public'}),{code:'YOUTUBE_PRIVATE_PILOT_ONLY'});
});
test('private pilot client rejects mismatched OAuth channel before initiating upload',async()=>{
 const {client,calls}=scenario({channel:'wrong-channel'});
 await assert.rejects(client.uploadVideo(input),{code:'YOUTUBE_CHANNEL_NOT_AUTHORIZED'});
 assert.equal(calls.length,1);assert.match(calls[0].url,/mine=true/);
});
test('explicit private default and validated receipt without upload-session capability',async()=>{
 const {client,calls}=scenario();
 const result=await client.uploadVideo(input);
 assert.equal(result.uploaded,true);assert.equal(result.videoId,'ABCDEFGHIJK');
 assert.equal(result.privacyStatus,'private');assert.equal(result.publishedAt,null);
 assert.equal(result.uploadId,result.videoId);
 assert.equal(JSON.stringify(result).includes('synthetic-capability'),false);
 assert.equal(JSON.parse(calls[1].init.body).status.privacyStatus,'private');
 assert.equal(calls[1].init.redirect,'error');assert.equal(calls[2].init.redirect,'error');
});
test('refuses public/unlisted and does not send OAuth bearer to an untrusted upload host',async()=>{
 const {client,calls}=scenario({location:'https://untrusted.invalid/upload/youtube/v3/videos?upload_id=x'});
 await assert.rejects(client.uploadVideo({...input,privacyStatus:'unlisted'}),{code:'YOUTUBE_PRIVATE_PILOT_ONLY'});
 assert.equal(calls.length,0);
 await assert.rejects(client.uploadVideo(input),{code:'YOUTUBE_UPLOAD_SESSION_INVALID'});
 assert.equal(calls.length,2);
});
test('does not fabricate success when receipt ID, channel, or privacy is missing or mismatched',async()=>{
 for(const receipt of [{snippet:{channelId:input.channelId},status:{privacyStatus:'private'}},{id:'ABCDEFGHIJK',snippet:{channelId:'wrong-channel'},status:{privacyStatus:'private'}},{id:'ABCDEFGHIJK',snippet:{channelId:input.channelId},status:{privacyStatus:'public'}}]){
  const {client}=scenario({receipt});
  await assert.rejects(client.uploadVideo(input),{code:'YOUTUBE_UPLOAD_RECEIPT_UNVERIFIED'});
 }
});
test('provider errors and network exceptions do not expose signed session IDs or credentials',async()=>{
 const client=new YouTubeRealClient({accessToken:'synthetic-credential',fetchImpl:async()=>{throw Error('synthetic-credential and private-session');}});
 await assert.rejects(client.uploadVideo(input),error=>error.code==='YOUTUBE_API_UNAVAILABLE'&&!error.message.includes('synthetic-credential')&&!error.message.includes('private-session'));
});
