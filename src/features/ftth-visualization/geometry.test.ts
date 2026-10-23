import { describe, expect, it } from 'vitest';
import { continuousRoute, feederPath, ports, project, routesFor, type Point3 } from './geometry';

function start(path: string) {
  const coordinates = path.match(/^M([-\d.]+) ([-\d.]+)/);
  return coordinates ? [Number(coordinates[1]), Number(coordinates[2])] : null;
}

function end(path: string) {
  const coordinates = path.match(/([-\d.]+) ([-\d.]+)$/);
  return coordinates ? [Number(coordinates[1]), Number(coordinates[2])] : null;
}

describe('physical selected route geometry', () => {
  it('uses the same endpoints at every cable and component interface', () => {
    for (const secondSplitter of [false, true]) {
      const segments = Object.values(routesFor(secondSplitter));
      for (let index = 1; index < segments.length; index += 1) {
        expect(start(segments[index]!)).toEqual(end(segments[index - 1]!));
      }
    }
  });

  it('makes the feeder reserve part of one continuous feeder, not a branch', () => {
    expect(feederPath.match(/M/g)).toHaveLength(1);
    expect(start(feederPath)).toEqual(project(ports.exit));
    expect(end(feederPath)).toEqual(project(ports.closureIn));
    expect(feederPath.match(/C/g)).toHaveLength(3);
  });

  it('has one complete OLT-to-ONT path and routes through an optional NAP splitter', () => {
    const direct = routesFor(false);
    const cascaded = routesFor(true);
    expect(cascaded.nap).not.toBe(direct.nap);
    for (const paths of [direct, cascaded]) {
      const route = continuousRoute(paths);
      expect(route.match(/M/g)).toHaveLength(1);
      expect(start(route)).toEqual(project(ports.olt));
      expect(end(route)).toEqual(project(ports.ont));
      expect(route).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it('projects a vertical mast vertically and equal horizontal axes symmetrically', () => {
    const origin = project([0, 0, 0]);
    const vertical = project([0, 0, 10]);
    expect(vertical[0]).toBe(origin[0]);
    expect(vertical[1]).toBe(origin[1] - 10);
    const x = project([10, 0, 0]);
    const y = project([0, 10, 0]);
    expect(x[1]).toBe(y[1]);
    expect(x[0] - origin[0]).toBeCloseTo(origin[0] - y[0]);
    Object.values(ports).forEach((port) =>
      expect(project(port as Point3).every(Number.isFinite)).toBe(true),
    );
  });
});
