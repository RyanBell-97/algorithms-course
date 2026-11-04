import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// Compile and type-check the real pure modules, then test those emitted modules.
// No second algorithm implementation, dependency, or application build is needed.
const moduleRoot = fileURLToPath(new URL('../src/app/components/interactive-artifacts/bfs/', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'bfs-tests-'));
let logic, practice, BfsPlayer;
try {
  const files = ['bfs-trace.ts', 'bfs-practice.ts', 'bfs-player.ts'].map(name => join(moduleRoot, name));
  const program = ts.createProgram(files, {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, strict: true,
    skipLibCheck: true, noEmitOnError: true, types: [], outDir: temp
  });
  const emit = program.emit();
  const errors = [...ts.getPreEmitDiagnostics(program), ...emit.diagnostics];
  if (errors.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, {
    getCurrentDirectory: () => process.cwd(), getCanonicalFileName: name => name, getNewLine: () => '\n'
  }));
  const require = createRequire(import.meta.url);
  logic = require(join(temp, 'bfs-trace.js'));
  practice = require(join(temp, 'bfs-practice.js'));
  ({ BfsPlayer } = require(join(temp, 'bfs-player.js')));
} finally {
  // mkdtemp created this exact child of the OS temporary directory.
  if (dirname(resolve(temp)) !== resolve(tmpdir()) || !temp.includes('bfs-tests-')) throw new Error('Unexpected test temp path.');
  rmSync(temp, { recursive: true, force: true });
}
const { bfsTrace, currentPath, BFS_PRESETS, BFS_CODE } = logic;
const { bfsCheckpoints, answerPrediction, revealPrediction, bfsSummary, bfsTransfer } = practice;
const course=BFS_PRESETS[0];

// Independent all-pairs shortest-distance reference: Floyd–Warshall, not a queue traversal.
function distances(graph,source) {
  const ids=graph.vertices;
  const d=ids.map((u,i)=>ids.map((v,j)=>i===j?0:graph.adjacency[u].includes(v)?1:Infinity));
  for(let k=0;k<ids.length;k++)for(let i=0;i<ids.length;i++)for(let j=0;j<ids.length;j++)d[i][j]=Math.min(d[i][j],d[i][k]+d[k][j]);
  return d[ids.indexOf(source)];
}
function verify(graph,source) {
  const original=JSON.stringify(graph),trace=bfsTrace(graph,source),final=trace.steps.at(-1);
  assert.equal(JSON.stringify(graph),original,'input not mutated');
  const expected=distances(graph,source);
  assert.deepEqual(final.vertices.map(v=>v.distance),expected,'independent shortest distances');
  const reachable=graph.vertices.filter((id,i)=>Number.isFinite(expected[i]));
  assert.deepEqual(final.costs,{enqueues:reachable.length,dequeues:reachable.length,scans:reachable.reduce((count,id)=>count+graph.adjacency[id].length,0)});
  assert.equal(new Set(final.dequeued).size,reachable.length);
  assert.deepEqual([...final.dequeued].sort(),[...reachable].sort());
  let enqueues=0,dequeues=0,scans=0;
  for(const step of trace.steps) {
    const previous=trace.steps[step.index-1];
    if(['enqueue-source','discover'].includes(step.operation))enqueues++;
    if(step.operation==='dequeue'){
      dequeues++; assert.equal(step.active,previous.queue[0]);assert.deepEqual(step.queue,previous.queue.slice(1));
      assert.equal(step.vertices.find(v=>v.id===step.active).status,'GRAY');assert.ok(!step.queue.includes(step.active));
    }
    if(step.operation==='edge')scans++;
    assert.deepEqual(step.costs,{enqueues,dequeues,scans});
    assert.equal(new Set(step.queue).size,step.queue.length);
    const queueStates=step.queue.map(id=>step.vertices.find(v=>v.id===id));
    assert.ok(queueStates.every(v=>v.status==='GRAY'));
    for(let i=1;i<queueStates.length;i++)assert.ok(queueStates[i-1].distance<=queueStates[i].distance,'FIFO distance order');
    for(const vertex of step.vertices) {
      if(vertex.parent!==null){
        const parent=step.vertices.find(v=>v.id===vertex.parent);
        assert.ok(graph.adjacency[parent.id].includes(vertex.id),'parent is a directed edge');
        assert.equal(vertex.distance,parent.distance+1);
        assert.deepEqual(currentPath(step,source,vertex.id).vertices.at(-1),vertex.id);
      }
      if(previous){const before=previous.vertices.find(v=>v.id===vertex.id);if(before.status!=='WHITE'){assert.equal(vertex.parent,before.parent);assert.equal(vertex.distance,before.distance);}}
    }
    if(step.operation==='skip')assert.deepEqual(step.vertices,previous.vertices);
    if(step.operation==='discover'){
      const next=step.vertices.find(v=>v.id===step.edge.to);assert.equal(previous.vertices.find(v=>v.id===next.id).status,'WHITE');
      assert.equal(next.status,'GRAY');assert.equal(step.queue.at(-1),next.id);assert.equal(next.parent,step.active);
      assert.deepEqual(step.lines,[14,15,16,17]);
    }
    assert.ok(Object.isFrozen(step)&&Object.isFrozen(step.queue)&&Object.isFrozen(step.vertices)&&Object.isFrozen(step.costs));
    assert.ok(step.vertices.every(Object.isFrozen));
  }
  for(const v of final.vertices){assert.equal(v.status,Number.isFinite(v.distance)?'BLACK':'WHITE');if(!Number.isFinite(v.distance))assert.equal(v.parent,null);}
  return trace;
}

