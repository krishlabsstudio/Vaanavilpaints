"""Idempotent, additive-only schema upgrade for the admin redesign.
create_all() creates NEW tables but never alters existing ones, so the handful of new NULLABLE columns
are added here. Nothing is dropped or rewritten; existing rows get NULL. Equivalent SQL: admin_migration.sql"""
import logging
from sqlalchemy import inspect, text

log = logging.getLogger("admin_migrate")

# table -> [(column, DDL type)]
NEW_COLUMNS = {
    "categories": [("image_url", "VARCHAR(500)")],
    "gallery_items": [("category", "VARCHAR(80)")],
    "location_pages": [("district", "VARCHAR(120)"), ("city", "VARCHAR(120)")],
    "customer_enquiries": [("admin_notes", "TEXT")],
    "painting_enquiries": [("admin_notes", "TEXT")],
}

def ensure_columns(engine):
    insp = inspect(engine)
    for table, cols in NEW_COLUMNS.items():
        if not insp.has_table(table):
            continue
        have = {c["name"] for c in insp.get_columns(table)}
        for name, ddl in cols:
            if name in have:
                continue
            try:
                with engine.begin() as conn:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {name} {ddl} NULL"))
                log.warning("admin_migrate: added %s.%s", table, name)
            except Exception as e:  # never block startup; the SQL file can be run manually
                log.error("admin_migrate: could not add %s.%s (%s). Run admin_migration.sql manually.", table, name, e)
