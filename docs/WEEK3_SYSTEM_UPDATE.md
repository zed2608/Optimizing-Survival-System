# Week 3 system and programming — technical checking handoff

Date: 10 December 2026. Base: integrated `deploy-sandbox`, commit `5a165a3`. Review branch: `week3-consultation-revisions`. This is a technical progress record, not an approved or signed consultation form.

## Changes prepared for review

- Planting-window labels now distinguish the start and end of the planned planting activity. Both compact and large month indicators show Jan–Dec abbreviations, retain visual season/window markers, and provide accessible wording. Guide/tour wording is aligned.
- Map-view control displays the active Simple or Detailed mode; the existing basemap, optional layers, and legend controls are retained.
- An Ask button opens a planting-assistant prototype within Help. It looks up current API species records, planting months, current-window season status, recorded elevation/slope ranges, and the loaded plan's planned counts. It provides the source basis and handles unavailable records, ambiguous names and unsupported questions. It does not invoke an LLM, predict survival, infer a site recommendation, or create/modify a plan.
- Regression test now covers the existing fifth benchmark method (spatial pass) in every purpose/layout combination, including hard-constraint violations and non-increasing same-species cluster counts. No matching, RF, suitability, or survival algorithms were altered.

## Verification

- Production frontend build: passed (Vite chunk-size warning remains).
- New assistant tests: 7 passed.
- All frontend tests: 128 passed, 1 existing theme-lint failure (fixed dark map-loading colors in the base branch). A forced test-run exit was used because an existing test process did not finish naturally.
- Targeted ESLint on updated/new standalone UI and assistant files: passed.
- Selected backend suites (API season, matching, survival, RF source, score sites): 101 passed, 21 skipped; warnings remain. The original stale benchmark expectation was 24 rows although the existing implementation generates 30; test corrected and strengthened.
- Live local API smoke check: /health returned HTTP 200; /species returned 45 records and Narra's stored months 5;6;7.
- Browser end-to-end check: not completed; the local Chromium wrapper had no browser binary. Verify visual layout, mobile, assistant interaction, map switching and compact month labels on a working browser before approval.

## Existing spatial benchmark (rules-source regression, 300 requested trees per scenario)

| Purpose | Point layout same-species neighbour counts, before → after |
| --- | ---: |
| Urban | 27 → 14 |
| Planting | 22 → 6 |
| Watershed | 40 → 10 |

Block scenarios had 0 → 0 recorded cluster counts; all six spatial scenarios had zero recorded hard-constraint violations. These are algorithmic benchmark results on the packaged dataset, not field-survival measurements; the test configuration uses rules-source suitability rather than RF. Do not present these as empirical survival improvements.

## Demo / checking sequence

1. Open the integrated prototype from this review branch; choose planned planting dates and inspect the Jan–Dec strip.
2. Switch Simple / Detailed map modes and inspect the layer options.
3. Open Ask and try “When can I plant Narra?”, “How many species are in the dataset?”, and “Summarize my planting plan.” Create/load a plan first for the last question.
4. Demonstrate an existing report export and survival monitoring where those are available. Identify planned trees versus actual dated field observations.
5. Request adviser approval for the assistant's limited scope, RF-vs-rules reporting, any further interface work, and field-validation plan.

## Remaining

- Browser verification and group review before merging or deploying.
- Confirm whether the adviser expects generative AI/NLP beyond this bounded lookup, and whether to support Filipino queries or selected-location retrieval.
- Confirm satellite credentials/data availability, export/report requirements, and survival field data. Do not imply deployment or completed field validation.
- Align manuscript Chapter 4 with actual code: RF agreement with expert-rule targets is not validation of real-world survival; describe spatial penalty, hard constraints, planting layouts, testing setup and limitations accurately.
- Obtain the required adviser/instructor signatures on the actual submission documents. No signature or percentage is asserted by this note.
