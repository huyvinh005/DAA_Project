from pydantic import BaseModel, Field
from typing import Literal, Optional


AlgorithmName = Literal["Greedy", "Clarke-Wright", "Sweep"]
SourceType = Literal["random", "cvrplib"]


class SolveRequest(BaseModel):
    source: SourceType
    algorithm: AlgorithmName

    n_customers: Optional[int] = Field(default=20, ge=5, le=500)
    capacity: Optional[int] = Field(default=30, ge=1, le=10000)
    seed: Optional[int] = Field(default=1, ge=0, le=10_000_000)

    vrp_file: Optional[str] = None


class CompareRequest(BaseModel):
    source: SourceType

    n_customers: Optional[int] = Field(default=20, ge=5, le=500)
    capacity: Optional[int] = Field(default=30, ge=1, le=10000)
    seed: Optional[int] = Field(default=1, ge=0, le=10_000_000)

    vrp_file: Optional[str] = None
