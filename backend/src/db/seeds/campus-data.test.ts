import { describe, expect, it } from 'vitest';
import { buildCampusRows } from './campus-data.js';

describe('buildCampusRows', () => {
  const { roomRows } = buildCampusRows();
  const onFloor = (id: string) => roomRows.filter((r) => r.floorId === id);

  it('C1 keeps 6 bookable rooms', () => {
    const rows = onFloor('floor-c-1');
    expect(rows).toHaveLength(6);
    expect(rows.every((r) => !r.isPlaceholder)).toBe(true);
  });

  it('C2 has 7 bookable rooms with the expected signatures and types', () => {
    const rows = onFloor('floor-c-2');
    expect(rows.map((r) => r.signature)).toEqual([
      'C201/202',
      'C204/206',
      'C205',
      'C209',
      'C210',
      'C212',
      'C213',
    ]);
    expect(rows.every((r) => !r.isPlaceholder)).toBe(true);
    expect(rows.filter((r) => r.roomType === 'LECTURE')).toHaveLength(2);
    expect(rows.filter((r) => r.roomType === 'EXERCISE')).toHaveLength(5);
    expect(rows.find((r) => r.roomType === 'EXERCISE')?.name).toBe('Sala ćwiczeń');
  });

  it('C3 has 7 bookable rooms with the expected signatures and types', () => {
    const rows = onFloor('floor-c-3');
    expect(rows.map((r) => r.signature)).toEqual([
      'C301/302',
      'C304/306',
      'C303',
      'C309',
      'C310',
      'C312',
      'C313',
    ]);
    expect(rows.every((r) => !r.isPlaceholder)).toBe(true);
    expect(rows.filter((r) => r.roomType === 'LECTURE')).toHaveLength(2);
    expect(rows.filter((r) => r.roomType === 'EXERCISE')).toHaveLength(5);
  });

  it('building D floors are placeholders', () => {
    for (const id of ['floor-d-0', 'floor-d-1']) {
      const rows = onFloor(id);
      expect(rows).toHaveLength(6);
      expect(rows.every((r) => r.isPlaceholder)).toBe(true);
    }
  });

  it('signatures and ids are unique', () => {
    expect(new Set(roomRows.map((r) => r.signature)).size).toBe(roomRows.length);
    expect(new Set(roomRows.map((r) => r.id)).size).toBe(roomRows.length);
  });
});
