import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import katex from 'katex';

const root = resolve(import.meta.dirname, '..');
// Evaluate the actual course and its pure diagram dependencies in isolation.
const diagramModules = ['./unit-one-diagrams', './unit-two-diagrams'];
const modules = new Map();
for (const name of [
  './components/interactive-artifacts/insertion-sort/insertion-trace',
  './diagram-svg', './recurrence', ...diagramModules, './course-data'
]) {
  const filename = resolve(root, 'src/app', name + '.ts');
  const { outputText } = ts.transpileModule(await readFile(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }
  });
  const context = {
    exports: {},
    require(id) {
      if (!modules.has(id)) throw new Error(`Unexpected course import: ${id}`);
      return modules.get(id);
    }
  };
  vm.runInNewContext(outputText, context, { filename, timeout: 10_000 });
  modules.set(name, context.exports);
}
const course = modules.get('./course-data').algorithmsAndDataStructuresCourse;

if (!course || !Array.isArray(course.units)) {
  throw new Error('Course data did not evaluate to a valid course object.');
}

// Independently expand the recurrence, including the base exactly once per leaf.
const { recurrenceLevels, leafPower } = modules.get('./recurrence');
for (const [a, b, k] of [[2, 2, 0], [2, 2, 1], [1, 2, 0], [3, 4, 2], [4, 2, 1], [4, 2, 2], [4, 2, 3], [7, 2, 2]]) {
  const cost = n => n === 1 ? 1 : a * cost(n / b) + n ** k;
  for (let height = 0; height <= 5; height++) {
    const n = b ** height;
    const levels = recurrenceLevels(a, b, k, height);
    if (levels.length !== height + 1 || levels.at(-1).size !== 1 || levels.at(-1).nodes !== a ** height ||
        levels.reduce((total, row) => total + row.total, 0) !== cost(n)) {
      throw new Error(`Incorrect recurrence accounting for a=${a}, b=${b}, k=${k}, n=${n}`);
    }
  }
}
if (leafPower(7, 2) !== 'n^{\\log_{2} 7}' || leafPower(4, 2) !== 'n^2') {
  throw new Error('Leaf exponents must be exact.');
}

const lessons = course.units.flatMap((unit) => unit.lessons || []);

// Check the authored TeX before it reaches the browser's forgiving renderer.
function checkMath(value, key = '') {
  if (key === 'svg') return;
  if (typeof value === 'string') {
    const parts = value.split('$');
    if (parts.length % 2 !== 1) throw new Error(`Unmatched math delimiter in ${value}`);
    const expressions = key === 'latex' ? [value] : parts.filter((_, i) => i % 2);
    for (const expression of expressions) {
      if (!expression.trim()) throw new Error('Empty math expression.');
      katex.renderToString(expression, { throwOnError: true, trust: false });
    }
  } else if (value && typeof value === 'object') {
    for (const [k, child] of Object.entries(value)) checkMath(child, k);
  }
}

for (const lesson of course.units.slice(0, 2).flatMap(unit => unit.lessons)) {
  checkMath(lesson.richContent);
  checkMath(lesson.practice);
  for (const block of lesson.richContent) {
    if (block.type === 'code' && (!block.title || !block.lines?.length ||
        block.lines.some(line => !line.code?.trim() || !line.note || line.code.match(/^ */)[0].length % 2))) {
      throw new Error(`Incomplete pseudocode or inconsistent indentation in ${lesson.title}`);
    }
    if (block.type === 'derivation' && (!block.title || !block.steps?.length ||
        block.steps.some(step => !step.latex || !step.note))) {
      throw new Error(`Incomplete derivation in ${lesson.title}`);
    }
    if (block.type === 'table' && (!block.caption || !block.rows?.length ||
        block.columnStyles?.length !== block.columns.length ||
        block.rows.some(row => row.length !== block.columns.length || row.some(cell => !cell)))) {
      throw new Error(`Incomplete study table in ${lesson.title}`);
    }
  }
}
const blocks = lessons.flatMap((lesson) => lesson.richContent || []);
const artifactIds = new Set(
  blocks.filter((block) => block.type === 'interactive').map((block) => block.artifact)
);

const expected = { units: 11, lessons: 69, artifacts: 43 };
const actual = {
  units: course.units.length,
  lessons: lessons.length,
  artifacts: artifactIds.size
};

for (const [key, expectedValue] of Object.entries(expected)) {
  if (actual[key] !== expectedValue) {
    throw new Error(`Expected ${expectedValue} ${key}, found ${actual[key]}.`);
  }
}

const lessonsWithoutRichContent = lessons.filter((lesson) => !lesson.richContent?.length);
if (lessonsWithoutRichContent.length) {
  throw new Error(`Lessons without rich content: ${lessonsWithoutRichContent.map((lesson) => lesson.id).join(', ')}`);
}

diagramModules.forEach((name, index) => {
  const figures = new Set(Object.values(modules.get(name).diagrams));
  for (const lesson of course.units[index].lessons) {
    const illustrations = lesson.richContent.filter(block => block.type === 'diagram');
    if (!illustrations.length) throw new Error(`Missing diagram in ${lesson.title}`);
    for (const { title, layout, caption, svg } of illustrations) {
      const panels = svg?.match(/<svg [^>]*role="img" aria-label="[^"]+"/g);
      if (!title || !caption || layout !== 'paired' || panels?.length !== 2 ||
          /NaN|undefined|Infinity/.test(svg) || !figures.delete(svg)) {
        throw new Error(`Incomplete or repeated course diagram: ${title}`);
      }
    }
  }
  if (figures.size) throw new Error('Unused course diagrams.');
});

async function allFiles(path) {
  const entries = await readdir(path, { withFileTypes: true }).catch(() => null);
  if (!entries) return [path];
  const nested = await Promise.all(entries.map((entry) => allFiles(resolve(path, entry.name))));
  return nested.flat();
}

const contentRoots = [
  resolve(root, 'src/app/course-data.ts'),
  ...diagramModules.map(name => resolve(root, 'src/app', name + '.ts')),
  resolve(root, 'src/app/components')
];
const prohibited = new RegExp('\\b' + 'exam' + 's?\\b', 'i');

for (const contentRoot of contentRoots) {
  for (const file of await allFiles(contentRoot)) {
    if (!/\.(?:ts|html|scss)$/.test(file)) continue;
    const text = await readFile(file, 'utf8');
    if (prohibited.test(text)) {
      throw new Error(`Assessment-specific wording remains in ${file}.`);
    }
  }
}

const distributableFiles = [
  ...(await allFiles(resolve(root, 'src'))),
  ...(await allFiles(resolve(root, 'public')))
];
const bundledPdfs = distributableFiles.filter((file) => file.toLowerCase().endsWith('.pdf'));
if (bundledPdfs.length) {
  throw new Error(`Third-party PDFs must not be bundled: ${bundledPdfs.join(', ')}`);
}

console.log(
  `Course checks passed: ${actual.units} units, ${actual.lessons} lessons, ${actual.artifacts} interactive artifacts, no assessment-specific wording, no bundled PDFs.`
);
