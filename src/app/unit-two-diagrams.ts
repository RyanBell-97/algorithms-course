// Unit 2 illustrations (CC BY 4.0). All examples use exact sizes and unit base costs.
import {
  blue, center, cool, coral, dot, gold, heading, idle, ink, muted, panel, paper,
  path, rect, repeat, rule, soft, teal, text, warm
} from './diagram-svg';
import { recurrenceLevels } from './recurrence';

function result(y: number, label: string, tone = teal) {
  return path(`M18 ${y - 22}H302`, rule, 1) + center(160, y, label, tone, 15, 650);
}

function down(x: number, y: number, length: number, color = muted) {
  return path(`M${x} ${y}v${length}m-4 -5 4 5 4 -5`, color);
}

function unroll() {
  const n = 5;
  return panel('T(5) calls T(4), T(3), T(2) and finally T(1). The successive costs are 5, 4, 3, 2 and 1.', 266,
    heading('Unroll one call at a time')
    + text(20, 52, 'Call', muted, 13) + text(96, 52, 'Work added here', muted, 13)
    + repeat(n, i => {
      const k = n - i, y = 73 + i * 32;
      const tone = k === 1 ? gold : teal;
      return center(36, y + 5, `T(${k})`, tone)
        + (k === 1 ? '' : down(36, y + 10, 9))
        + repeat(k, j => rect(96 + 32 * j, y - 11, 27, 22, tone, 'none', 3))
        + center(283, y + 5, k === 1 ? 'Base' : `+${k}`, tone, 13);
    }) + result(249, 'T(5) = 5 + 4 + 3 + 2 + 1 = 15'))
    + panel('Rotate a copy of the staircase. The two halves fill a five by six rectangle. Half of 30 is 15.', 266,
      heading('Why divide by two?')
      + path('M76 58v-5h167v5M68 66h-5v139h5', muted, 1)
      + center(160, 47, '6 columns', muted, 12) + center(45, 140, 5, muted)
      + repeat(n, i => repeat(n + 1, j => {
        const original = j < n - i;
        return rect(76 + 28 * j, 66 + 28 * i, 26, 26, original ? teal : cool, original ? 'none' : blue, 3);
      })) + result(249, 'Two staircases fill 5 × 6 = 30', blue));
}

// The same call structure can have completely different costs at each node.
function binaryTree(cost: (size: number) => number, label: string, description: string) {
  const cx = (level: number, j: number) => 16 + (j + 0.5) * 288 / 2 ** level;
  const cy = (level: number) => 61 + level * 51;
  const edges = repeat(3, i => repeat(2 ** (i + 1), j =>
    path(`M${cx(i, Math.floor(j / 2))} ${cy(i)}L${cx(i + 1, j)} ${cy(i + 1)}`, muted, 1.3)));
  return panel(description, 262, heading(label, 'n = 8') + edges
    + repeat(4, i => repeat(2 ** i, j => {
      const tone = i === 3 ? gold : blue;
      return dot(cx(i, j), cy(i), 14, i === 3 ? warm : cool, tone)
        + center(cx(i, j), cy(i) + 5, cost(8 / 2 ** i), tone);
    })) + center(160, 248, 'Numbers show work per call.', muted, 13));
}

function constantSplit() {
  return binaryTree(() => 1, 'Two calls, one unit each', 'Every node costs one unit. The internal levels have one, two and four calls. The eight leaves cost eight more.')
    + panel('Internal work is 1 + 2 + 4 = 7. Leaf work is 8. The total is 15, or 2n minus 1.', 262,
      heading('Count each call once')
      + repeat(4, i => {
        const y = 60 + i * 34;
        const tone = i === 3 ? gold : blue;
        return text(18, y + 5, i === 3 ? 'Leaves' : `Level ${i}`, tone)
          + repeat(2 ** i, j => dot(103 + 22 * j, y, 8, tone))
          + center(292, y + 5, 2 ** i, tone);
      })
      + text(18, 200, 'Internal', blue) + center(161, 200, '1 + 2 + 4 = 7', blue)
      + result(242, 'T(8) = 7 + 8 = 15'));
}

