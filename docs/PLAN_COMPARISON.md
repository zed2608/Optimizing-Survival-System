# Plan allocation comparison

`POST /plan-event/compare` runs two allocations without writing a saved plan, campaign, or field-check event. Its request uses the `PlanRequest` fields and the same planting-window query parameters as `POST /plan-event`; `campaign` is rejected. The selected area, season filter, field-check exclusions, suitability source, slope mode, species mix/counts, layout, and seed are resolved once and shared by both runs.

The response contains:

- `baseline`: the manuscript-aligned Hungarian assignment without a spatial penalty.
- `experimental`: Hungarian assignment with the current spatial penalty applied and reported as experimental.
- `allocation` in each variant: complete plan rows, including stable `point_id`, species, scores, and block-layout fields when applicable. These rows preserve the selected allocation for a later save operation.
- `metrics` and `palette`: placed/unmatched totals, W summary, and the shared species quotas.
- `differences`: point IDs classified as `added`, `removed`, `reassigned`, or `unchanged`; changed entries include their complete before/after rows.
- `input_fingerprint`: a SHA-256 identifier for the resolved request, data, solver configuration, and field-exclusion snapshot.

If either solver cannot place the full requested allocation, the endpoint returns HTTP 400 with the affected run's placed and unmatched tree counts instead of presenting an incomplete comparison. A caller should recompute the comparison when its inputs change before persisting a selected allocation. The fingerprint is not a saved-run token; the comparison endpoint itself has no persistence operation. Allocation differences describe solver output only and do not establish ecological or survival benefit.
