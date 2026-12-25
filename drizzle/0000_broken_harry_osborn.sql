CREATE EXTENSION IF NOT EXISTS "vector";
--> statement-breakpoint
CREATE TABLE "job_descriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"source_type" text NOT NULL,
	"source_url" text,
	"company_name" text,
	"role_title" text NOT NULL,
	"seniority_level" text,
	"raw_text" text NOT NULL,
	"content_hash" text NOT NULL,
	"extracted_reqs" jsonb NOT NULL,
	"embedding" vector(1536),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jd_source_type_check" CHECK ("job_descriptions"."source_type" IN ('raw_text', 'url'))
);
--> statement-breakpoint
CREATE TABLE "match_analyses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"resume_id" uuid NOT NULL,
	"job_description_id" uuid NOT NULL,
	"cache_key" text NOT NULL,
	"status" text DEFAULT 'processing' NOT NULL,
	"overall_score" smallint,
	"hard_skills_score" smallint,
	"experience_score" smallint,
	"ats_readability_score" smallint,
	"semantic_similarity_score" real,
	"skill_gap_matrix" jsonb,
	"bullet_rewrites" jsonb,
	"ats_audit" jsonb,
	"executive_summary" text,
	"model_used" text NOT NULL,
	"prompt_version" text DEFAULT 'v1.0' NOT NULL,
	"prompt_tokens" integer DEFAULT 0,
	"completion_tokens" integer DEFAULT 0,
	"latency_ms" integer DEFAULT 0,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "analyses_status_check" CHECK ("match_analyses"."status" IN ('processing', 'completed', 'failed')),
	CONSTRAINT "analyses_overall_score_check" CHECK ("match_analyses"."overall_score" BETWEEN 0 AND 100),
	CONSTRAINT "analyses_hard_skills_score_check" CHECK ("match_analyses"."hard_skills_score" BETWEEN 0 AND 100),
	CONSTRAINT "analyses_experience_score_check" CHECK ("match_analyses"."experience_score" BETWEEN 0 AND 100),
	CONSTRAINT "analyses_ats_readability_score_check" CHECK ("match_analyses"."ats_readability_score" BETWEEN 0 AND 100)
);
--> statement-breakpoint
CREATE TABLE "resumes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"version_group_id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"version_number" integer DEFAULT 1 NOT NULL,
	"title" text NOT NULL,
	"file_name" text NOT NULL,
	"file_type" text NOT NULL,
	"file_size_bytes" integer NOT NULL,
	"storage_key" text NOT NULL,
	"raw_text" text NOT NULL,
	"content_hash" text NOT NULL,
	"parsed_sections" jsonb NOT NULL,
	"ats_heuristics" jsonb NOT NULL,
	"embedding" vector(1536),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resumes_file_type_check" CHECK ("resumes"."file_type" IN ('pdf', 'docx'))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"external_auth_id" text NOT NULL,
	"email" text NOT NULL,
	"full_name" text,
	"plan_tier" text DEFAULT 'free' NOT NULL,
	"monthly_credits" integer DEFAULT 5 NOT NULL,
	"credits_reset_at" timestamp with time zone DEFAULT NOW() + INTERVAL '30 days' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_external_auth_id_unique" UNIQUE("external_auth_id"),
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_plan_tier_check" CHECK ("users"."plan_tier" IN ('free', 'pro'))
);
--> statement-breakpoint
ALTER TABLE "job_descriptions" ADD CONSTRAINT "job_descriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_analyses" ADD CONSTRAINT "match_analyses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_analyses" ADD CONSTRAINT "match_analyses_resume_id_resumes_id_fk" FOREIGN KEY ("resume_id") REFERENCES "public"."resumes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_analyses" ADD CONSTRAINT "match_analyses_job_description_id_job_descriptions_id_fk" FOREIGN KEY ("job_description_id") REFERENCES "public"."job_descriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resumes" ADD CONSTRAINT "resumes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_jds_user_created" ON "job_descriptions" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_jds_embedding" ON "job_descriptions" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
CREATE INDEX "idx_analyses_user_created" ON "match_analyses" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_analyses_resume_id" ON "match_analyses" USING btree ("resume_id");--> statement-breakpoint
CREATE INDEX "idx_analyses_cache_key" ON "match_analyses" USING btree ("cache_key") WHERE "match_analyses"."status" = 'completed';--> statement-breakpoint
CREATE INDEX "idx_resumes_user_group" ON "resumes" USING btree ("user_id","version_group_id","version_number");--> statement-breakpoint
CREATE INDEX "idx_resumes_content_hash" ON "resumes" USING btree ("user_id","content_hash");--> statement-breakpoint
CREATE INDEX "idx_resumes_embedding" ON "resumes" USING hnsw ("embedding" vector_cosine_ops);