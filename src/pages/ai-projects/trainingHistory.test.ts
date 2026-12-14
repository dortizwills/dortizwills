import { describe, expect, it } from 'vitest';
import { FIRST_RACE, resultPace, suppliedVideo, replayWeek, closestActivity } from './trainingHistory';

describe('completed plan replay week', () => {
  it('shows week 4 during the week of Dec 7, 2026', () => {
    expect(replayWeek(new Date(2026, 11, 7), 17)).toBe(4);
    expect(replayWeek(new Date(2026, 11, 11, 15), 17)).toBe(4);
    expect(replayWeek(new Date(2026, 11, 13, 23), 17)).toBe(4);
  });
  it('moves to the next week each Monday', () => {
    expect(replayWeek(new Date(2026, 11, 14), 17)).toBe(5);
    expect(replayWeek(new Date(2027, 0, 4), 17)).toBe(8);
  });
  it('stays within the plan', () => {
    expect(replayWeek(new Date(2026, 10, 1), 17)).toBe(1);
    expect(replayWeek(new Date(2028, 0, 1), 17)).toBe(17);
  });
});

describe('closest activity in the week', () => {
  const days = ['Mon', 'Wed', 'Sat'];
  it('highlights today when there is a workout today', () => {
    expect(closestActivity(days, new Date(2026, 11, 9))).toEqual({ index: 1, kind: 'today' });
  });
  it('points to the closer upcoming day', () => {
    expect(closestActivity(days, new Date(2026, 11, 11))).toEqual({ index: 2, kind: 'next' });
  });
  it('prefers the upcoming day on a tie', () => {
    expect(closestActivity(days, new Date(2026, 11, 8))).toEqual({ index: 1, kind: 'next' });
  });
  it('falls back to the most recent day when it is closer', () => {
    expect(closestActivity(days, new Date(2026, 11, 10))).toEqual({ index: 1, kind: 'last' });
    expect(closestActivity(days, new Date(2026, 11, 13))).toEqual({ index: 2, kind: 'last' });
  });
});

describe('supplied exercise tutorials', () => {
  const cases = [
    ['Romanian deadlift (hand weights)', 'hu3jRvTc_po'],
    ['Bent-over row (hand weights)', 'zX3fUdpVytU'],
    ['Banded pull-apart', 'U2aKexwAWfM'],
    ['Overhead press (hand weights)', 'x07lGDeVlBw'],
    ['Dead bug', 'wCg6qs5L3-U'],
    ['Banded Pallof press', 'FJjzngyrXwY'],
    ['Figure-four glute stretch 60s each', 'YtjfdYDPKlk'],
    ['Pigeon pose 90s each', 'UUQtVmzes4k'],
    ['IT band stretch 60s each', 'ouuRZnHRKus'],
    ['Pre-race: leg swings, hip circles, 5 min', 'Odx8JXVNBdI'],
  ];
  it.each(cases)('maps %s to the supplied video', (exercise, id) => {
    expect(suppliedVideo(exercise)?.url).toBe(`https://www.youtube.com/shorts/${id}`);
  });
});

describe('race history', () => {
  it('uses only the reported sub-12-minute result without inventing dates or finishes', () => {
    expect(FIRST_RACE.pace).toBe('Under 12:00 / mile');
    expect(FIRST_RACE.date).toBeUndefined();
    expect(FIRST_RACE.finish).toBeUndefined();
  });
  it('calculates pace from actual distance instead of assuming 13.1 miles', () => {
    expect(resultPace('2:29:30', '13.3')).toBe('11:14 / mile');
    expect(resultPace('2:29:30', '13.1')).toBe('11:25 / mile');
  });
  it('rejects invalid times and distances', () => {
    expect(resultPace('2:99:00', '13.1')).toBeNull();
    expect(resultPace('2:29:30', '0')).toBeNull();
  });
});