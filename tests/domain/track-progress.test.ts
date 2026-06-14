import { describe, it, expect } from 'vitest';
import {
  areGatesSatisfied,
  isHumanTrackComplete,
  isStepUnlocked,
  computeStepProgress,
  nextBlockedStep,
} from '@/domain/track-progress';
import type { Project, StepState, Track } from '@/types/project';

const track = (over: Partial<Track> = {}): Track => ({
  startWeek: 1, durationWeeks: 2, progress: 0, status: 'pending',
  gates: [], ...over,
});

const stepState = (ai: Partial<Track> = {}, human: Partial<Track> = {}): StepState => ({
  aiTrack: track(ai), humanTrack: track(human),
});

const project = (steps: Partial<Record<string, StepState>>): Project => ({
  schemaVersion: '1.0', id: 'p1', title: 't', field: '', targetVenue: '',
  deadline: '2026-09-01', createdAt: '', updatedAt: '',
  activeStep: 'topic',
  ganttConfig: { totalWeeks: 12, startDate: '2026-06-15' },
  steps: {
    topic: stepState({ gates: [{ id: 'direction_confirmed', label: 'x', checked: false }] }),
    literature: stepState(),
    skeleton: stepState(),
    draft: stepState(),
    review: stepState(),
    final: stepState(),
    ...steps,
  } as Project['steps'],
});

describe('track-progress', () => {
  it('areGatesSatisfied: all gates checked → true', () => {
    const s = stepState({}, { gates: [{ id: 'g1', label: 'x', checked: true }] });
    expect(areGatesSatisfied(s.humanTrack)).toBe(true);
  });

  it('areGatesSatisfied: any gate unchecked → false', () => {
    const s = stepState({}, { gates: [{ id: 'g1', label: 'x', checked: false }] });
    expect(areGatesSatisfied(s.humanTrack)).toBe(false);
  });

  it('isHumanTrackComplete: gates satisfied + status done → true', () => {
    const s = stepState({}, { status: 'done', gates: [{ id: 'g', label: 'x', checked: true }] });
    expect(isHumanTrackComplete(s)).toBe(true);
  });

  it('isHumanTrackComplete: status not done → false', () => {
    const s = stepState({}, { status: 'in_progress', gates: [{ id: 'g', label: 'x', checked: true }] });
    expect(isHumanTrackComplete(s)).toBe(false);
  });

  it('isStepUnlocked: first step always unlocked', () => {
    expect(isStepUnlocked(project({}), 'topic')).toBe(true);
  });

  it('isStepUnlocked: literature unlocked when topic human complete + blocks', () => {
    const p = project({
      topic: stepState({}, { status: 'done', gates: [{ id: 'direction_confirmed', label: 'x', checked: true }] }),
    });
    expect(isStepUnlocked(p, 'literature')).toBe(true);
  });

  it('isStepUnlocked: literature blocked when topic human incomplete', () => {
    const p = project({
      topic: stepState({}, { status: 'in_progress', gates: [{ id: 'direction_confirmed', label: 'x', checked: false }] }),
    });
    expect(isStepUnlocked(p, 'literature')).toBe(false);
  });

  it('isStepUnlocked: draft always unlocked if skeleton done (draft does not block, but next step is draft)', () => {
    const done = { status: 'done' as const, gates: [{ id: 'g', label: 'x', checked: true }] };
    const p = project({
      topic: stepState({}, done),
      literature: stepState({}, done),
      skeleton: stepState({}, done),
    });
    expect(isStepUnlocked(p, 'draft')).toBe(true);
  });

  it('computeStepProgress: average of ai + human progress', () => {
    const s = stepState({ progress: 100 }, { progress: 50 });
    expect(computeStepProgress(s)).toBe(75);
  });

  it('nextBlockedStep: returns first blocked step after given, or null', () => {
    const p = project({
      topic: stepState({}, { status: 'in_progress', gates: [{ id: 'g', label: 'x', checked: false }] }),
    });
    expect(nextBlockedStep(p, 'topic')).toBe('literature');
  });

  it('nextBlockedStep: returns null when all unblocked', () => {
    const done = { status: 'done' as const, gates: [{ id: 'g', label: 'x', checked: true }] };
    const p = project({
      topic: stepState({}, done),
      literature: stepState({}, done),
      skeleton: stepState({}, done),
      review: stepState({}, done),
    });
    expect(nextBlockedStep(p, 'topic')).toBeNull();
  });
});