function squares() {
  const grids = [[1, 21, 60], [2, 78, 60], [3, 21, 139], [4, 135, 79]];
  return panel('The first four square costs are 1, 4, 9 and 16. Counting the tiles gives T(4) = 30.', 270,
    heading('One square per call')
    + grids.map(([k, x, y]) => {
      const pitch = k === 4 ? 29 : 19;
      const tone = k === 1 ? gold : k === 4 ? teal : blue;
      return repeat(k, i => repeat(k, j => rect(x + i * pitch, y + j * pitch, pitch - 2, pitch - 2, tone, 'none', 2)))
        + center(x + (k * pitch - 2) / 2, y + k * pitch + 16, `${k}²`, tone, 13);
    }).join('') + result(252, 'T(4) = 1 + 4 + 9 + 16 = 30'))
    + panel('For n equal to 8, the last four costs are each at least 16. All eight costs are at most 64. In general the sum is between n cubed over eight and n cubed.', 270,
      heading('Why the sum is cubic', 'n = 8')
      + path('M34 59H301V192H34Z', muted, 1, '3 4') + text(13, 63, 64, muted, 12)
      + repeat(8, i => {
        const h = 133 * ((i + 1) / 8) ** 2;
        return rect(37 + i * 33, 192 - h, 28, h, i < 4 ? blue : teal, 'none', 1)
          + center(51 + i * 33, 210, i + 1, muted, 13);
      }) + rect(169, 192 - 133 / 4, 127, 133 / 4, warm, gold, 1)
      + center(232, 180, '4 × 16', gold)
      + path('M33 159H169', gold, 1, '3 4') + text(13, 163, 16, gold, 12)
      + result(252, 'n³ / 8 ≤ T(n) ≤ n³'));
}

function merge() {
  return binaryTree(size => size, 'Merge sort', 'Work per call halves from 8 to 4 to 2. At depth three, each leaf costs 1.')
    + panel('At each internal level the number of calls times work per call equals 8. The eight leaves add 8 more for a total of 32.', 262,
      heading('More calls, smaller merges')
      + repeat(4, i => {
        const y = 62 + i * 41, count = 2 ** i;
        const tone = i === 3 ? gold : blue;
        return text(18, y + 5, `${count} × ${8 / count}`, tone, 15, 600)
          + repeat(count, j => rect(78 + j * 192 / count, y - 12, 192 / count, 24, i === 3 ? warm : cool, tone, 0))
          + repeat(8, j => dot(90 + j * 24, y, 4, tone))
          + center(292, y + 5, 8, tone, 15);
      }) + result(242, 'T(8) = 3 × 8 + 8 = 32'));
}

function shrinking() {
  return panel('A square of side 16 has 256 unit tiles. Three child squares each have side 4 and area 16. They cover 48 of the 256 tiles.', 270,
    heading('Size falls by a factor of 4')
    + repeat(16, i => repeat(16, j => {
      const child = i < 4 && j < 12;
      return rect(71 + j * 11, 46 + i * 11, 10, 10, child ? gold : cool, child ? 'none' : rule, 1);
    }))
    + repeat(3, j => path(`M${70 + 44 * j} 45h44v44h-44Z`, paper, 3))
    + path('M69 46H62V89H69', gold, 1) + center(49, 73, 4, gold)
    + path('M253 46H260V221H253', muted, 1) + center(277, 138, 16, muted)
    + result(253, '3 × 4² = 48 of 256 tiles', gold))
    + panel('With n = 16, the root costs 256, the three size-four calls cost 48 and the nine leaves cost 9. The total is 313.', 270,
      heading('Work per level', 'c = 1')
      + [256, 48, 9].map((v, i) => {
        const y = 59 + 56 * i, tone = [blue, gold, teal][i];
        return text(18, y, ['Root', '3 children', '9 leaves'][i], tone)
          + text(301, y, v, tone, 15, 650, 'end') + rect(18, y + 10, 284, 12, idle, rule, 2)
          + rect(18, y + 10, 284 * v / 256, 12, tone, 'none', 2);
      }).join('') + result(253, 'T(16) = 256 + 48 + 9 = 313'));
}

