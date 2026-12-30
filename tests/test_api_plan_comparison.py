"""Synthetic coverage for plan comparison that does not require saved score artifacts."""
import json
import sys
from pathlib import Path
from types import SimpleNamespace

import numpy as np
import pandas as pd
import pytest
from fastapi import HTTPException

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "pipeline"))
import api_v2  # noqa: E402
import matching as mt  # noqa: E402
import run_plan as rp  # noqa: E402


@pytest.fixture
def comparison_data(monkeypatch):
    species = pd.DataFrame({
        "species_id": [1, 2], "common_name": ["A", "B"], "genus": ["GA", "GB"],
        "spacing_min_m": [10.0, 10.0], "spacing_max_m": [15.0, 15.0],
        "planting_months": ["5;6;7", "5;6;7"], "is_dioecious": [False, False],
        "category_raw": ["timber", "timber"], "use_tags": ["timber", "timber"],
    })
    sites = pd.DataFrame({
        "point_id": np.arange(100, 130), "lon": np.linspace(121.0, 121.03, 30), "lat": 14.7,
        "utm_e": np.arange(30) * 100.0, "utm_n": np.zeros(30), "zone_desc": "Forest Zone", "slope_pct": 5.0,
    })
    context = mt.Context(sites, species, np.tile([[0.85, 0.9]], (len(sites), 1)), {"urban": np.array([0.8, 0.75])},
                         Path("unused.csv"), {})
    data = SimpleNamespace(
        ctx=context, cfg={"default_seed": 19, "layout_mode": "blocks", "field_exclude_not_plantable": True, "data_dir": "processed"},
        field_ex_ids={100}, field_current={}, zoning_on=False, dataset={"combined_hash12": "synthetic-test"},
        score_run={"slope_mode": "graded"}, species_idx={1: 0, 2: 1},
    )
    monkeypatch.setattr(rp, "fetch_pair_info", lambda _path, _pairs: {})
    monkeypatch.setattr(api_v2, "save_plan", lambda *_args, **_kwargs: pytest.fail("comparison tried to save a plan"))
    monkeypatch.setattr(rp, "write_plan", lambda *_args, **_kwargs: pytest.fail("comparison tried to write a plan"))
    return data


def test_comparison_returns_repeatable_exact_allocations_and_changes_fingerprint_for_stale_inputs(comparison_data):
    data = comparison_data
    request = api_v2.PlanRequest(purpose="urban", species_counts={1: 10, 2: 10}, seed=19, layout_mode="blocks")

    first = api_v2.plan_compare(request, q_season=None, d=data)
    repeated = api_v2.plan_compare(request, q_season=None, d=data)

    assert first["input_fingerprint"] == repeated["input_fingerprint"]
    assert first["baseline"]["allocation"] == repeated["baseline"]["allocation"]
    assert first["experimental"]["allocation"] == repeated["experimental"]["allocation"]
    assert first["baseline"]["method"] == first["experimental"]["method"] == "hungarian"
    assert first["baseline"]["experimental"] is False
    assert first["experimental"]["experimental"] is True
    assert first["context"]["field_checks"]["excluded_points"] == 1
    assert all(row["point_id"] != 100 for variant in (first["baseline"], first["experimental"]) for row in variant["allocation"])
    assert all("trees_planned" in row for variant in (first["baseline"], first["experimental"]) for row in variant["allocation"])
    assert first["differences"]["counts"]["unchanged"] + first["differences"]["counts"]["added"] + first["differences"]["counts"]["reassigned"] == first["experimental"]["metrics"]["allocation_count"]
    json.dumps(first, allow_nan=False)

    data.ctx.S[1, 0] -= 0.01
    recomputed = api_v2.plan_compare(request, q_season=None, d=data)
    assert recomputed["input_fingerprint"] != first["input_fingerprint"]
    data.field_current[101] = {"status": "verified_plantable", "disputed": False}
    field_changed = api_v2.plan_compare(request, q_season=None, d=data)
    assert field_changed["input_fingerprint"] != recomputed["input_fingerprint"]


def test_comparison_rejects_campaigns_and_unknown_areas(comparison_data):
    campaign = api_v2.PlanRequest(purpose="urban", n_saplings=20, campaign={"name": "Not saved"})
    with pytest.raises(HTTPException, match="does not create or save campaigns") as exc:
        api_v2.plan_compare(campaign, q_season=None, d=comparison_data)
    assert exc.value.status_code == 422

    unknown_area = api_v2.PlanRequest(purpose="urban", n_saplings=20, zone="Quarry Sub-Zone")
    with pytest.raises(HTTPException, match="Unknown zone") as exc:
        api_v2.plan_compare(unknown_area, q_season=None, d=comparison_data)
    assert exc.value.status_code == 400


