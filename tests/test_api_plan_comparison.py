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
        ctx=context, cfg={"default_seed": 19, "layout_mode": "blocks", "field_exclude_not_plantable": True},
        field_ex_ids={100}, zoning_on=False, dataset={"combined_hash12": "synthetic-test"},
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
