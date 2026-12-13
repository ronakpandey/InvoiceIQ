
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker


# Store the database in the backend folder.
BASE_DIR = Path(__file__).resolve().parent.parent
DATABASE_PATH = BASE_DIR / "invoiceiq.db"

DATABASE_URL = f"sqlite:///{DATABASE_PATH.as_posix()}"


# Create the database engine.
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)


# Create database sessions.
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)


# Base class for database models.
class Base(DeclarativeBase):
    pass


# Dependency for database sessions.
def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
