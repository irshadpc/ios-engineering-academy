// Validate prerequisite integrity before publishing subject content.
export function validateGraph(lessons) {
  const graph = new Map();
  for (const {id, prerequisites} of lessons) {
    if (graph.has(id)) throw Error(`Duplicate lesson: ${id}`);
    if (new Set(prerequisites).size !== prerequisites.length) throw Error(`Duplicate prerequisite: ${id}`);
    graph.set(id, prerequisites);
  }
  const active = new Set(), done = new Set();
  function visit(id) {
    if (!graph.has(id)) throw Error(`Unknown prerequisite: ${id}`);
    if (active.has(id)) throw Error(`Prerequisite cycle: ${id}`);
    if (done.has(id)) return;
    active.add(id);
    for (const dependency of graph.get(id)) visit(dependency);
    active.delete(id);
    done.add(id);
  }
  for (const id of graph.keys()) visit(id);
}
