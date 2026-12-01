# Crimsprint ACT mode — implementation plan

[FROM CODEBASE + supabase/migrations/0010_exam_targets.sql @ c5d33e0] Baseline: Crimsprint main, read from a separately pulled checkout. All paths below are relative to that repository. Counts describe committed seed content, not hosted inventory.

[ASSUMPTION] Budget one feature or one editorial batch plus its checks per session. Repeat a content batch if editorial review rejects candidates. Core budget: 28 sessions (9 code/release + 19 content); optional Science adds three editorial sessions. Writing is a separate decision.

| Phase | Deliverable | Estimated Plus sessions |
|---|---|---:|
| [ASSUMPTION] 1 | Exam contracts | 1 |
| [ASSUMPTION] 2 | Content storage and import | 1 |
| [ASSUMPTION] 3 | Exam settings | 1 |
| [ASSUMPTION] 4 | Practice selection and path | 1 |
| [ASSUMPTION] 5 | Passage and exhibit reader | 1 |
| [ASSUMPTION] 6 | Linear form assembly | 1 |
| [ASSUMPTION] 7 | Timed mock delivery | 1 |
| [ASSUMPTION] 8 | Scores and reporting | 1 |
| [ASSUMPTION] 9 | Math content | 8 × 1 |
| [ASSUMPTION] 10 | English content | 5 × 1 |
| [ASSUMPTION] 11 | Reading content | 6 × 1 |
| [ASSUMPTION] 12 | Science content (optional) | 3 × 1 |
| [ASSUMPTION] 13 | Launch gate | 1 |

## 1. Enhanced ACT format

