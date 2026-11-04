export interface BfsGraph {
    readonly directed: boolean;
    readonly vertices: readonly string[];
    readonly adjacency: Readonly<Record<string, readonly string[]>>;
}
export interface VertexState {
    readonly id: string;
    readonly status: 'WHITE' | 'GRAY' | 'BLACK';
    readonly distance: number;
    readonly parent: string | null;
}
export type BfsOperation = 'ready' | 'initialize' | 'enqueue-source' | 'before-dequeue' | 'dequeue' | 'edge' | 'discover' | 'skip' | 'finish' | 'done';
export interface BfsStep {
    readonly index: number;
    readonly operation: BfsOperation;
    readonly lines: readonly number[];
    readonly vertices: readonly VertexState[];
    readonly queue: readonly string[];
    readonly dequeued: readonly string[];
    readonly active: string | null;
    readonly edge: Readonly<{
        from: string;
        to: string;
    }> | null;
    readonly costs: Readonly<{
        enqueues: number;
        dequeues: number;
        scans: number;
    }>;
    readonly explanation: string;
}
export interface BfsTrace {
    readonly graph: BfsGraph;
    readonly source: string;
    readonly steps: readonly BfsStep[];
}
export const BFS_CODE = Object.freeze([
    'BFS(G, s)', 'for each u in G.V − {s}', '    u.color = WHITE', '    u.d = infinity', '    u.pi = NIL',
    's.color = GRAY', 's.d = 0', 's.pi = NIL', 'Q = empty queue', 'ENQUEUE(Q, s)',
    'while Q is not empty', '    u = DEQUEUE(Q)', '    for each v in G.Adj[u]', '        if v.color == WHITE',
    '            v.color = GRAY', '            v.d = u.d + 1', '            v.pi = u',
    '            ENQUEUE(Q, v)', '    u.color = BLACK'
]);
const LINES: Readonly<Record<BfsOperation, readonly number[]>> = {
    ready: [0], initialize: [1, 2, 3, 4, 5, 6, 7, 8], 'enqueue-source': [9], 'before-dequeue': [10],
    dequeue: [11], edge: [12, 13], discover: [14, 15, 16, 17], skip: [13], finish: [18], done: [10]
};
/** Boundary policy: 1–9 unique alphanumeric IDs (1–3 chars), complete lists,
 * no duplicate adjacency entries. Self-loops are allowed once. Undirected lists
 * must be reciprocal. List order is significant and is never sorted here. */
