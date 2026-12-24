import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import Engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app import models
from app.database import Base, get_db, get_engine
from app.migrate import ensure_auth_schema
from app.routes.auth import router as auth_router
from app.routes.contacts import router as contacts_router


def create_app(
    database_engine: Engine | None = None, initialize_database: bool = True
) -> FastAPI:
    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        if initialize_database:
            try:
                target_engine = database_engine or get_engine()
                ensure_auth_schema(target_engine)
                Base.metadata.create_all(bind=target_engine)
            except SQLAlchemyError as error:
                raise RuntimeError(
                    "Database initialization failed; check PostgreSQL availability "
                    "and backend/.env."
                ) from error
        yield

    application = FastAPI(
        title="Phonebook API",
        description="API for creating and managing phonebook contacts.",
        version="1.0.0",
        lifespan=lifespan,
    )
    configured_origins = os.getenv("CORS_ORIGINS")
    allowed_origins = (
        [origin.strip() for origin in configured_origins.split(",") if origin.strip()]
        if configured_origins
        else [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:8080",
            "http://127.0.0.1:8080",
        ]
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    application.include_router(auth_router)
    application.include_router(contacts_router)

    @application.get("/")
    def root() -> dict[str, str]:
        return {"message": "Phonebook API is running."}

    @application.get("/health")
    def health(db: Session = Depends(get_db)) -> dict[str, str]:
        try:
            db.execute(text("SELECT 1"))
        except SQLAlchemyError as error:
            raise HTTPException(
                status_code=503, detail="Database unavailable."
            ) from error
        return {"status": "ok"}

    return application


app = create_app()
