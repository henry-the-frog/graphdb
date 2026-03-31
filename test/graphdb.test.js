import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GraphDB } from '../src/index.js';

function socialGraph() {
  const db = new GraphDB();
  const alice = db.addNode('Person', { name: 'Alice', age: 30 });
  const bob = db.addNode('Person', { name: 'Bob', age: 25 });
  const carol = db.addNode('Person', { name: 'Carol', age: 35 });
  const js = db.addNode('Skill', { name: 'JavaScript' });
  db.addEdge(alice, bob, 'KNOWS');
  db.addEdge(bob, carol, 'KNOWS');
  db.addEdge(alice, js, 'HAS_SKILL');
  db.addEdge(bob, js, 'HAS_SKILL');
  return { db, alice, bob, carol, js };
}

describe('Nodes', () => {
  it('should add and get', () => {
    const db = new GraphDB();
    const id = db.addNode('Person', { name: 'Alice' });
    assert.equal(db.getNode(id).properties.name, 'Alice');
  });
  it('should find by label', () => {
    const { db } = socialGraph();
    assert.equal(db.findByLabel('Person').length, 3);
  });
  it('should find by property', () => {
    const { db } = socialGraph();
    assert.equal(db.findByProperty('name', 'Alice').length, 1);
  });
  it('should delete node and edges', () => {
    const { db, bob } = socialGraph();
    db.deleteNode(bob);
    assert.equal(db.nodeCount, 3);
    // Edges involving bob should be gone
    assert.ok(db.edgeCount < 4);
  });
});

describe('Edges', () => {
  it('should add edge', () => {
    const { db } = socialGraph();
    assert.equal(db.edgeCount, 4);
  });
  it('should get neighbors', () => {
    const { db, alice } = socialGraph();
    const neighbors = db.neighbors(alice);
    assert.equal(neighbors.length, 2); // bob and js
  });
});

describe('Traversal', () => {
  it('should BFS traverse', () => {
    const { db, alice } = socialGraph();
    const result = db.traverse(alice);
    assert.ok(result.length >= 3);
  });
  it('should limit depth', () => {
    const { db, alice } = socialGraph();
    const result = db.traverse(alice, { maxDepth: 1 });
    assert.ok(result.every(r => r.depth <= 1));
  });
  it('should filter by edge type', () => {
    const { db, alice } = socialGraph();
    const result = db.traverse(alice, { edgeType: 'KNOWS' });
    assert.ok(result.every(r => r.node.labels.includes('Person')));
  });
});

describe('Shortest path', () => {
  it('should find shortest path', () => {
    const { db, alice, carol } = socialGraph();
    const path = db.shortestPath(alice, carol);
    assert.ok(path);
    assert.equal(path[0].properties.name, 'Alice');
    assert.equal(path[path.length - 1].properties.name, 'Carol');
  });
  it('should return null if no path', () => {
    const db = new GraphDB();
    const a = db.addNode('X'); const b = db.addNode('Y');
    assert.equal(db.shortestPath(a, b), null);
  });
});

describe('Match', () => {
  it('should match pattern', () => {
    const { db } = socialGraph();
    const results = db.match({ from: { label: 'Person' }, edge: { type: 'HAS_SKILL' }, to: { label: 'Skill' } });
    assert.equal(results.length, 2);
  });
});
