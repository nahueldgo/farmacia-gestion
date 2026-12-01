import os
from sqlmodel import Session, create_engine

DATABASE_URL = os.environ["DATABASE_URL"]

# Comprueba cada conexión guardada antes de usarla: la base en la nube puede cortar las inactivas.
engine = create_engine(DATABASE_URL, pool_pre_ping=True)


def get_session():
    with Session(engine) as session:
        yield session
        