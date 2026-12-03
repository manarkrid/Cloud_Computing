from contextlib import closing
from datetime import date
import os
import sqlite3
from pathlib import Path

from fastapi import FastAPI, HTTPException, Response, status
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, model_validator


DATABASE_PATH = Path(os.getenv("DATABASE_PATH", "stages.db"))


class StageBase(BaseModel):
    student_name: str
    company: str
    title: str
    start_date: date
    end_date: date

    @model_validator(mode="after")
    def validate_dates(self):
        if self.end_date < self.start_date:
            raise ValueError("end_date must be on or after start_date")
        return self


class StageCreate(StageBase):
    pass


class Stage(StageBase):
    id: int
    model_config = ConfigDict(from_attributes=True)


app = FastAPI(
    title="Stages API",
    description="API REST de gestion des stages étudiants.",
    version="1.0.0",
)
app.mount("/static", StaticFiles(directory="static"), name="static")


def get_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def init_db() -> None:
    with closing(get_connection()) as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS stages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_name TEXT NOT NULL,
                company TEXT NOT NULL,
                title TEXT NOT NULL,
                start_date TEXT NOT NULL,
                end_date TEXT NOT NULL
            )
            """
        )
        connection.commit()


@app.on_event("startup")
def on_startup() -> None:
    init_db()


def row_to_stage(row: sqlite3.Row) -> Stage:
    return Stage(
        id=row["id"],
        student_name=row["student_name"],
        company=row["company"],
        title=row["title"],
        start_date=row["start_date"],
        end_date=row["end_date"],
    )


@app.get("/", include_in_schema=False)
def read_root() -> FileResponse:
    return FileResponse("static/index.html")


@app.get("/health", tags=["health"])
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/stages", response_model=Stage, status_code=status.HTTP_201_CREATED, tags=["stages"])
def create_stage(stage: StageCreate) -> Stage:
    with closing(get_connection()) as connection:
        cursor = connection.execute(
            """
            INSERT INTO stages (student_name, company, title, start_date, end_date)
            VALUES (?, ?, ?, ?, ?)
            """,
            (stage.student_name, stage.company, stage.title, stage.start_date.isoformat(), stage.end_date.isoformat()),
        )
        connection.commit()
        row = connection.execute("SELECT * FROM stages WHERE id = ?", (cursor.lastrowid,)).fetchone()
    return row_to_stage(row)


@app.get("/stages", response_model=list[Stage], tags=["stages"])
def list_stages() -> list[Stage]:
    with closing(get_connection()) as connection:
        rows = connection.execute("SELECT * FROM stages ORDER BY id").fetchall()
    return [row_to_stage(row) for row in rows]


@app.get("/stages/{stage_id}", response_model=Stage, tags=["stages"])
def get_stage(stage_id: int) -> Stage:
    with closing(get_connection()) as connection:
        row = connection.execute("SELECT * FROM stages WHERE id = ?", (stage_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Stage not found")
    return row_to_stage(row)


@app.put("/stages/{stage_id}", response_model=Stage, tags=["stages"])
def update_stage(stage_id: int, stage: StageCreate) -> Stage:
    with closing(get_connection()) as connection:
        cursor = connection.execute(
            """
            UPDATE stages
            SET student_name = ?, company = ?, title = ?, start_date = ?, end_date = ?
            WHERE id = ?
            """,
            (stage.student_name, stage.company, stage.title, stage.start_date.isoformat(), stage.end_date.isoformat(), stage_id),
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Stage not found")
        connection.commit()
        row = connection.execute("SELECT * FROM stages WHERE id = ?", (stage_id,)).fetchone()
    return row_to_stage(row)


@app.delete("/stages/{stage_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["stages"])
def delete_stage(stage_id: int) -> Response:
    with closing(get_connection()) as connection:
        cursor = connection.execute("DELETE FROM stages WHERE id = ?", (stage_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Stage not found")
        connection.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