test('default graph exact queue order, distances, first parents, skip and counters',()=>{
  const trace=verify(course,'s'),final=trace.steps.at(-1);
  assert.deepEqual(final.dequeued,['s','a','b','c','d','e','f']);
  assert.deepEqual(final.vertices.map(v=>[v.id,v.distance,v.parent]),[['s',0,null],['a',1,'s'],['b',1,'s'],['c',2,'a'],['d',2,'a'],['e',2,'b'],['f',3,'d']]);
  assert.deepEqual(final.costs,{enqueues:7,dequeues:7,scans:7});
  const skipped=trace.steps.find(step=>step.operation==='skip'&&step.edge.from==='b'&&step.edge.to==='d');
  assert.ok(skipped);assert.equal(skipped.vertices.find(v=>v.id==='d').parent,'a');assert.equal(skipped.costs.enqueues,5);
  assert.deepEqual(trace.steps[0].costs,{enqueues:0,dequeues:0,scans:0});assert.deepEqual(trace.steps[0].queue,[]);
  assert.deepEqual(trace.steps.find(step=>step.operation==='initialize').lines,[1,2,3,4,5,6,7,8]);
  assert.equal(BFS_CODE[11].trim(),'u = DEQUEUE(Q)');assert.equal(BFS_CODE[18].trim(),'u.color = BLACK');
});
test('source changes, cycles, unreachable components, undirected scans and isolated source',()=>{
  for(const preset of BFS_PRESETS)for(const source of preset.vertices)verify(preset,source);
  const cycle=bfsTrace(BFS_PRESETS[1],'p').steps.at(-1);
  assert.deepEqual(cycle.costs,{enqueues:3,dequeues:3,scans:3});assert.deepEqual(cycle.vertices.filter(v=>v.status==='WHITE').map(v=>v.id),['x','y']);
  const undirected=bfsTrace(BFS_PRESETS[2],'s').steps.at(-1);assert.deepEqual(undirected.costs,{enqueues:4,dequeues:4,scans:8});
  const isolated=bfsTrace(BFS_PRESETS[2],'z').steps.at(-1);assert.deepEqual(isolated.costs,{enqueues:1,dequeues:1,scans:0});
  const loop={directed:true,vertices:['v'],adjacency:{v:['v']}};assert.deepEqual(verify(loop,'v').steps.at(-1).costs,{enqueues:1,dequeues:1,scans:1});
});
test('1,536 source traversals of every directed three-vertex graph, including self-loops',()=>{
  const vertices=['a','b','c'];let count=0;
  for(let mask=0;mask<512;mask++){
    const adjacency=Object.fromEntries(vertices.map((from,i)=>[from,vertices.filter((to,j)=>(mask&(1<<(i*3+j)))!==0)]));
    for(const source of vertices){verify({directed:true,vertices,adjacency},source);count++;}
  }
  assert.equal(count,1536);
});
test('boundary rejects malformed graph/source, unknown edges, duplicates and asymmetric undirected lists',()=>{
  const cases=[null,{}, {...course,vertices:[]},{...course,vertices:['s','s']},{...course,vertices:['bad!']},{...course,directed:'yes'},
    {...course,vertices:Array.from({length:10},(_,i)=>'v'+i)}, {...course,adjacency:{s:[]}},
    {...course,adjacency:{...course.adjacency,extra:[]}}, {...course,adjacency:{...course.adjacency,s:['missing']}},
    {...course,adjacency:{...course.adjacency,s:['a','a']}},{...course,adjacency:{...course.adjacency,s:null}},{...course,directed:false}];
  for(const graph of cases)assert.throws(()=>bfsTrace(graph,'s'));
  assert.throws(()=>bfsTrace(course,'unknown'));assert.throws(()=>bfsTrace({...course,vertices:new Array(2)},'s'));
});
test('input independence, deterministic deeply frozen snapshots and path without future knowledge',()=>{
  const input=JSON.parse(JSON.stringify(course)),trace=bfsTrace(input,'s'),before=JSON.stringify(trace);
  input.adjacency.s.reverse();input.vertices.reverse();assert.equal(JSON.stringify(trace),before);
  assert.deepEqual(trace,bfsTrace(course,'s'));
  assert.throws(()=>{trace.steps[0].vertices[0].distance=99;},TypeError);assert.throws(()=>{trace.steps.at(-1).queue.push('s');},TypeError);
  assert.notEqual(trace.steps[0].vertices[0],trace.steps[1].vertices[0]);
  assert.equal(currentPath(trace.steps[0],'s','f').kind,'pending');
  assert.deepEqual(currentPath(trace.steps[1],'s','s').vertices,['s']);
  const discovered=trace.steps.find(step=>step.operation==='discover'&&step.edge.to==='f');assert.deepEqual(currentPath(discovered,'s','f').vertices,['s','a','d','f']);
  const other=bfsTrace(course,'b');assert.equal(currentPath(other.steps[0],'b','a').kind,'pending');assert.equal(currentPath(other.steps.at(-1),'b','a').kind,'unreachable');
  assert.throws(()=>currentPath(trace.steps[0],'s','bad'));
});
test('fixed neighbor order chooses a valid tie parent; reordering preserves distances',()=>{
  const reversed={...course,adjacency:{...course.adjacency,s:['b','a']}};
  const final=verify(reversed,'s').steps.at(-1);assert.equal(final.vertices.find(v=>v.id==='d').parent,'b');
  assert.deepEqual(final.vertices.map(v=>v.distance),bfsTrace(course,'s').steps.at(-1).vertices.map(v=>v.distance));
});
function clock(){let id=0;const pending=new Map(),history=new Map();return{pending,history,setTimeout(callback,delay){pending.set(++id,{callback,delay});history.set(id,callback);return id;},clearTimeout(id){pending.delete(id);},tick(){const [id,{callback}]=pending.entries().next().value;pending.delete(id);callback();},stale(id){history.get(id)();}};}
test('purposeful checkpoints pause before results; expected answers are input-derived',()=>{
  for(const preset of BFS_PRESETS)for(const source of preset.vertices){
    const trace=bfsTrace(preset,source),questions=bfsCheckpoints(trace);assert.ok(questions.size<=4);
    for(const [index,q]of questions){const step=trace.steps[index],after=trace.steps[index+1];
      if(q.kind==='dequeue'){assert.equal(step.operation,'before-dequeue');assert.equal(q.answer,step.queue[0]);assert.equal(after.operation,'dequeue');}
      if(q.kind==='distance'){assert.equal(step.vertices.find(v=>v.id===step.edge.to).distance,Infinity);assert.equal(Number(q.answer),step.vertices.find(v=>v.id===step.active).distance+1);assert.equal(after.operation,'discover');}
      if(q.kind==='decision'){assert.notEqual(step.vertices.find(v=>v.id===step.edge.to).status,'WHITE');assert.equal(q.answer,'skip');assert.equal(after.operation,'skip');}
    }
  }
  assert.deepEqual([...new Set([...bfsCheckpoints(bfsTrace(course,'s')).values()].map(q=>q.kind))].sort(),['decision','dequeue','distance']);
  const scheduler=clock(),player=new BfsPlayer(course,'s',()=>{},scheduler);player.setGuided(true);player.play();while(player.playing)scheduler.tick();
  assert.equal(player.step.operation,'before-dequeue');assert.equal(player.step.costs.dequeues,0);assert.equal(player.blocked,true);
  const index=player.cursor;player.next();player.play();assert.equal(player.cursor,index);assert.equal(player.playing,false);
  player.answer('wrong');assert.equal(player.blocked,true);assert.equal(player.results.get(index).status,'incorrect');
  player.answer(player.checkpoint.answer);assert.equal(player.blocked,false);assert.equal(bfsSummary(player.results).retried,1);
});
test('first try/retry/reveal/skip and rewind/reset/mode/source/preset answer invalidation',()=>{
  const p=new BfsPlayer(course,'s');p.setGuided(true);while(!p.blocked)p.next();p.answer(p.checkpoint.answer);assert.equal(bfsSummary(p.results).firstTry,1);
  p.next();p.previous();assert.equal(p.blocked,true);assert.equal(p.results.size,0);
  p.resolve('revealed');p.answer(p.checkpoint.answer);assert.equal(bfsSummary(p.results).revealed,1);
  p.setGuided(false);p.setGuided(true);assert.equal(p.results.size,0);assert.equal(p.blocked,true);
  p.resolve('skipped');assert.match(p.results.get(p.cursor).feedback,/not an independently correct/);assert.equal(bfsSummary(p.results).skipped,1);
  p.reset();assert.equal(p.results.size,0);p.next();p.load(course,'b');assert.equal(p.cursor,0);assert.equal(p.results.size,0);
  p.load(BFS_PRESETS[1],'p');assert.equal(p.results.size,0);assert.equal(p.trace.source,'p');
});
test('timer updates, pause/speed/reset/source/preset/manual step/destruction cancel even queued callbacks',()=>{
  const scheduler=clock();let changes=0;const p=new BfsPlayer(course,'s',()=>changes++,scheduler);
  p.play();scheduler.tick();assert.equal(p.cursor,1);let id=[...scheduler.pending.keys()][0];p.pause();scheduler.stale(id);assert.equal(p.cursor,1);
  p.play();id=[...scheduler.pending.keys()][0];p.setSpeed(2);assert.equal([...scheduler.pending.values()][0].delay,450);scheduler.stale(id);assert.equal(p.cursor,1);
  id=[...scheduler.pending.keys()][0];p.reset();scheduler.stale(id);assert.equal(p.cursor,0);
  p.play();id=[...scheduler.pending.keys()][0];p.load(course,'a');scheduler.stale(id);assert.equal(p.cursor,0);assert.equal(p.trace.source,'a');
  p.play();id=[...scheduler.pending.keys()][0];p.load(BFS_PRESETS[1],'p');scheduler.stale(id);assert.equal(p.cursor,0);
  const previous=p.trace;assert.throws(()=>p.load(course,'bad'));assert.equal(p.trace,previous);
  p.play();id=[...scheduler.pending.keys()][0];p.next();scheduler.stale(id);assert.equal(p.cursor,1);
  p.play();id=[...scheduler.pending.keys()][0];p.destroy();const after=changes;scheduler.stale(id);p.play();assert.equal(changes,after);assert.equal(scheduler.pending.size,0);
});
test('previous restores exact states/counters; viewing end is independent of predictions',()=>{
  const p=new BfsPlayer(course,'s');const states=p.trace.steps;while(!p.done)p.next();assert.equal(p.results.size,0);assert.equal(p.viewedEnd,true);
  for(let i=states.length-2;i>=0;i--){p.previous();assert.equal(p.step,states[i]);}assert.equal(p.viewedEnd,true);p.reset();assert.equal(p.viewedEnd,false);
});
test('different-graph transfer tests direction/reachability; feedback and reveal cannot be rescored',()=>{
  const q=bfsTransfer();assert.equal(q.answer,'∞');assert.match(q.prompt,/Start at x/);
  let result=answerPrediction(q,undefined,'1');assert.equal(result.status,'incorrect');assert.match(result.feedback,/outgoing edges/);
  result=answerPrediction(q,result,'infinity');assert.equal(result.status,'correct');assert.equal(result.attempts,2);assert.match(result.feedback,/no edge back/);
  const revealed=revealPrediction(q,undefined,'revealed');assert.equal(answerPrediction(q,revealed,'∞'),revealed);assert.match(revealed.feedback,/not an independently correct/);
});