function induction() {
  return panel('When the input is floored after halving, sizes 4 and 5 use the claim for 2, and 6 and 7 use the claim for 3. Prove 2 and 3 first.', 256,
    heading('Which sizes need a base?')
    + center(160, 57, 'Choose c to cover both 2 and 3.', muted, 13)
    + repeat(4, i => path(`M${88 + 144 * Math.floor(i / 2)} 105L${52 + i * 72} 172`, muted, 1.5))
    + repeat(2, i => dot(88 + i * 144, 95, 22, warm, gold) + center(88 + i * 144, 100, i + 2, gold, 16))
    + repeat(4, i => dot(52 + i * 72, 179, 18, cool, blue) + center(52 + i * 72, 184, i + 4, blue, 15))
    + result(238, 'For n ≥ 4,  2 ≤ ⌊n/2⌋ < n'))
    + panel('At n = 8 and c = 2, the inductive target is 48. Each child has bound 16. Adding 8 gives an upper bound of 40, leaving 8 unused.', 256,
      heading('Test the bound', 'n = 8, c = 2')
      + text(18, 61, 'Target', muted) + text(302, 61, '2 × 8 × lg 8 = 48', ink, 14, 600, 'end')
      + rect(18, 74, 284, 14, soft, teal, 2)
      + text(18, 117, 'After substitution', muted)
      + [16, 16, 8, 8].map((v, i) => {
        const x = 18 + [0, 2, 4, 5][i] * 284 / 6, w = 284 * v / 48;
        const tone = [blue, blue, gold, teal][i];
        return rect(x, 129, w - 2, 36, [cool, cool, warm, soft][i], tone, 3)
          + center(x + w / 2, 152, v, tone, 15)
          + center(x + w / 2, 185, ['Child', 'Child', 'Add', 'Free'][i], tone, 13);
      }).join('') + result(238, 'T(8) ≤ 16 + 16 + 8 = 40 ≤ 48'));
}

function strengthen(d: number) {
  const child = 8 - d;
  const target = 16 - d;
  const total = child * 2 + 1;
  const tone = d ? teal : coral;
  const row = (y: number, n: number, color: (i: number) => string) =>
    repeat(n, i => rect(17 + 17 * i, y, 14, 23, color(i), 'none', 2));
  return panel(d ? 'The stronger claim 2n minus 1 saves one unit in each child. Seven plus seven plus one meets the new target of 15.'
    : 'The claim 2n allows each child 8 units. Adding one to 8 plus 8 gives an upper bound of 17, exceeding the target of 16.', 252,
    heading(d ? 'Try T(n) ≤ 2n − 1' : 'Try T(n) ≤ 2n')
    + text(18, 59, `Target for T(8) = ${target}`, muted)
    + row(70, target, () => muted)
    + text(18, 129, 'Two bounds for T(4), plus 1', muted)
    + row(141, total, i => i < child ? blue : i < child * 2 ? teal : gold)
    + path(`M${16 + target * 17} 63V172`, tone, 1.6, '3 3')
    + center(160, 191, `${child} + ${child} + 1 = ${total}${d ? '' : ' > 16'}`, tone, 16)
    + result(234, d ? 'The step now meets the target.' : 'The bound exceeds the target by 1.', tone));
}

function roots() {
  const exponents = [16, 8, 4, 2, 1];
  return panel('Four square roots take 65,536 to 256, then 16, 4 and 2. At 2 we stop.', 282,
    heading('Take a square root')
    + exponents.map((m, i) => {
      const y = 60 + i * 41;
      const tone = i === 4 ? gold : blue;
      return center(93, y + 5, (2 ** m).toLocaleString('en-US'), tone, 17)
        + text(196, y + 5, ['2¹⁶', '2⁸', '2⁴', '2²', '2¹'][i], tone, 17, 650)
        + center(159, y + 5, '=', muted)
        + (i === 4 ? '' : down(93, y + 11, 14, muted) + text(110, y + 22, '√', muted, 12));
    }).join('') + result(264, 'Stop at n = 2 after four steps.'))
    + panel('Taking the base-two logarithm maps the same sizes to 16, 8, 4, 2 and 1. Each step halves the exponent.', 282,
      heading('Halve the exponent', 'm = lg n')
      + exponents.map((m, i) => {
        const y = 60 + i * 41;
        const tone = i === 4 ? gold : teal;
        return text(18, y + 5, m, tone, 16, 650)
          + repeat(m, j => rect(55 + j * 15.5, y - 10, 13, 20, j < m / 2 ? tone : soft, tone, 2));
      }).join('') + result(264, 'lg(√n) = ½ lg n = m / 2'));
}

