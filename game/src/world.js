// The world of Emberwild: a valley clearing with a pond, pine trees,
// boulders, berry bushes and wildflowers, all placed by a seeded RNG.
// Resources remember their hits and regrow, so gathering is a real loop.
import { CONFIG } from './config.js';
import { makeRng, range, distance } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const { worldWidth: W, worldHeight: H } = CONFIG;
  const pond = { x: W * 0.72, y: H * 0.3, radius: 150 };
  const clearing = { x: W * 0.5, y: H * 0.52 };

  function farFromPond(x, y, margin) {
    return distance(x, y, pond.x, pond.y) > pond.radius + margin;
  }
  function scatter(count, minGap, avoidPondMargin) {
    const points = [];
    let guard = 0;
    while (points.length < count && guard < count * 60) {
      guard++;
      const x = range(rng, 90, W - 90);
      const y = range(rng, 90, H - 90);
      if (!farFromPond(x, y, avoidPondMargin)) continue;
      if (distance(x, y, clearing.x, clearing.y) < 130) continue;
      if (points.some((p) => distance(x, y, p.x, p.y) < minGap)) continue;
      points.push({ x, y });
    }
    return points;
  }

  const trees = scatter(CONFIG.resources.treeCount, 95, 60).map((p) => ({
    ...p, kind: 'tree', hits: CONFIG.resources.treeWood, maxHits: CONFIG.resources.treeWood,
    sway: rng() * Math.PI * 2, size: range(rng, 0.9, 1.25),
  }));
  const rocks = scatter(CONFIG.resources.rockCount, 110, 40).map((p) => ({
    ...p, kind: 'rock', hits: CONFIG.resources.rockStone, maxHits: CONFIG.resources.rockStone,
    size: range(rng, 0.8, 1.3), shade: rng(),
  }));
  const bushes = scatter(CONFIG.resources.bushCount, 100, 50).map((p) => ({
    ...p, kind: 'bush', berries: CONFIG.resources.bushBerries,
    maxBerries: CONFIG.resources.bushBerries, regrow: 0, size: range(rng, 0.9, 1.2),
  }));
  const flowers = scatter(90, 45, 20).map((p) => ({
    ...p, petal: Math.floor(rng() * 4), size: range(rng, 0.7, 1.2),
  }));
  const grassTufts = scatter(260, 30, 0).map((p) => ({
    ...p, lean: range(rng, -0.4, 0.4), size: range(rng, 0.7, 1.3),
  }));

  return {
    seed, pond, clearing, trees, rocks, bushes, flowers, grassTufts,
    // Every gatherable node, nearest first, within reach of (x, y).
    nodesNear(x, y, reach) {
      const all = [];
      for (const t of trees) if (t.hits > 0) all.push(t);
      for (const r of rocks) if (r.hits > 0) all.push(r);
      for (const b of bushes) if (b.berries > 0) all.push(b);
      return all
        .map((n) => ({ node: n, d: distance(x, y, n.x, n.y) }))
        .filter((e) => e.d < reach)
        .sort((a, b) => a.d - b.d);
    },
    // Regrow bushes over time; stumps stay until the next dawn.
    update(dt, isDawn) {
      for (const b of bushes) {
        if (b.berries < b.maxBerries) {
          b.regrow += dt;
          if (b.regrow >= CONFIG.resources.bushRegrowSeconds) {
            b.berries = b.maxBerries;
            b.regrow = 0;
          }
        }
      }
      if (isDawn) {
        for (const t of trees) t.hits = t.maxHits;
        for (const r of rocks) r.hits = r.maxHits;
      }
    },
  };
}
