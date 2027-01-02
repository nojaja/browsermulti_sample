import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildRailArcLengths,
  isOutsideSafeArea,
  projectTrainArcDistance,
  type RailPlayableBounds,
  type RailTrack,
  resolveRailSpawn,
  sampleRailTrackAtDistance,
} from '../../../../src/domain/rail/trainTracks';
import type { MapProject } from '../../../../src/domain/schema/mapSchema';
import { JRE_IKST_010_01_MML, parseDepartureMml } from '../../../../src/game-app/engine/audio/DepartureMml';
import {
  ATOS_CHIME_NOTES,
  computeTrainChimeGain,
  TRAIN_CHIME_MAX_DISTANCE,
  TRAIN_CHIME_MAX_GAIN,
} from '../../../../src/game-app/engine/audio/TrainChimeAudio';
import { TrainRailController } from '../../../../src/game-app/game/systems/vehicle/TrainRailController';
import { RailVehicle } from '../../../../src/game-app/game/VehicleActor';
import type { IWorldState } from '../../../../src/game-app/game/WorldTypes';
import { buildRailEdgeTracks } from '../../../../src/map/V3RuntimeBridge';

const BOUNDS: RailPlayableBounds = {
  hasBorder: true,
  minX: 200,
  maxX: 600,
  minY: 200,
  maxY: 600,
};

/**
 * テスト用の最小限ワールド状態モックを生成する。
 * @param track 路線定義
 * @param bounds セーフエリア境界
 * @returns モックワールドと列車インスタンス
 */
function createMockWorld(
  track: RailTrack,
  bounds: RailPlayableBounds = BOUNDS,
): {
  world: IWorldState;
  rail: RailVehicle;
} {
  const spawn = resolveRailSpawn(track, bounds);
  const startPt = track.points[spawn.startIndex];
  const rail = new RailVehicle('train', 'rail_1', 1, startPt.x, startPt.y, 0);
  rail.active = true;
  rail.trackId = track.id;
  rail.waypointIndex = spawn.nextWaypointIndex;
  rail.direction = spawn.direction;
  rail.elevationZ = startPt.z;

  const world = {
    map: {
      railTracks: [track],
      trainLoopWaypoints: [],
      trainStations: [],
      playableBounds: bounds,
    },
    /** @returns モック列車 */
    getRailVehicle: () => rail,
    /** @returns モック列車配列 */
    getRailVehicles: () => [rail],
  } as unknown as IWorldState;

  return { world, rail };
}

describe('trainTracks domain helpers', () => {
  it('detects points outside the safe area when border is enabled', () => {
    expect(isOutsideSafeArea(100, 300, BOUNDS)).toBe(true);
    expect(isOutsideSafeArea(400, 400, BOUNDS)).toBe(false);
    expect(isOutsideSafeArea(100, 300, { ...BOUNDS, hasBorder: false })).toBe(false);
  });

  it('spawns from the outside terminal when only one end is outside safe area', () => {
    const endOutside: RailTrack = {
      id: 't1',
      closed: false,
      points: [
        { x: 445, y: 411, z: 10 },
        { x: 474, y: 815, z: 10 },
      ],
    };
    const spawn = resolveRailSpawn(endOutside, BOUNDS);
    expect(spawn).toEqual({ startIndex: 1, nextWaypointIndex: 0, direction: -1 });

    const startOutside: RailTrack = {
      id: 't2',
      closed: false,
      points: [
        { x: 50, y: 400, z: 10 },
        { x: 400, y: 400, z: 10 },
      ],
    };
    expect(resolveRailSpawn(startOutside, BOUNDS)).toEqual({ startIndex: 0, nextWaypointIndex: 1, direction: 1 });
  });

  it('spawns from index 0 when both ends are outside safe area', () => {
    const bothOut: RailTrack = {
      id: 't_cross',
      closed: false,
      points: [
        { x: 16, y: 357 },
        { x: 753, y: 374 },
      ],
    };
    expect(resolveRailSpawn(bothOut, BOUNDS)).toEqual({ startIndex: 0, nextWaypointIndex: 1, direction: 1 });
  });

  it('samples car poses and marks cars past open-line endpoints as out of bounds', () => {
    const track: RailTrack = {
      id: 'line',
      closed: false,
      points: [
        { x: 0, y: 0, z: 10 },
        { x: 100, y: 0, z: 20 },
      ],
    };
    const { cumulative, totalLength } = buildRailArcLengths(track.points, track.closed);
    expect(totalLength).toBe(100);
    expect(projectTrainArcDistance(track, cumulative, 50, 0, 1, 1)).toBeCloseTo(50, 5);

    const mid = sampleRailTrackAtDistance(track, cumulative, totalLength, 50, 1);
    expect(mid.inBounds).toBe(true);
    expect(mid.x).toBeCloseTo(50, 5);
    expect(mid.z).toBeCloseTo(15, 5);

    const before = sampleRailTrackAtDistance(track, cumulative, totalLength, -20, 1);
    expect(before.inBounds).toBe(false);
  });
});