function transformed(branching: boolean) {
  const total = branching ? 32 : 4;
  return panel(branching ? 'For 2S(m/2) + m at m = 8, there are three internal levels costing 8 each and eight unit leaves.'
    : 'For S(m/2) + 1 at m = 8, there are three internal calls costing 1 each and one unit leaf.', 272,
    heading(branching ? 'Two calls per split' : 'One call per split')
    + center(160, 56, branching ? 'S(m) = 2S(m/2) + m' : 'S(m) = S(m/2) + 1', ink, 15)
    + repeat(4, i => {
      const y = 87 + i * 37, calls = branching ? 2 ** i : 1, cost = branching ? 8 / 2 ** i : 1;
      const tone = i === 3 ? gold : teal;
      return text(18, y + 5, `m = ${8 / 2 ** i}`, muted)
        + repeat(calls, j => rect(84 + j * cost * 20, y - 11, cost * 20 - 3, 22, i === 3 ? warm : soft, tone, 3)
          + repeat(cost, k => dot(92.5 + 20 * (j * cost + k), y, 3.5, tone)))
        + center(276, y + 5, `${calls} × ${cost}`, tone, 13);
    }) + result(254, `S(8) = T(256) = ${total}`));
}

function master() {
  const labels = ['Leaves', 'Balanced', 'Root'];
  const tones = [blue, teal, gold];
  const costs = [1, 2, 3].map(k => recurrenceLevels(4, 2, k, 3).map(row => row.total));
  return panel('With four calls of half size, linear work doubles by level, quadratic work is flat, and cubic work halves. Each bottom row has 64 unit leaves.', 273,
    heading('Same tree, different work')
    + center(160, 53, 'T(n) = 4T(n/2) + f(n)', muted, 14)
    + costs.map((series, k) => {
      const x = 62 + 98 * k;
      return center(x, 84, ['f = n', 'f = n²', 'f = n³'][k], tones[k], 15)
        + series.map((value, i) => {
          const y = 104 + i * 33, width = 84 * value / Math.max(...series);
          return center(x, y, value, ink, 13)
            + rect(x - width / 2, y + 5, width, 8, tones[k], 'none', 2);
        }).join('') + center(x, 249, labels[k], tones[k], 14);
    }).join(''))
    + panel('The critical exponent is 2. Case one gives Θ(n²), case two gives Θ(n² log n), and case three gives Θ(n³) with regularity ratio one half.', 273,
      heading('Compare with n²', 'log₂ 4 = 2')
      + ['Doubles', 'Stays flat', 'Halves'].map((name, i) => {
        const y = 63 + i * 74;
        return text(18, y, `Case ${i + 1}`, tones[i], 15, 650) + text(100, y, name, ink, 15, 650)
          + text(18, y + 21, ['8 + 16 + 32 + 64', '64 + 64 + 64 + 64', '512 + 256 + 128 + 64'][i], muted)
          + text(302, y + 21, `= ${costs[i].reduce((a, b) => a + b)}`, ink, 14, 600, 'end')
          + text(18, y + 42, ['T(n) = Θ(n²)', 'T(n) = Θ(n² lg n)', 'T(n) = Θ(n³)'][i], tones[i], 15, 650)
          + (i === 2 ? '' : path(`M18 ${y + 53}H302`, rule, 1));
      }).join(''));
}