export function validateGraph(graph: BfsGraph, source: string): void {
    if (!graph || typeof graph.directed !== 'boolean' || !Array.isArray(graph.vertices) || !graph.adjacency || typeof graph.adjacency !== 'object')
        throw new Error('A graph needs vertices, adjacency lists and a direction flag.');
    const ids = graph.vertices;
    if (ids.length < 1 || ids.length > 9 || Array.from(ids).some(id => typeof id !== 'string' || !/^[A-Za-z][A-Za-z0-9]{0,2}$/.test(id)) || new Set(ids).size !== ids.length)
        throw new Error('Use 1–9 unique vertex IDs of 1–3 alphanumeric characters, starting with a letter.');
    if (!ids.includes(source))
        throw new Error('Source must be a graph vertex.');
    if (Object.keys(graph.adjacency).length !== ids.length || Object.keys(graph.adjacency).some(id => !ids.includes(id)))
        throw new Error('Supply exactly one adjacency list per vertex.');
    for (const id of ids) {
        const neighbors = graph.adjacency[id];
        if (!Object.hasOwn(graph.adjacency, id) || !Array.isArray(neighbors) || Array.from(neighbors).some(next => !ids.includes(next)) || new Set(neighbors).size !== neighbors.length)
            throw new Error('Adjacency entries must reference vertices without duplicates.');
    }
    if (!graph.directed)
        for (const id of ids)
            for (const next of graph.adjacency[id]) {
                if (!graph.adjacency[next].includes(id))
                    throw new Error('Undirected adjacency lists must be reciprocal.');
            }
}
export function bfsTrace(input: BfsGraph, source: string): BfsTrace {
    validateGraph(input, source);
    const graph: BfsGraph = Object.freeze({ directed: input.directed, vertices: Object.freeze([...input.vertices]),
        adjacency: Object.freeze(Object.fromEntries(input.vertices.map(id => [id, Object.freeze([...input.adjacency[id]])]))) });
    const state = Object.fromEntries(graph.vertices.map(id => [id, { id, status: 'WHITE' as VertexState['status'], distance: Infinity, parent: null as string | null }]));
    const queue: string[] = [], dequeued: string[] = [], steps: BfsStep[] = [];
    let head = 0; // FIFO head advances in O(1); snapshots copy only the current queue.
    const costs = { enqueues: 0, dequeues: 0, scans: 0 };
    let active: string | null = null, edge: {
        from: string;
        to: string;
    } | null = null;
    function emit(operation: BfsOperation, explanation: string): void {
        steps.push(Object.freeze({ index: steps.length, operation, lines: Object.freeze([...LINES[operation]]),
            vertices: Object.freeze(graph.vertices.map(id => Object.freeze({ ...state[id] }))),
            queue: Object.freeze(queue.slice(head)), dequeued: Object.freeze([...dequeued]), active,
            edge: edge ? Object.freeze({ ...edge }) : null, costs: Object.freeze({ ...costs }), explanation }));
    }
    emit('ready', 'Pre-run display: every vertex is undiscovered. No queue operation or adjacency scan has happened.');
    state[source].status = 'GRAY';
    state[source].distance = 0;
    emit('initialize', `Grouped lines 1–8: initialize colors, distances and NIL parents; set source ${source} to GRAY with distance 0 and create an empty queue. GRAY means discovered but unfinished.`);
    queue.push(source);
    costs.enqueues++;
    emit('enqueue-source', `Enqueue source ${source}. The leftmost queue item is the front. This is the first enqueue.`);
    while (head < queue.length) {
        active = null;
        edge = null;
        emit('before-dequeue', 'The queue is nonempty. Next remove its front; vertices leave in nondecreasing distance order.');
        active = queue[head++];
        dequeued.push(active);
        costs.dequeues++;
        emit('dequeue', `Dequeue ${active}. It stays GRAY while its outgoing entries are scanned; the active vertex is no longer in the queue.`);
        for (const next of graph.adjacency[active]) {
            edge = { from: active, to: next };
            costs.scans++;
            emit('edge', `Read adjacency entry ${active} → ${next} (lines 12–13). Next decide whether ${next} is WHITE; no discovery update has happened for this entry yet.`);
            if (state[next].status === 'WHITE') {
                state[next].status = 'GRAY';
                state[next].distance = state[active].distance + 1;
                state[next].parent = active;
                queue.push(next);
                costs.enqueues++;
                emit('discover', `Grouped lines 14–17: mark ${next} GRAY, set d[${next}] = d[${active}] + 1 = ${state[next].distance}, parent ${active}, then enqueue ${next}. Marking before enqueue prevents duplicate discovery.`);
            }
            else {
                emit('skip', `${next} is already ${state[next].status} (discovered). Skip discovery on ${active} → ${next}; keep its distance and first parent and do not enqueue it again.`);
            }
        }
        state[active].status = 'BLACK';
        edge = null;
        emit('finish', `Finish ${active}: all its outgoing adjacency entries were scanned. Mark it BLACK.`);
    }
    active = null;
    edge = null;
    emit('done', 'The queue is empty. The source traversal is complete. Any remaining WHITE vertex is unreachable from this source and keeps infinity / NIL.');
    return Object.freeze({ graph, source, steps: Object.freeze(steps) });
}
export interface BfsPath {
    readonly kind: 'path' | 'pending' | 'unreachable';
    readonly vertices: readonly string[];
    readonly message: string;
}
/** Read only the chosen snapshot's established parent chain, never later steps. */
export function currentPath(step: BfsStep, source: string, target: string): BfsPath {
    const vertex = step.vertices.find(vertex => vertex.id === target);
    if (!vertex)
        throw new Error('Target must be a graph vertex.');
    if (!Number.isFinite(vertex.distance))
        return { kind: step.operation === 'done' ? 'unreachable' : 'pending', vertices: [],
            message: step.operation === 'done' ? `${target} is unreachable from ${source}: distance ∞, parent NIL.` : `No path to ${target} is established yet. It may be discovered later.` };
    const path: string[] = [];
    let id: string | null = target;
    while (id !== null) {
        if (path.includes(id))
            throw new Error('Invalid cyclic parent chain.');
        path.unshift(id);
        id = step.vertices.find(vertex => vertex.id === id)!.parent;
    }
    if (path[0] !== source)
        throw new Error('Parent chain must lead to the source.');
    return { kind: 'path', vertices: path, message: `Established path: ${path.join(' → ')}. Distance ${vertex.distance} edge${vertex.distance === 1 ? '' : 's'}.` };
}
export interface BfsPreset extends BfsGraph {
    readonly id: string;
    readonly label: string;
    readonly positions: Readonly<Record<string, {
        readonly x: number;
        readonly y: number;
    }>>;
}
export const BFS_PRESETS: readonly BfsPreset[] = [
    { id: 'course', label: 'Directed course example', directed: true, vertices: ['s', 'a', 'b', 'c', 'd', 'e', 'f'],
        adjacency: { s: ['a', 'b'], a: ['c', 'd'], b: ['d', 'e'], c: [], d: ['f'], e: [], f: [] },
        positions: { s: { x: 40, y: 170 }, a: { x: 155, y: 70 }, b: { x: 155, y: 270 }, c: { x: 280, y: 40 }, d: { x: 280, y: 170 }, e: { x: 280, y: 300 }, f: { x: 400, y: 170 } } },
    { id: 'cycle', label: 'Directed cycle + disconnected pair', directed: true, vertices: ['p', 'q', 'r', 'x', 'y'],
        adjacency: { p: ['q'], q: ['r'], r: ['p'], x: ['y'], y: [] },
        positions: { p: { x: 55, y: 170 }, q: { x: 205, y: 65 }, r: { x: 205, y: 275 }, x: { x: 370, y: 95 }, y: { x: 370, y: 255 } } },
    { id: 'undirected', label: 'Undirected diamond + isolated z', directed: false, vertices: ['s', 'a', 'b', 't', 'z'],
        adjacency: { s: ['a', 'b'], a: ['s', 't'], b: ['s', 't'], t: ['a', 'b'], z: [] },
        positions: { s: { x: 45, y: 170 }, a: { x: 185, y: 65 }, b: { x: 185, y: 275 }, t: { x: 320, y: 170 }, z: { x: 400, y: 300 } } }
];
