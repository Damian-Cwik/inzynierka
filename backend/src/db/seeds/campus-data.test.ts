import { describe, expect, it } from 'vitest';
import { buildCampusRows } from './campus-data.js';

describe('buildCampusRows', () => {
  const { roomRows } = buildCampusRows();
  const onFloor = (id: string) => roomRows.filter((r) => r.floorId === id);

  it('C1 keeps 6 rooms', () => {
    // Arrange
    const floorId = 'floor-c-1';

    // Act
    const rows = onFloor(floorId);

    // Assert
    expect(rows).toHaveLength(6);
  });

  it('C2 has 7 rooms with the expected signatures and types', () => {
    // Arrange
    const floorId = 'floor-c-2';

    // Act
    const rows = onFloor(floorId);

    // Assert
    expect(rows.map((r) => r.signature)).toEqual([
      'C201/202',
      'C204/206',
      'C205',
      'C209',
      'C210',
      'C212',
      'C213',
    ]);
    expect(rows.filter((r) => r.roomType === 'LECTURE')).toHaveLength(2);
    expect(rows.filter((r) => r.roomType === 'EXERCISE')).toHaveLength(5);
    expect(rows.find((r) => r.roomType === 'EXERCISE')?.name).toBe('Sala ćwiczeń');
  });

  it('C3 has 7 rooms with the expected signatures and types', () => {
    // Arrange
    const floorId = 'floor-c-3';

    // Act
    const rows = onFloor(floorId);

    // Assert
    expect(rows.map((r) => r.signature)).toEqual([
      'C301/302',
      'C304/306',
      'C303',
      'C309',
      'C310',
      'C312',
      'C313',
    ]);
    expect(rows.filter((r) => r.roomType === 'LECTURE')).toHaveLength(2);
    expect(rows.filter((r) => r.roomType === 'EXERCISE')).toHaveLength(5);
  });

  it('seeds only building C', () => {
    // Arrange
    const { buildingRows, floorRows } = buildCampusRows();

    // Act
    const buildingCodes = buildingRows.map((b) => b.code);
    const floorIds = floorRows.map((f) => f.id);

    // Assert
    expect(buildingCodes).toEqual(['C']);
    expect(floorIds).toEqual(['floor-c-1', 'floor-c-2', 'floor-c-3']);
    expect(roomRows.every((r) => r.floorId.startsWith('floor-c-'))).toBe(true);
  });

  it('signatures and ids are unique', () => {
    // Arrange
    const total = roomRows.length;

    // Act
    const uniqueSignatures = new Set(roomRows.map((r) => r.signature)).size;
    const uniqueIds = new Set(roomRows.map((r) => r.id)).size;

    // Assert
    expect(uniqueSignatures).toBe(total);
    expect(uniqueIds).toBe(total);
  });
});