function regularity() {
  // Draw the two 2 × 2 layers back to front in an oblique projection.
  const layer = (y: number, tone: string, fill: string) => repeat(4, i => {
    const x = 112 + (i % 2 - Math.floor(i / 2)) * 33;
    const top = y + (i % 2 + Math.floor(i / 2)) * 16;
    return path(`M${x} ${top}l30 15v31l-30 15 -30 -15v-31Z`, tone, 1, '', fill)
      + path(`M${x} ${top}l30 15 -30 15 -30 -15Z`, tone, 1, '', tone)
      + path(`M${x} ${top + 30}v31`, tone, 1);
  });
  return panel('For four calls of half size and cubic work, divide a cube into eight equal octants. Four child costs fill half the cube.', 260,
    heading('How big is one child?')
    + path('M49 85V166M175 85V166', muted, 1, '3 4')
    + layer(120, muted, idle) + layer(43, teal, soft)
    + path('M180 87H199', teal) + text(205, 83, '4 children', teal, 14, 650)
    + text(205, 103, '4 × ⅛ = ½', ink, 14)
    + path('M180 164H199', muted) + text(205, 160, 'Other half', muted)
    + text(205, 180, 'of the cube', muted)
    + result(242, 'One child costs (n/2)³ = n³ / 8'))
    + panel('The child work is four times one eighth, or half of the parent cost. The next level has one quarter and then one eighth.', 260,
      heading('Check all four children')
      + repeat(4, i => {
        const y = 66 + i * 40;
        return text(18, y + 5, `Level ${i}`, muted)
          + repeat(8 / 2 ** i, j => rect(91 + j * 20, y - 11, 17, 22, i ? teal : blue, 'none', 2))
          + center(279, y + 5, ['1', '½', '¼', '⅛'][i], i ? teal : blue, 16);
      }) + result(242, '4 f(n/2) = ½ f(n), so δ = ½'));
}

function harmonic() {
  return panel('With f(n) = n divided by lg n, internal levels at n equal to 16 cost 4, 16 over 3, 8 and 16. The leaves add 16.', 274,
    heading('The gap case', 'n = 16')
    + center(160, 54, 'T(n) = 2T(n/2) + n / lg n', muted)
    + repeat(5, i => {
      const y = 86 + i * 32, leaf = i === 4;
      return text(18, y + 5, leaf ? 'Leaves' : `16 / ${4 - i}`, leaf ? gold : ink)
        + rect(99, y - 10, 182 / (leaf ? 1 : 4 - i), 20, leaf ? gold : blue, 'none', 3);
    }) + result(257, 'T(16) = 16 H₄ + 16', gold))
    + panel('At internal depth i, 2 to the i calls share work n divided by h minus i, where h is lg n. Reversing the sum gives n times the harmonic number H sub h.', 274,
      heading('Read from the bottom up')
      + center(160, 57, 'Divide internal work by n.', muted)
      + repeat(4, i => {
        const y = 87 + 31 * i;
        return text(20, y + 5, ['1', '½', '⅓', '¼'][i], blue, 16, 650)
          + repeat(i + 1, j => rect(65 + j * 228 / (i + 1), y - 9, 228 / (i + 1), 18, j ? idle : blue, muted, 0));
      })
      + center(160, 217, 'H₄ = 1 + ½ + ⅓ + ¼', ink, 15)
      + result(257, 'Hₕ = Θ(lg h)   for h = lg n'));
}

function review() {
  return panel('Sixteen exercises cover three difficulty levels. The final knowledge check contains eleven questions.', 244,
    heading('Plan your practice')
    + ['Easy', 'Medium', 'Hard', 'Quiz'].map((name, i) => {
      const y = 62 + i * 39, count = [6, 5, 5, 11][i], tone = [teal, blue, gold, muted][i];
      return text(18, y + 5, name, tone)
        + repeat(count, j => dot(101 + 16 * j, y, 5.5, tone))
        + center(288, y + 5, count, tone);
    }).join('') + result(227, '16 exercises and 11 questions'))
    + panel('Try solving 2T(n/2) + n twice. Count lg n internal levels costing n each. Case 2 of the Master theorem gives the same order.', 244,
      heading('Try two methods')
      + center(160, 60, 'T(n) = 2T(n/2) + n', ink, 16)
      + path('M160 71V85H83V104M160 85H237V104M83 171V193H237V171M160 193V208', muted)
      + center(83, 122, 'Tree', blue, 15) + center(237, 122, 'Master', gold, 15)
      + center(83, 145, 'lg n levels', ink, 13) + center(83, 162, 'plus leaves', ink, 13)
      + center(237, 145, 'log₂ 2 = 1', ink, 13) + center(237, 162, 'Case 2', ink, 13)
      + center(160, 229, 'Θ(n lg n)', teal, 17));
}