describe('TrainRailController terminal turnaround and chime triggers', () => {
  it('approaches an inside terminal with ATOS chime, stops, reverses, and triggers departure melody', () => {
    const track: RailTrack = {
      id: 'shibuya_stub',
      closed: false,
      points: [
        { x: 400, y: 400, z: 12 }, // セーフエリア内終点
        { x: 400, y: 700, z: 12 }, // セーフエリア外スポーン端
      ],
    };
    const { world, rail } = createMockWorld(track);
    const ctrl = new TrainRailController(world);

    // 終点（400, 400）へ向けて進行
    for (let i = 0; i < 400; i++) {
      ctrl.updateTrain(0.1);
      if (rail.stationPhase === 'platform') break;
    }

    expect(rail.approachChimeSeq).toBe(1);
    expect(rail.stationPhase).toBe('platform');
    expect(rail.direction).toBe(1); // 終点で反転して外側（index 1）へ向かう
    expect(rail.waypointIndex).toBe(1);
    expect(rail.departureMelodySeq).toBe(0);

    // 停車時間が終了すると発車メロディ発火
    ctrl.updateTrain(3.1);
    expect(rail.stationPhase).toBe('exit');
    expect(rail.departureMelodySeq).toBe(1);
  });

  it('respawns from opposite outside endpoint when both ends are outside safe area', () => {
    const track: RailTrack = {
      id: 'cross_line',
      closed: false,
      points: [
        { x: 100, y: 350, z: 12 },
        { x: 700, y: 350, z: 12 },
      ],
    };
    const { world, rail } = createMockWorld(track);
    const ctrl = new TrainRailController(world);

    rail.x = 699;
    rail.speed = 28;
    ctrl.updateTrain(0.1);

    expect(rail.x).toBe(100);
    expect(rail.waypointIndex).toBe(1);
    expect(rail.direction).toBe(1);
    expect(rail.stationPhase).toBe('cruise');
  });
});

describe('TrainChimeAudio synthesis data', () => {
  it('computes distance attenuation for train chimes', () => {
    expect(computeTrainChimeGain(0)).toBeCloseTo(TRAIN_CHIME_MAX_GAIN, 5);
    expect(computeTrainChimeGain(TRAIN_CHIME_MAX_DISTANCE)).toBe(0);
    expect(computeTrainChimeGain(TRAIN_CHIME_MAX_DISTANCE + 50)).toBe(0);
    expect(computeTrainChimeGain(50)).toBeGreaterThan(computeTrainChimeGain(80));
  });

  it('defines 7 ATOS chime notes with staccato 6th note', () => {
    expect(ATOS_CHIME_NOTES).toHaveLength(7);
    expect(ATOS_CHIME_NOTES[5].isStaccato).toBe(true);
    expect(ATOS_CHIME_NOTES[6].isStaccato).toBe(false);
  });

  it('parses JRE-IKST-010-01 MML into multi-track note events', () => {
    const parsed = parseDepartureMml(JRE_IKST_010_01_MML);
    expect(parsed.bpm).toBe(112);
    expect(parsed.totalSteps).toBeGreaterThanOrEqual(52);
    expect(parsed.events.length).toBeGreaterThan(60);
    const tracks = new Set(parsed.events.map((e) => e.trackIndex));
    expect(tracks.size).toBe(6);
  });
});

describe('shibuya v3 map rail tracks', () => {
  it('extracts up/down tracks of both viaduct lines with elevated Z and opposite running directions', () => {
    const raw = fs.readFileSync(path.join(process.cwd(), 'assets/map/v3/shibuya.json'), 'utf8');
    const project = JSON.parse(raw) as MapProject;
    const tracks = buildRailEdgeTracks(project);

    expect(tracks).toHaveLength(4);
    for (const track of tracks) {
      expect(track.points.length).toBeGreaterThanOrEqual(2);
      expect(track.points[0].z).toBeGreaterThan(5);
    }

    // 南北の線は北端がセーフエリアの中、南端が外。上りは中から、下りは外から走り始める
    const startsOutside = ['e_mxb78o7v#1', 'e_mxb78o7v#2'].map((id) => {
      const track = tracks.find((t) => t.id === id);
      if (!track) return null;
      const start = track.points[resolveRailSpawn(track, BOUNDS).startIndex];
      return isOutsideSafeArea(start.x, start.y, BOUNDS);
    });
    expect(startsOutside).toEqual([false, true]);
  });
});
