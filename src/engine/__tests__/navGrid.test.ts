import { describe, expect, it } from 'vitest';
import { NavGrid } from '../navGrid';
import { buildSceneObstacles, WORLD_SCENES } from '../../data/worldScenes';

describe('NavGrid A* & Elevation Collision', () => {
  const starlight = WORLD_SCENES.starlight_town;
  const obs = buildSceneObstacles(starlight);
  const grid = new NavGrid({
    worldW: starlight.worldW,
    worldD: starlight.worldD,
    minZ: starlight.minZ,
    maxZ: starlight.maxZ,
    getGroundY: starlight.getGroundY,
    rectObstacles: obs.rectObstacles,
    circleObstacles: obs.circleObstacles,
  });

  it('blocks WASD from walking straight off upper terrace cliff away from stairs', () => {
    const res = grid.resolveStep(-8, -5.5, -8, -4.5);
    expect(res.z).toBeCloseTo(-5.5, 2);
  });

  it('allows smooth walking down central stairs connecting upper and mid terrace', () => {
    const res = grid.resolveStep(0, -5.5, 0, -5.2);
    expect(res.z).toBeCloseTo(-5.2, 2);
  });

  it('finds an A* path from Home door to Fishing Pier routing through the central stairs', () => {
    const path = grid.findPath(-11.5, -8.0, 4.2, 8.2);
    expect(path.length).toBeGreaterThan(2);
    const passesUpperStairs = path.some((p) => Math.abs(p.x) <= 2.8 && p.z > -6.0 && p.z < -2.5);
    expect(passesUpperStairs).toBe(true);
  });
});
