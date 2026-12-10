// Exported too: PlantingHistoryCard.jsx (the per-map-point "who planted it and how is it doing" card, reachable by clicking
// any point - not just a point inside the plan presently open) reuses these same words and the same LogForm, so the labels
// and the save flow read identically whether you got here through a saved plan's Survival tab or through the map.
export const ROUND_WORDS = { '3_month': '3 months', '6_month': '6 months', '1_year': '1 year', '5_year': '5 years', '10_year': '10 years', '50_year': '50 years', other: 'Other check' }
export const STATE_WORDS = { done: 'Checked', due: 'Due now', overdue: 'Overdue', upcoming: 'Upcoming' }
export const STATE_ICON = { done: 'check', due: 'warn', overdue: 'warn', upcoming: 'calendar' }
export const STATUS_WORDS = { survived: 'Survived', dead: 'Dead', not_found: 'Not found', cut: 'Cut (removed)' }
export const CAUSE_WORDS = { drought: 'Drought', pest_disease: 'Pest or disease', flooding: 'Flooding', typhoon_wind: 'Typhoon / wind', vandalism: 'Vandalism', construction: 'Construction', unknown: 'Unknown', other: 'Other' }
// round 26: a tree deliberately removed (maturity, hazard, and so on), as opposed to one that died on its own. The origin
// decides the DENR Memorandum Order No. 2012-02 replacement-seedling count (see pipeline/survival.py).
export const CUT_ORIGIN_WORDS = { naturally_growing: 'Naturally growing (wild)', planted: 'Deliberately planted', registered_plantation: 'Registered tree plantation / titled timber land' }
export const CUT_REASON_WORDS = { maturity: 'Reached maturity', hazard: 'Safety hazard', disease_pest: 'Disease or pest', storm_damage: 'Storm damage', construction: 'Construction', other: 'Other' }
// Shown as a live preview only, before saving; the server recomputes and returns the authoritative figure on the saved event,
// per DENR Memorandum Order No. 2012-02 (https://forestry.denr.gov.ph/fmb_web/wp-content/uploads/2023/06/dmo-2012-02.pdf).
export const DENR_RATIOS = { naturally_growing: 100, planted: 50, registered_plantation: 0 }

