ALTER TABLE "productos"
ADD COLUMN "orden_categoria" INTEGER NOT NULL DEFAULT 1;

WITH ordered AS (
  SELECT
    id,
    ROW_NUMBER() OVER (PARTITION BY categoria_id ORDER BY id) AS new_order
  FROM "productos"
)
UPDATE "productos" p
SET "orden_categoria" = o.new_order
FROM ordered o
WHERE p.id = o.id;
