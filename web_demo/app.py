from pathlib import Path

from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from .schemas import SolveRequest, CompareRequest
from .service import RANDOM_PRESETS, ALGORITHMS, list_vrp_files, solve_one, compare_all


BASE_DIR = Path(__file__).resolve().parent
app = FastAPI(title="CVRP Local Demo", version="1.0")
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))


@app.get("/", response_class=HTMLResponse)
def index(request: Request):
    return templates.TemplateResponse(
        "index.html",
        {
            "request": request,
            "random_presets": RANDOM_PRESETS,
            "algorithms": ALGORITHMS,
            "vrp_files": list_vrp_files(),
        },
    )


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/datasets")
def datasets():
    return {
        "random_presets": RANDOM_PRESETS,
        "vrp_files": list_vrp_files(),
        "algorithms": ALGORITHMS,
    }


@app.post("/api/solve")
def solve(req: SolveRequest):
    try:
        return solve_one(
            source=req.source,
            algorithm=req.algorithm,
            n_customers=req.n_customers or 20,
            capacity=req.capacity or 30,
            seed=req.seed or 1,
            vrp_file=req.vrp_file,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/compare")
def compare(req: CompareRequest):
    try:
        return compare_all(
            source=req.source,
            n_customers=req.n_customers or 20,
            capacity=req.capacity or 30,
            seed=req.seed or 1,
            vrp_file=req.vrp_file,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))