function methods() {
  const choices = [
    ['n − 1', 'Unroll the calls', 'Sum the added work.'],
    ['√n', 'Change variables', 'Set m = lg n.'],
    ['a calls', 'Test the Master theorem', 'Check the gap or tie.']
  ];
  return panel('For n minus one, unroll. For square roots, change variables. For a calls on size n divided by b, test the Master theorem.', 250,
    heading('How does the input shrink?')
    + choices.map(([shape, title, action], i) => {
      const y = 71 + 68 * i;
      const tone = [blue, gold, teal][i];
      return center(51, y, shape, tone, 15) + (i === 2 ? center(51, y + 17, 'of size n/b', tone, 12) : '')
        + path(`M88 ${y - 3}h18m-5 -4 5 4 -5 4`, tone)
        + text(117, y - 2, title, ink, 14, 650) + text(117, y + 19, action, muted, 13);
    }).join(''))
    + panel('With unequal splits or a gap, draw a tree and sum the levels. Use substitution to prove a proposed bound, checking every required base case.', 250,
      heading('What if the test fails?')
      + center(160, 58, 'Unequal splits or a gap case', muted)
      + down(160, 69, 17)
      + center(160, 109, 'Draw a recursion tree', blue, 16)
      + center(160, 130, 'Sum level costs or estimate a bound.', ink, 13)
      + down(160, 144, 21)
      + center(160, 189, 'Prove a guess by substitution', teal, 16)
      + center(160, 210, 'Check the base range, then show', ink, 13)
      + center(160, 228, 'the bound survives one more step.', ink, 13));
}

function unequal() {
  return panel('Splitting 27 into thirds yields 9 and 18. Those split into 3 and 6, then 6 and 12. The largest branch always keeps two thirds.', 240,
    heading('Follow the longer branch')
    + [[27], [9, 18], [3, 6, 6, 12]].map((row, i) => {
      let x = 16;
      const y = 49 + i * 54;
      return row.map((size, j) => {
        const width = 288 * size / 27;
        const big = j === row.length - 1;
        const svg = rect(x, y, width - 2, 33, big ? warm : cool, big ? gold : blue, 4)
          + center(x + width / 2, y + 22, size, big ? gold : blue, 16)
          + (i < 2 ? down(x + width / 2, y + 36, 13, big ? gold : blue) : '');
        x += width;
        return svg;
      }).join('');
    }).join('') + result(225, 'Each complete row sums to 27.'))
    + panel('Use logarithms base three halves. The large branch decreases the logarithm by one. The small branch decreases it by log base three halves of three, which exceeds one.', 240,
      heading('Compare the two decreases')
      + center(160, 56, 'Use base 3/2 for L(x).', muted)
      + text(18, 88, 'L(n) − L(2n/3) = 1', gold, 15, 650)
      + rect(18, 99, 99, 16, gold, 'none', 2)
      + text(18, 148, 'L(n) − L(n/3) = L(3) ≈ 2.71', blue, 15, 650)
      + rect(18, 159, 99 * Math.log(3) / Math.log(1.5), 16, blue, 'none', 2)
      + path('M117 93V125M117 155V185', muted, 1, '3 3')
      + result(225, 'Both child logs drop by at least 1.'));
}

export const diagrams = {
  unroll: unroll(),
  constantSplit: constantSplit(),
  squares: squares(),
  merge: merge(),
  shrinking: shrinking(),
  induction: induction(),
  strengthen: strengthen(0) + strengthen(1),
  roots: roots(),
  transformed: transformed(false) + transformed(true),
  master: master(),
  regularity: regularity(),
  harmonic: harmonic(),
  review: review(),
  methods: methods(),
  unequal: unequal()
};