[VERIFIED + <https://www.act.org/content/act/en/products-and-services/the-act/test-preparation/act-exam-sections-and-structure.html>] Standard-time blueprint. The difference between presented and scored counts is embedded field testing.

| Section | Presented | Scored | Minutes |
|---|---:|---:|---:|
| English | 50 | 40 | 35 |
| Mathematics | 45 | 41 | 50 |
| Reading | 36 | 27 | 40 |
| Science (optional) | 40 | 34 | 40 |
| Writing (optional) | 1 essay prompt | 1 essay | 40 |

[VERIFIED + <https://www.act.org/content/act/en/products-and-services/the-act-educator/the-act-test/enhancements-k12.html>] For state/district administrations, Science participation can be set by contract. Individual opt-in fits a self-directed practice product.

[VERIFIED + <https://www.act.org/content/dam/act/unsecured/documents/K12-Webinar-Series-FAQ.pdf>] The enhanced assessment is linear across sections. Math uses four choices per question. [VERIFIED + <https://www.act.org/content/act/en/products-and-services/the-act/test-preparation/act-exam-sections-and-structure.html>] All Math questions are multiple choice; there is no student-produced response. English uses passage-linked editing questions.

[VERIFIED + <https://www.act.org/content/act/en/products-and-services/the-act/test-day/calculator-policy.html>] Calculators are permitted on Math only. Four-function, scientific and graphing models are permitted subject to ACT’s restrictions, including prohibited CAS models and required modifications. Link the current policy from the mock intro rather than maintaining a model whitelist.

[VERIFIED + <https://www.act.org/content/act/en/products-and-services/the-act/scores/understanding-your-scores.html>] English, Math, Reading and optional Science are each 1–36. Average the three core scaled scores and round to the nearest integer (half up) for the 1–36 Composite. Science and Writing do not enter it. Writing is separately scored 2–12. Wrong answers carry no deduction.

[VERIFIED + <https://www.act.org/content/dam/act/unsecured/documents/ACT-Ntl-Enhancements-Scoring-Key-and-Conversion-Tables.pdf>] ACT publishes raw-to-scale conversion keys for designated practice forms. A conversion for Crimsprint-authored forms is **not stated**. [VERIFIED + <https://www.act.org/content/dam/act/unsecured/documents/K12-Webinar-Series-FAQ.pdf>] ACT does not specify a fixed passage count in its webinar FAQ.

## 2. Category crosswalk and item budget

[FROM CODEBASE + data/skill-taxonomy.json, scripts/build-seed.ts, data/items/math.json, data/items/rw.json, data/items/rw/, supabase/seed.sql, supabase/seed-items.json] The 29 skills comprise 19 Math and 10 R&W. The build combines 24 base R&W items and 176 compact-source items into 200 (20 per skill). Math contributes 392 (16 skills × 20 and three × 24). The generated SQL and JSON represent the same 592 items. Of the Math items, 277 already have four choices, 115 are SPR and zero have five choices.

[VERIFIED + <https://www.act.org/content/act/en/products-and-services/the-act/scores/understanding-your-scores.html>] The first column below uses the score-report labels, including its ampersands. [VERIFIED + <https://www.act.org/content/act/en/products-and-services/the-act-educator/the-act-test/enhancements-k12/faqs.html>] The enhanced educator FAQ expands the third Science label to “Evaluating Scientific Arguments and Models with Evidence.” [VERIFIED + <https://www.act.org/content/act/en/products-and-services/the-act/scores/understanding-your-scores.html>] Writing has four scoring domains, distinct from the multiple-choice reporting categories.

[ASSUMPTION] Each disposition is an editorial planning judgment. REUSE means an unchanged item can enter ACT practice after review. ADAPT means the source skill carries over but the item needs rewriting or grouping. NEW means original content is budgeted. A category can contain all three. These are candidate counts, not certification of individual items. Skill suffixes below refer to the committed taxonomy.

| Official category / domain | Disposition and source skill coverage |
|---|---|
| English · Production of Writing | ADAPT eoi.transitions and eoi.synthesis (40). Replace note-based synthesis with revision, relevance, ordering and development decisions in a shared passage. |
| Knowledge of Language | NEW 20 precision, concision and tone edits. Reserve cs.wic for Reading to avoid counting the same items twice. |
| Conventions of Standard English | ADAPT sec.boundaries and sec.form (40). Preserve rules and anchor each edit to a passage span. |
| Math · Preparing for Higher Math | REUSE/ADAPT parent of the next five rows. Aggregate their counts once. |
| Number & Quantity | NEW two 20-item skill pools, number systems/complex arithmetic and vectors/matrices. Review equivalent-expression overlap. |
| Algebra | REUSE/ADAPT alg.lin1, lin2, systems, ineq and adv.equiv, nonlin_eq. Classify by the operation tested. |
| Functions | REUSE/ADAPT alg.linfn and adv.nonlin_fn. Review representation and function-family breadth. |
| Geometry | REUSE/ADAPT geo.area, lines, circles and trig. Check geometric reasoning as well as formula substitution. |
| Statistics & Probability | REUSE/ADAPT psda.onevar, twovar, prob, inference and claims. Check sampling and study-design coverage. |
| Integrating Essential Skills | REUSE/ADAPT psda.ratios and percent plus suitable multistep items; review the reasoning required for each classification. |
| Modeling | REUSE/ADAPT as a secondary tag on qualifying applications from any Math pool. Do not add an exclusive slot quota or count items twice. |
| Reading · Key Ideas & Details | ADAPT ii.central and ii.inferences (40) to shared literary/informational passages and evidence spans. |
| Craft & Structure | ADAPT cs.wic and cs.structure (40) to vocabulary, purpose and perspective in longer context. |
| Integration of Knowledge & Ideas | ADAPT ii.evidence and cs.crosstext (40) to linked evidence, argument and paired passages. |
| Science · Interpretation of Data | NEW 20 table/graph questions. Reuse chart-reading concepts from psda, author scientific stimuli. |
| Scientific Investigation | NEW 20 on design, variables, controls and procedural changes. |
| Evaluation of Models & Results | NEW 20 comparing competing explanations, predictions and evidence. |
| Writing · Ideas and Analysis / Development and Support / Organization / Language Use and Conventions | NEW for all four domains if enabled. One response supplies evidence across four rubric dimensions. Exclude essays from the MCQ budget. |

[ASSUMPTION] **Core baseline: 277 reusable candidates, 315 adaptations (115 Math + 80 English + 120 Reading), 60 net-new items (40 Math + 20 English).** With Science, net-new rises to 120 and the planned pool to 712 (652 core). Convert each SPR into a distinct ACT variant with three plausible wrong answers and feedback. Preserve its SAT original. Any rejected candidate or uncovered skill increases the budget; 20 per skill is a curriculum floor, not proof a weighted form can be built. Count eligible grouped sets and scored-category quotas before promising multiple distinct mocks.

## 3. Application changes and compatibility

[FROM CODEBASE + supabase/migrations/0010_exam_targets.sql, src/lib/exams.ts] Profiles and mocks default to SAT and accept sat/psat. Profile score checks permit 320–1600 in tens; validate_exam_scores narrows by exam. scoreOptions also steps by ten. start_mock_v2 delegates every non-PSAT target to the SAT engine.

[ASSUMPTION] Migrate database first behind a disabled ACT flag. Widen both target checks in one transaction, preserve defaults and existing mock targets, and add an ACT-only 1–36 integer branch to both score checks and the RPC validator. Preserve existing SAT/PSAT database acceptance for historical rows; audit before tightening any legacy range. Validate score and target together on switch. Keep legacy signatures, grants and result shapes. Release a client tolerant of unfamiliar targets before any profile or league row can expose ACT. For stale clients on ACT accounts gate writes/starts and prompt refresh; never silently create a SAT mock. Roll back via the flag, retaining readable attempts.

[FROM CODEBASE + supabase/migrations/0001_init.sql, supabase/migrations/0006_learning_path.sql, src/lib/path.ts, src/app/(app)/practice/page.tsx] Skill sections and path/drill logic assume rw/math; path prerequisites, placement and chests are domain-based. [ASSUMPTION] Add an exam curriculum mapping for shared skills/items, ACT section and unit order, original passage groups, stable anchors, exhibits, scored flags and secondary category tags. Snapshot exam on sessions as well as mocks. Filter selection, mastery, review, diagnostic, progress and prerequisites by curriculum/attempt exam. Scope legacy selectors to the legacy bank before publishing any new rows. Keep optional Science off the core unlock chain. Add get_home_v2 and version changed session/path payloads; verify old direct calls cannot draw ACT material.

[FROM CODEBASE + scripts/build-seed.ts, scripts/load-items.ts] The build enforces SAT R&W passage lengths; the loader skips an entire skill if any item exists. [ASSUMPTION] Give ACT its own validation, stable IDs and retry-safe upserts. Render shared annotated passages in lessons and mock review, with answer-specific reasoning. Science needs accessible tables, figures, legends and experimental setups. Use ACT Math tools only in Math and audit the available operations against the calculator policy.

[FROM CODEBASE + supabase/migrations/0002_gamification_mock_admin.sql, supabase/migrations/0010_exam_targets.sql, src/app/mock/[id]/page.tsx] Stages 0–3 represent two modules per SAT section. State has rw/math, module and route assumptions; PSAT score estimates use difficulty and theta. [ASSUMPTION] Add a versioned ACT section plan with server deadlines, frozen form/version and optional-section choices. Keep answer, flag and review primitives only where ownership, stage and payload contracts match. Give start/state/submit/resume a v3 entry point where v2 already exists. Assemble whole passage sets and exact scored/field-test counts up front. Enforce stage-checked, idempotent advance on submit and timeout. Handle shortages before charging time or creating a partial mock. Keep private answer keys off active payloads.

[ASSUMPTION] For preview use a versioned, explicitly provisional section estimate, e.g. round(1 + 35 × correct/scored count). Zero correct yields 1, all correct yields 36. Exclude field tests and count blanks as incorrect. Round each section first: E 20/40 → 19, M 20/41 → 18, R 20/27 → 27; Composite round(64/3) = 21. Display raw counts and “Crimsprint practice estimate” together. Gate public estimates on calibration review; preserve the scoring version with results.

[FROM CODEBASE + src/lib/exams.ts, src/lib/onboardingDraft.ts, src/app/(app)/progress/page.tsx, src/app/(app)/leaderboards/page.tsx, supabase/migrations/0010_exam_targets.sql] Exam options come from profiles; progress types expect two sections and mock totals with ranges. League data can expose another learner’s exam. [ASSUMPTION] Add the third onboarding/settings option, single-point goal steps, exam-specific labels and explicit score reselection on switch. Version progress results where the shape changes. Filter graphs by exam, label historical attempts by their saved target, suppress PSAT Selection Index on ACT, and retain points as the league metric.

## 4. Session-sized build phases

[ASSUMPTION] Each acceptance check is for a future isolated preview with synthetic fixtures. Migration “Yes” denotes a future additive migration. Content phases own source data and editorial checks only. Use seeded fixtures for code-phase previews until authoring is complete.

| Phase and goal | Files to touch | Migration | Tests / review | Preview acceptance |
|---|---|---|---|---|
| [ASSUMPTION] 1 · Exam contracts | New supabase/migrations/0011_*.sql, tests/legacyExamMigration.test.ts, tests/psat.test.ts | Yes | Test defaults, old writes, invalid cross-scale scores, grandfathered rows, role grants. | Old preview completes SAT onboarding and resumes a PSAT mock against the expanded schema. |
| [ASSUMPTION] 2 · Content storage and import | New migration, scripts/build-seed.ts, scripts/load-items.ts, data/skill-taxonomy.json | Yes | Test stable external IDs, duplicate import, interrupted batch, passage order, cross-exam isolation. | Import a preview fixture twice and see one passage set and the same item count. |
| [ASSUMPTION] 3 · Exam settings | src/lib/{exams,account,onboardingDraft}.ts, src/app/onboarding/page.tsx, src/app/(app)/settings/page.tsx, tests/psat.test.ts | No | Test draft restore, switch, unknown targets, every boundary and step. | Choose ACT, save 24→30, refresh, switch back and verify the SAT scale. |
| [ASSUMPTION] 4 · Practice selection and path | New migration, src/lib/path.ts, src/components/Path.tsx, src/app/(app)/{learn,practice}/page.tsx, tests/dbPath.test.ts | Yes | Test diagnostic, lesson, drill, review, unlock and chest filters for each target. | Complete an English unit, switch to PSAT and verify the original path and review queue. |
| [ASSUMPTION] 5 · Passage and exhibit reader | src/app/session/[id]/page.tsx, src/components/{Tex,MathTools}.tsx, proposed shared passage component, tests/session.test.ts | No | Test span anchors, keyboard navigation, table headers, accessible figures, option rationales. | Open a grouped English edit and a Science fixture at phone width, answer and inspect the explanation. |
| [ASSUMPTION] 6 · Linear form assembly | New migration, proposed tests/actForms.test.ts | Yes | Check quotas, field-test slots, unique IDs, whole sets, crossed Modeling tags, shortage rollback and no answer leakage. | Preview fixture produces the same later sections after perfect and zero-score starts. |
| [ASSUMPTION] 7 · Timed mock delivery | New migration, src/app/(app)/mock/page.tsx, src/app/mock/[id]/page.tsx, tests/db4b.test.ts | Yes | Test server deadlines, skipped items, flags, concurrent submit, expiry on reload and persisted opt-ins. | Resume mid-section, submit twice and observe one advance with the correct next timer. |
| [ASSUMPTION] 8 · Scores and reporting | New migration, src/app/mock/[id]/page.tsx, src/app/(app)/{progress,leaderboards}/page.tsx, src/components/AppShell.tsx, proposed tests/actScores.test.ts | Yes | Test endpoints, monotonicity, rounding, missing sections, optional exclusions, mixed history and league badges. | Finish a fixture and compare its raw counts, section estimates and Composite with the worked example below. |
| [ASSUMPTION] 9 · Math content | Proposed data/items/act/math/ batches and review manifests | No | Review 277 candidate classifications across batches. Convert 115 SPRs in six batches of ≤20. Author two batches of 20 gap items. Validate keys, distractors, explanations and tags. | Inspect each batch in preview practice, then assemble a 45-question form with four distinct choices per item. |
| [ASSUMPTION] 10 · English content | Proposed data/items/act/english/ passage sets | No | Four batches of 20 adaptations and one batch of 20 original language edits. Review each anchor and all rationales. | Read each passage with its questions in order and verify every marked span survives phone layout. |
| [ASSUMPTION] 11 · Reading content | Proposed data/items/act/reading/ passage sets | No | Adapt 120 candidates in six batches of 20. Verify evidence locations, paired-text references and distractors. | Complete a 36-item form and trace each reviewed answer to its passage. |
| [ASSUMPTION] 12 · Science content (optional) | Proposed data/items/act/science/ passage sets and original figures | No | Author 20 items per category, verify units, controls, competing claims, alt text and keys. | Toggle Science on, finish 40 questions and compare the same core Composite with Science off. |
| [ASSUMPTION] 13 · Launch gate | src/lib/config.ts, tests/harness.ts, tests/{psat,legacyExamMigration}.test.ts, proposed ACT smoke tests | No | Run mixed-client matrix, blueprint inventory, accessibility and full preview journeys. Reject undersupplied forms. | New account finishes core ACT. Returning SAT and PSAT accounts finish old mocks and see their own histories. |

## 5. Decisions, risks and sources

- [ASSUMPTION] **Launch scope.** Choose core only or include Science. Reserve a separate opt-in at mock start. Defer Writing unless there is a budget for prompts, rubric review and essay storage. A timed self-review essay can ship separately; automated essay feedback as proposed needs a server-side AI API, a per-use budget, consent/retention rules, rate limits and review of grading consistency. Decide whether feedback alone or a rubric estimate is acceptable.
- [ASSUMPTION] **Content and estimates.** Decide how many non-overlapping full forms launch, whether form items can appear in drills, who signs off coverage and what validation permits public scaled estimates. A single shared set may satisfy an item count yet leave too few independent passages. Reserve complete forms before filling the practice queue.
- [ASSUMPTION] **Account switching.** Decide whether shared Math mastery transfers and whether to remember goals per exam. Default to separate progress and archived attempt history; never infer a 1–36 goal from a SAT score.
- [VERIFIED + <https://www.act.org/content/dam/act/unsecured/documents/ACT-UserHandbook.pdf>] ACT’s educator handbook identifies ACT® as a registered trademark of ACT, Inc. [ASSUMPTION] Candidate footer: “ACT is a registered trademark of ACT, Inc.; Crimsprint is not affiliated with ACT, Inc.” Confirm final attribution and permissions before launch. Use original prompts, passages and graphics.

### Source index

- [VERIFIED + <https://www.act.org/content/act/en/products-and-services/the-act/test-preparation/act-exam-sections-and-structure.html>] Section structure, timing and content
- [VERIFIED + <https://www.act.org/content/act/en/products-and-services/the-act/scores/understanding-your-scores.html>] Score calculation, reporting categories and Writing domains
- [VERIFIED + <https://www.act.org/content/act/en/products-and-services/the-act-educator/the-act-test/enhancements-k12/faqs.html>] Enhanced educator blueprint and Science naming
- [VERIFIED + <https://www.act.org/content/dam/act/unsecured/documents/K12-Webinar-Series-FAQ.pdf>] Linear delivery, passage counts and four-option Math
- [VERIFIED + <https://www.act.org/content/act/en/products-and-services/the-act/test-day/calculator-policy.html>] Calculator policy
- [VERIFIED + <https://www.act.org/content/dam/act/unsecured/documents/ACT-Ntl-Enhancements-Scoring-Key-and-Conversion-Tables.pdf>] Form-specific practice scoring key
- [VERIFIED + <https://www.act.org/content/act/en/products-and-services/the-act-educator/the-act-test/enhancements-k12.html>] School-day Science optionality
- [VERIFIED + <https://www.act.org/content/dam/act/unsecured/documents/ACT-UserHandbook.pdf>] Trademark attribution

[FROM CODEBASE + data/skill-taxonomy.json, data/items/, supabase/seed.sql, supabase/seed-items.json, scripts/build-seed.ts, scripts/load-items.ts] Inventory and publishing sources. [FROM CODEBASE + supabase/migrations/0001_init.sql, supabase/migrations/0002_gamification_mock_admin.sql, supabase/migrations/0006_learning_path.sql, supabase/migrations/0010_exam_targets.sql] Database contracts. [FROM CODEBASE + src/lib/exams.ts, src/lib/onboardingDraft.ts, src/lib/path.ts, src/app/(app)/practice/page.tsx, src/app/(app)/progress/page.tsx, src/app/(app)/leaderboards/page.tsx, src/app/mock/[id]/page.tsx] Client contracts. Paths in the phase table also identify proposed implementation and test locations.