def test_comparison_returns_a_clear_error_when_the_area_cannot_fit_the_requested_allocation(comparison_data):
    request = api_v2.PlanRequest(purpose="urban", species_counts={1: 2000}, seed=19, layout_mode="blocks")

    with pytest.raises(HTTPException, match="Cannot compare complete allocations") as exc:
        api_v2.plan_compare(request, q_season=None, d=comparison_data)

    assert exc.value.status_code == 400


def test_save_recomputes_fingerprint_and_persists_the_selected_allocation_and_reason(comparison_data, monkeypatch):
    data = comparison_data
    base_request = api_v2.PlanRequest(purpose="urban", species_counts={1: 10, 2: 10}, seed=19, layout_mode="blocks")
    compared = api_v2.plan_compare(base_request, q_season=None, d=data)
    expected = compared["experimental"]["allocation"]
    saved = {}

    def save_plan(_data, _purpose, plan, summary):
        saved["plan"] = plan.copy()
        saved["summary"] = summary
        return "plan_test", Path("plan_test.csv"), Path("plan_test_summary.json")

    def render_plan(_data, plan, summary, plan_id, _extra=None):
        return {"plan_id": plan_id, "plan": plan, "summary": summary}

    monkeypatch.setattr(api_v2, "save_plan", save_plan)
    monkeypatch.setattr(api_v2, "render_plan", render_plan)
    save_request = api_v2.PlanComparisonSaveRequest(
        request=api_v2.PlanRequest(purpose="urban", species_counts={1: 10, 2: 10}, seed=19, layout_mode="blocks",
                                   campaign={"name": "Tree Day", "unit": "MENRO"}),
        input_fingerprint=compared["input_fingerprint"], selected_variant="experimental", decision_reason="Use this alternative for review.",
    )

    result = api_v2.plan_compare_save(save_request, q_season=None, d=data)

    assert result["plan_id"] == "plan_test"
    saved_rows = saved["plan"].sort_values("point_id").to_dict(orient="records")
    expected_rows = sorted(expected, key=lambda row: row["point_id"])
    assert [(row["point_id"], row["species_id"], row["trees_planned"]) for row in saved_rows] == [
        (row["point_id"], row["species_id"], row["trees_planned"]) for row in expected_rows
    ]
    assert saved["summary"]["campaign"]["name"] == "Tree Day"
    assert saved["summary"]["comparison_decision"]["selected_variant"] == "experimental"
    assert saved["summary"]["comparison_decision"]["reason"] == "Use this alternative for review."


def test_save_refuses_a_stale_fingerprint_before_persisting(comparison_data, monkeypatch):
    monkeypatch.setattr(api_v2, "save_plan", lambda *_args, **_kwargs: pytest.fail("stale comparison was saved"))
    plan_request = api_v2.PlanRequest(purpose="urban", n_saplings=20, campaign={"name": "Tree Day"})
    comparison = api_v2.plan_compare(api_v2.PlanRequest(purpose="urban", n_saplings=20), q_season=None, d=comparison_data)
    comparison_data.field_current[101] = {"status": "needs_recheck", "disputed": False}
    request = api_v2.PlanComparisonSaveRequest(request=plan_request, input_fingerprint=comparison["input_fingerprint"],
                                               selected_variant="baseline", decision_reason="Baseline review.")

    with pytest.raises(HTTPException, match="Compare plans again") as exc:
        api_v2.plan_compare_save(request, q_season=None, d=comparison_data)
    assert exc.value.status_code == 409


def test_save_requires_campaign_and_nonempty_decision_reason(comparison_data):
    no_campaign = api_v2.PlanComparisonSaveRequest(
        request=api_v2.PlanRequest(purpose="urban", n_saplings=20),
        input_fingerprint="a" * 64, selected_variant="baseline", decision_reason="Some reason",
    )
    with pytest.raises(HTTPException, match="campaign name"):
        api_v2.plan_compare_save(no_campaign, q_season=None, d=comparison_data)
    with pytest.raises(ValueError, match="decision_reason"):
        api_v2.PlanComparisonSaveRequest(
            request=api_v2.PlanRequest(purpose="urban", n_saplings=20, campaign={"name": "Tree Day"}),
            input_fingerprint="a" * 64, selected_variant="baseline", decision_reason="   ",
        )
