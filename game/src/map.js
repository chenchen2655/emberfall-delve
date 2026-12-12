// map.js — The run's room map. One clear job: generate the branching map and
// track where the player is. 8 floors of choices, then the boss on floor 9.
export const MAP_ROWS = 8;

function nodeId(row, col) {
  return `r${row}c${col}`;
}

export function generateMap(rng) {
  const rows = [];
  for (let row = 0; row < MAP_ROWS; row++) {
    const count = row === 0 ? 2 : 3;
    const nodes = [];
    for (let col = 0; col < count; col++) {
      let type;
      if (row === 0) {
        type = 'battle';
      } else if (row === 3 || row === 6) {
        type = rng.pick(['battle', 'battle', 'elite', 'rest', 'event']);
      } else {
        type = rng.pick(['battle', 'battle', 'battle', 'elite', 'rest', 'event']);
      }
      // Never put two rest sites in a row on the same row.
      if (type === 'rest' && nodes.some((n) => n.type === 'rest')) type = 'battle';
      nodes.push({ id: nodeId(row, col), row, col, type, links: [], done: false });
    }
    rows.push(nodes);
  }
  // Boss row: a single boss node.
  rows.push([{ id: 'boss', row: MAP_ROWS, col: 1, type: 'boss', links: [], done: false }]);

  // Link each node to 1-2 nodes in the next row, so every node has a way on.
  for (let row = 0; row < rows.length - 1; row++) {
    const cur = rows[row];
    const next = rows[row + 1];
    for (const node of cur) {
      if (next.length === 1) {
        node.links = [next[0].id];
        continue;
      }
      // Prefer the node straight ahead, sometimes also a neighbour.
      const ahead = Math.min(node.col, next.length - 1);
      const links = [next[ahead].id];
      if (rng.chance(0.45)) {
        const other = rng.pick(next.filter((n) => n.id !== links[0]));
        if (other) links.push(other.id);
      }
      node.links = links;
    }
    // Every node in the next row must be reachable from somewhere.
    for (const n of next) {
      if (!cur.some((c) => c.links.includes(n.id))) {
        const nearest = cur.reduce((best, c) =>
          Math.abs(c.col - n.col) < Math.abs(best.col - n.col) ? c : best, cur[0]);
        nearest.links.push(n.id);
      }
    }
  }
  return { rows, currentRow: 0, currentId: null };
}

export function availableNodes(map) {
  if (map.currentId === null) return map.rows[0];
  const cur = findNode(map, map.currentId);
  return cur.links.map((id) => findNode(map, id));
}

export function findNode(map, id) {
  for (const row of map.rows) {
    const n = row.find((x) => x.id === id);
    if (n) return n;
  }
  return null;
}
