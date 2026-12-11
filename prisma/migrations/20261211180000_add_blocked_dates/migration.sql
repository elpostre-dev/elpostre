CREATE TABLE "blocked_dates" (
    "date" DATE NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blocked_dates_pkey" PRIMARY KEY ("date")
);

-- Carry over the days that were hardcoded in app/carrito (Dec 23–31, 2026).
INSERT INTO "blocked_dates" ("date")
SELECT d::date
FROM generate_series('2026-12-23'::date, '2026-12-31'::date, interval '1 day') AS d
ON CONFLICT DO NOTHING;
