// Public preview has no identity transport, token store or runtime enable switch.
export function previewIdentity(): { status: 'disabled'; message: string } {
  return {
    status: 'disabled',
    message: 'Not available until an approved Identity integration is configured. No data was sent.',
  };
}
