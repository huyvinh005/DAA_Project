from pathlib import Path
from typing import Any

import sys

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = PROJECT_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.append(str(SRC_DIR))

from data_gen import random_instance
from data_io import parse_cvrplib
from benchmark import run_one


RANDOM_PRESETS = [
    {"name": "small_20", "n_customers": 20, "capacity": 30, "seed": 1},
    {"name": "medium_50", "n_customers": 50, "capacity": 40, "seed": 2},
    {"name": "medium_75", "n_customers": 75, "capacity": 50, "seed": 3},
    {"name": "large_200", "n_customers": 200, "capacity": 80, "seed": 4},
]

ALGORITHMS = ["Greedy", "Clarke-Wright", "Sweep"]


def list_vrp_files() -> list[str]:
    files: list[str] = []
    for base_name in ["datasets", "Vrp-All"]:
        base_dir = PROJECT_ROOT / base_name
        if not base_dir.exists():
            continue
        for p in sorted(base_dir.rglob("*.vrp")):
            files.append(str(p.relative_to(PROJECT_ROOT)).replace("\\", "/"))
    return files


def build_instance(source: str, n_customers: int, capacity: int, seed: int, vrp_file: str | None):
    if source == "random":
        return random_instance(n_customers=n_customers, capacity=capacity, seed=seed), {
            "type": "random",
            "n_customers": n_customers,
            "capacity": capacity,
            "seed": seed,
        }

    if not vrp_file:
        raise ValueError("vrp_file is required when source='cvrplib'")

    vrp_path = PROJECT_ROOT / vrp_file
    if not vrp_path.exists():
        raise ValueError(f"VRP file not found: {vrp_file}")

    name, instance = parse_cvrplib(vrp_path)
    return instance, {
        "type": "cvrplib",
        "vrp_file": vrp_file,
        "instance_name": name,
        "n_customers": len(instance.customers),
        "capacity": instance.capacity,
    }


def extract_nodes(instance) -> list[dict[str, Any]]:
    nodes = [{
        "id": 0,
        "x": instance.depot.x,
        "y": instance.depot.y,
        "demand": 0,
        "is_depot": True,
    }]
    for c in instance.customers:
        nodes.append({
            "id": c.idx,
            "x": c.x,
            "y": c.y,
            "demand": c.demand,
            "is_depot": False,
        })
    return nodes


def solve_one(source: str, algorithm: str, n_customers: int, capacity: int, seed: int, vrp_file: str | None):
    instance, meta = build_instance(source, n_customers, capacity, seed, vrp_file)
    result = run_one(instance, algorithm)

    return {
        "meta": meta,
        "algorithm": result["algorithm"],
        "time_ms": result["time_ms"],
        "cost": result["cost"],
        "valid_capacity": result["valid_capacity"],
        "vehicles": result["vehicles"],
        "routes": result["routes"],
        "nodes": extract_nodes(instance),
    }


def compare_all(source: str, n_customers: int, capacity: int, seed: int, vrp_file: str | None):
    instance, meta = build_instance(source, n_customers, capacity, seed, vrp_file)
    rows = []
    routes_by_algo = {}
    for algo in ALGORITHMS:
        result = run_one(instance, algo)
        rows.append({
            "algorithm": result["algorithm"],
            "time_ms": result["time_ms"],
            "cost": result["cost"],
            "valid_capacity": result["valid_capacity"],
            "vehicles": result["vehicles"],
        })
        routes_by_algo[algo] = result["routes"]

    return {
        "meta": meta,
        "results": rows,
        "routes_by_algorithm": routes_by_algo,
        "nodes": extract_nodes(instance),
    }
