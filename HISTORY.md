# Development history

The algorithms course began inside TutorConnect in May 2026. Its standalone
public edition was published on August 18, 2026.

## Recovered component history

The public history includes 14 filtered development commits from May 6 through
June 1, 2026, covering interactive artifacts, visualizers and math rendering.
Each imported commit retains its original author, committer, both timestamps
and message. Commit hashes change because file paths and parent trees change
when course components are separated from the private platform.

The import includes only these course component directories:

- `src/app/components/interactive-artifacts/`
- `src/app/components/formula-renderer/`
- `src/app/components/math-text/`

Earlier component snapshots use the same general learning terminology as the
public edition: five short assessment-related phrases were normalized to
learning, practice or common-mistake wording. Historical backend course data,
platform code, authentication, user data, operational files, textbooks and
lecture-note PDFs are excluded. This is a component-history import, not the
complete history of all course content.

The recovered lineage was joined to the existing public history with a merge
that keeps the current application source unchanged. The three original public
release commits remain intact; no published history was replaced.

## Commit map

The source hashes identify the original commits in the private TutorConnect
repository. The public links open their filtered component-only counterparts.

| Original date | Development commit | Source hash | Public commit |
| --- | --- | --- | --- |
| 2026-05-06 | Improve interactive course lesson UI | `78640de` | [`bc80608`](https://github.com/RyanBell-97/algorithms-course/commit/bc8060826bcd74aaa18365c001304843d65de55a) |
| 2026-05-06 | Add interactive artifacts to Unit 1 of Algorithms & Data Structures course | `770a832` | [`8deadf7`](https://github.com/RyanBell-97/algorithms-course/commit/8deadf75b68bb9a353fb0d2f9d98c26e4c4fb369) |
| 2026-05-07 | Unit 1 audit: fix raw-LaTeX formulas and renderer over-matching bug | `7fd3e66` | [`dc27f8c`](https://github.com/RyanBell-97/algorithms-course/commit/dc27f8c5d256373e9358ec60718c9840faed336f) |
| 2026-05-07 | L8 review: add three new interactive artifacts and visual roadmap | `1cb9059` | [`b7486ef`](https://github.com/RyanBell-97/algorithms-course/commit/b7486efd760d31b12806d2d9c63cc915a02f4a76) |
| 2026-05-07 | Populate Unit 2 (Recurrences) with full richContent, exercises, and interactive artifacts | `0997025` | [`d748e07`](https://github.com/RyanBell-97/algorithms-course/commit/d748e0733a9a35a258ac3962a765c1e5e5f6c2b0) |
| 2026-05-20 | Unit 4 (Search Trees): add interactive BST and red-black tree visualizers | `1c4c9ca` | [`5702474`](https://github.com/RyanBell-97/algorithms-course/commit/5702474a90fe71cf204d9a2997f56120228d263b) |
| 2026-05-20 | Fix responsive tree visualizer layout | `4150584` | [`9bdb1f9`](https://github.com/RyanBell-97/algorithms-course/commit/9bdb1f9178d6cc07444442ccf70ae899bf2fd826) |
| 2026-05-21 | Unit 1 (Algorithm Analysis): rebuild the 10 interactive artifacts as a dedicated lab | `d10ac63` | [`781c72c`](https://github.com/RyanBell-97/algorithms-course/commit/781c72c37ef7601e01fc9f13f6e8d21414ea4056) |
| 2026-05-21 | Build Unit 2 recurrence labs | `2c3437f` | [`18bcc40`](https://github.com/RyanBell-97/algorithms-course/commit/18bcc4081bfd16136d757cf3f12ef8acdd3a1561) |
| 2026-05-21 | Upgrade Unit 3 sorting labs | `b1045a0` | [`5783829`](https://github.com/RyanBell-97/algorithms-course/commit/5783829c0b544ffce4c936b173aabb75f5f808a5) |
| 2026-05-21 | Unit 5 (Hashing): add a dedicated interactive hashing lab | `c68a9ce` | [`ffbc7ba`](https://github.com/RyanBell-97/algorithms-course/commit/ffbc7ba843b6f20d99acafbf5b0fbbc30c98c2cd) |
| 2026-05-21 | Unit 6 (Binomial Heaps): add a dedicated interactive heap lab | `e2ca36f` | [`3da6f44`](https://github.com/RyanBell-97/algorithms-course/commit/3da6f44027b6ef540db94a45a51cea534f12ef97) |
| 2026-05-21 | Unit 7 (Amortized Analysis): add a dedicated interactive analysis lab | `11396bb` | [`afba266`](https://github.com/RyanBell-97/algorithms-course/commit/afba266c64f66b76ba6de655321ae80368552b5f) |
| 2026-06-01 | Optimize frontend production delivery | `c024999` | [`968b453`](https://github.com/RyanBell-97/algorithms-course/commit/968b453811f5f65d2c6d6cd2c759b17eb606984f) |
