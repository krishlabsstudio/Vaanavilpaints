-- Admin redesign: additive, backward-compatible (MySQL). Safe to skip: the app runs the same
-- statements automatically at startup (app/admin_migrate.py) only when a column is missing.
-- Run each line once; ignore "Duplicate column name" errors if the app already added them.
ALTER TABLE categories         ADD COLUMN image_url   VARCHAR(500) NULL;
ALTER TABLE gallery_items      ADD COLUMN category    VARCHAR(80)  NULL;
ALTER TABLE location_pages     ADD COLUMN district    VARCHAR(120) NULL;
ALTER TABLE location_pages     ADD COLUMN city        VARCHAR(120) NULL;
ALTER TABLE customer_enquiries ADD COLUMN admin_notes TEXT NULL;
ALTER TABLE painting_enquiries ADD COLUMN admin_notes TEXT NULL;
-- New tables order_meta, order_events and admin_activity are created automatically by SQLAlchemy create_all().
-- No existing rows are modified or deleted. Legacy order statuses ("New", "Completed") are mapped to
-- "Pending"/"Delivered" in code, so no data update is required.
