// graphdb.js — Tiny graph database

export class GraphDB {
  constructor() {
    this._nodes = new Map(); // id → { id, labels, properties }
    this._edges = new Map(); // id → { id, from, to, type, properties }
    this._nextNodeId = 0;
    this._nextEdgeId = 0;
  }

  // Node operations
  addNode(labels = [], properties = {}) {
    const id = this._nextNodeId++;
    const node = { id, labels: Array.isArray(labels) ? labels : [labels], properties: { ...properties } };
    this._nodes.set(id, node);
    return id;
  }

  getNode(id) { return this._nodes.get(id) || null; }
  deleteNode(id) { this._edges.forEach((e, eid) => { if (e.from === id || e.to === id) this._edges.delete(eid); }); return this._nodes.delete(id); }

  // Edge operations
  addEdge(from, to, type, properties = {}) {
    if (!this._nodes.has(from) || !this._nodes.has(to)) throw new Error('Node not found');
    const id = this._nextEdgeId++;
    this._edges.set(id, { id, from, to, type, properties: { ...properties } });
    return id;
  }

  getEdge(id) { return this._edges.get(id) || null; }
  deleteEdge(id) { return this._edges.delete(id); }

  // Query: find nodes by label
  findByLabel(label) {
    return [...this._nodes.values()].filter(n => n.labels.includes(label));
  }

  // Query: find nodes by property
  findByProperty(key, value) {
    return [...this._nodes.values()].filter(n => n.properties[key] === value);
  }

  // Get outgoing edges from node
  outEdges(nodeId) {
    return [...this._edges.values()].filter(e => e.from === nodeId);
  }

  // Get incoming edges to node
  inEdges(nodeId) {
    return [...this._edges.values()].filter(e => e.to === nodeId);
  }

  // Get neighbors
  neighbors(nodeId, direction = 'out') {
    const edges = direction === 'out' ? this.outEdges(nodeId) : direction === 'in' ? this.inEdges(nodeId) : [...this.outEdges(nodeId), ...this.inEdges(nodeId)];
    return edges.map(e => e.from === nodeId ? e.to : e.from).map(id => this._nodes.get(id));
  }

  // Traverse: BFS from node
  traverse(startId, { maxDepth = Infinity, edgeType = null } = {}) {
    const visited = new Set();
    const result = [];
    const queue = [{ id: startId, depth: 0 }];

    while (queue.length > 0) {
      const { id, depth } = queue.shift();
      if (visited.has(id) || depth > maxDepth) continue;
      visited.add(id);
      result.push({ node: this._nodes.get(id), depth });

      for (const edge of this.outEdges(id)) {
        if (edgeType && edge.type !== edgeType) continue;
        if (!visited.has(edge.to)) queue.push({ id: edge.to, depth: depth + 1 });
      }
    }

    return result;
  }

  // Shortest path (BFS)
  shortestPath(fromId, toId) {
    const visited = new Set();
    const queue = [{ id: fromId, path: [fromId] }];

    while (queue.length > 0) {
      const { id, path } = queue.shift();
      if (id === toId) return path.map(id => this._nodes.get(id));
      if (visited.has(id)) continue;
      visited.add(id);

      for (const edge of this.outEdges(id)) {
        if (!visited.has(edge.to)) queue.push({ id: edge.to, path: [...path, edge.to] });
      }
    }
    return null;
  }

  // Match pattern: simple Cypher-like query
  match(pattern) {
    // pattern: { from: { label }, edge: { type }, to: { label } }
    const results = [];
    for (const edge of this._edges.values()) {
      const fromNode = this._nodes.get(edge.from);
      const toNode = this._nodes.get(edge.to);
      if (pattern.from?.label && !fromNode.labels.includes(pattern.from.label)) continue;
      if (pattern.to?.label && !toNode.labels.includes(pattern.to.label)) continue;
      if (pattern.edge?.type && edge.type !== pattern.edge.type) continue;
      results.push({ from: fromNode, edge, to: toNode });
    }
    return results;
  }

  get nodeCount() { return this._nodes.size; }
  get edgeCount() { return this._edges.size; }
}
