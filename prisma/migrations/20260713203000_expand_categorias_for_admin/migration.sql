ALTER TABLE "categorias"
ADD COLUMN "slug" VARCHAR(255),
ADD COLUMN "imagen_url" VARCHAR(500),
ADD COLUMN "orden" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "visible" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP;

UPDATE "categorias"
SET
  "slug" = CASE
    WHEN id = 1 THEN 'pasteles'
    WHEN id = 2 THEN 'pays'
    WHEN id = 3 THEN 'brownies'
    WHEN id = 4 THEN 'galletas'
    WHEN id = 5 THEN 'keto'
    WHEN id = 6 THEN 'muffins-panques'
    WHEN id = 7 THEN 'individuales'
    WHEN id = 8 THEN 'temporada'
    ELSE LOWER(REGEXP_REPLACE(TRIM(nombre), '[^a-zA-Z0-9]+', '-', 'g'))
  END,
  "imagen_url" = CASE
    WHEN id = 1 THEN '/categorias/pastel-categoria.jpg'
    WHEN id = 2 THEN '/categorias/pay-categoria.jpg'
    WHEN id = 3 THEN '/categorias/brownies-categoria.jpg'
    WHEN id = 4 THEN '/categorias/galletas-categoria.jpg'
    WHEN id = 5 THEN '/categorias/keto-categoria.jpg'
    WHEN id = 6 THEN '/categorias/muffinspanques-categoria.jpg'
    WHEN id = 7 THEN '/categorias/individuales-categoria.jpg'
    WHEN id = 8 THEN '/categorias/temporada-categoria.jpg'
    ELSE NULL
  END,
  "orden" = CASE
    WHEN id BETWEEN 1 AND 8 THEN id
    ELSE id + 100
  END;

UPDATE "categorias"
SET "slug" = CONCAT('categoria-', id)
WHERE "slug" IS NULL OR "slug" = '';

ALTER TABLE "categorias"
ALTER COLUMN "slug" SET NOT NULL;

CREATE UNIQUE INDEX "categorias_slug_key" ON "categorias"("slug");
