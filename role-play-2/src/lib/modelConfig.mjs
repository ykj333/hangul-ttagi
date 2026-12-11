export function getRealtimeModel() {
  return process.env.OPENAI_REALTIME_MODEL?.trim() || 'gpt-realtime-2.1';
}

export function getImageModel() {
  return process.env.OPENAI_IMAGE_MODEL?.trim() || 'gpt-image-2.6-sunburst';
}
