from sqlalchemy import text
from sqlalchemy.engine import Engine


def ensure_auth_schema(engine: Engine) -> None:
    """Best-effort migration for existing databases created before auth was added."""
    dialect = engine.dialect.name
    if dialect != "postgresql":
        return
    with engine.begin() as conn:
        conn.execute(text(
            """
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) NOT NULL UNIQUE,
                hashed_password VARCHAR(255) NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
            """
        ))
        contacts_exists = conn.execute(text(
            """
            SELECT 1 FROM information_schema.tables WHERE table_name = 'contacts'
            """
        )).fetchone()
        if not contacts_exists:
            return
        cols = conn.execute(text(
            """
            SELECT column_name FROM information_schema.columns
            WHERE table_name = 'contacts' AND column_name = 'owner_id'
            """
        )).fetchall()
        if not cols:
            conn.execute(text("ALTER TABLE contacts ADD COLUMN owner_id INTEGER"))
            conn.execute(text(
                """
                INSERT INTO users (name, email, hashed_password)
                VALUES ('Legacy User', 'legacy@local.invalid', '!')
                ON CONFLICT (email) DO NOTHING
                """
            ))
            legacy_id = conn.execute(text(
                "SELECT id FROM users WHERE email = 'legacy@local.invalid'"
            )).scalar_one()
            conn.execute(text(
                "UPDATE contacts SET owner_id = :uid WHERE owner_id IS NULL"
            ), {"uid": legacy_id})
            conn.execute(text("ALTER TABLE contacts ALTER COLUMN owner_id SET NOT NULL"))
            # add FK if missing
            fk_exists = conn.execute(text(
                """
                SELECT 1 FROM pg_constraint WHERE conname = 'fk_contacts_owner_id'
                """
            )).fetchone()
            if not fk_exists:
                conn.execute(text(
                    """
                    ALTER TABLE contacts ADD CONSTRAINT fk_contacts_owner_id
                    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
                    """
                ))
        # replace old unique constraints/indexes if present
        conn.execute(text("ALTER TABLE contacts DROP CONSTRAINT IF EXISTS uq_contacts_phone_number"))
        conn.execute(text("ALTER TABLE contacts DROP CONSTRAINT IF EXISTS uq_contacts_email"))
        conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS uq_contacts_owner_phone_number ON contacts(owner_id, phone_number)"))
        conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS uq_contacts_owner_email ON contacts(owner_id, email) WHERE email IS NOT NULL"))
        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_contacts_owner_id ON contacts(owner_id)"))
