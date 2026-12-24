import os
from collections.abc import Generator
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine, make_url
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

ENV_FILE = Path(__file__).resolve().parents[1] / ".env"
engine: Engine | None = None
SessionLocal: sessionmaker[Session] | None = None


class Base(DeclarativeBase):
    """Base class for SQLAlchemy models."""


def get_engine() -> Engine:
    global engine, SessionLocal
    if engine is None:
        load_dotenv(ENV_FILE)
        database_url_value = os.getenv("DATABASE_URL")
        if not database_url_value:
            raise RuntimeError(
                "DATABASE_URL must be set in backend/.env or the environment."
            )

        database_url = make_url(database_url_value)
        if database_url.drivername == "postgresql":
            database_url = database_url.set(drivername="postgresql+psycopg2")

        engine = create_engine(database_url, pool_pre_ping=True)
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    return engine


def get_db() -> Generator[Session, None, None]:
    get_engine()
    if SessionLocal is None:
        raise RuntimeError("Database session factory is not initialized.")
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()