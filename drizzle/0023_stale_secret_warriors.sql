CREATE TABLE "structure_department" (
	"id" text PRIMARY KEY NOT NULL,
	"cabinet_id" text NOT NULL,
	"name" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "structure_department" ADD CONSTRAINT "structure_department_cabinet_id_structure_cabinet_id_fk" FOREIGN KEY ("cabinet_id") REFERENCES "public"."structure_cabinet"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "structure_department_cabinet_id_idx" ON "structure_department" USING btree ("cabinet_id");--> statement-breakpoint
CREATE INDEX "structure_department_sort_order_idx" ON "structure_department" USING btree ("sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "structure_department_cabinet_name_idx" ON "structure_department" USING btree ("cabinet_id","name");--> statement-breakpoint
WITH existing_departments AS (
	SELECT DISTINCT "cabinet_id", "department"
	FROM "structure_member"
), ordered_departments AS (
	SELECT
		"cabinet_id",
		"department",
		ROW_NUMBER() OVER (
			PARTITION BY "cabinet_id"
			ORDER BY
				COALESCE(
					array_position(
						ARRAY[
							'Pengurus Harian',
							'Syiar',
							'Kaderisasi',
							'Dewan Kemakmuran Masjid',
							'Hujanmed',
							'Annisa',
							'Dana Sosial',
							'Pembinaan'
						]::text[],
						"department"
					),
					1000
				),
				"department"
		) - 1 AS "sort_order"
	FROM existing_departments
)
INSERT INTO "structure_department" ("id", "cabinet_id", "name", "sort_order")
SELECT
	'dept-' || md5("cabinet_id" || ':' || "department"),
	"cabinet_id",
	"department",
	"sort_order"
FROM ordered_departments
ON CONFLICT DO NOTHING;
