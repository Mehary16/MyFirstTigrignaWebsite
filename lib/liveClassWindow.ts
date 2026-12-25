export type LiveClassTiming = {
  scheduled_at: string;
  duration_minutes: number;
};

export function isLiveClassStillRelevant(item: LiveClassTiming, nowMs: number) {
  return new Date(item.scheduled_at).getTime() >= nowMs - item.duration_minutes * 60 * 1000;
}

export function filterRelevantLiveClasses<T extends LiveClassTiming>(classes: T[], nowMs: number): T[] {
  return classes.filter((item) => isLiveClassStillRelevant(item, nowMs));
}

export function countRelevantLiveClasses(classes: LiveClassTiming[], nowMs: number) {
  return filterRelevantLiveClasses(classes, nowMs).length;
}