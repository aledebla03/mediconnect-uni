"""
SQLite database configuration via SQLAlchemy.
The 'mediconnect.db' file is created automatically on first startup.
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

SQLALCHEMY_DATABASE_URL = "sqlite:///./mediconnect.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """Generator that provides a database session and closes it on completion."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
