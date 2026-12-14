CREATE TABLE members (uid TEXT PRIMARY KEY, email TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'operator' CHECK(role IN ('owner','operator','supervisor')));
--> statement-breakpoint
CREATE UNIQUE INDEX one_owner ON members(role) WHERE role='owner';
