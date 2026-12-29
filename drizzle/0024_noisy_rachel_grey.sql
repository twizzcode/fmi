CREATE TABLE "news_article_author" (
	"id" text PRIMARY KEY NOT NULL,
	"article_id" text NOT NULL,
	"user_id" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "news_article_author" ADD CONSTRAINT "news_article_author_article_id_news_article_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."news_article"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_article_author" ADD CONSTRAINT "news_article_author_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "news_article_author_article_user_idx" ON "news_article_author" USING btree ("article_id","user_id");--> statement-breakpoint
CREATE INDEX "news_article_author_article_id_idx" ON "news_article_author" USING btree ("article_id");--> statement-breakpoint
CREATE INDEX "news_article_author_user_id_idx" ON "news_article_author" USING btree ("user_id");--> statement-breakpoint
INSERT INTO "news_article_author" ("id", "article_id", "user_id", "sort_order")
SELECT "news_article"."id" || ':' || "news_article"."user_id", "news_article"."id", "news_article"."user_id", 0
FROM "news_article"
WHERE "news_article"."user_id" IS NOT NULL
ON CONFLICT ("article_id", "user_id") DO NOTHING;