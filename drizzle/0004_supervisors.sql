CREATE TABLE supervisor_passwords (
 uid TEXT PRIMARY KEY REFERENCES members(uid),
 salt TEXT NOT NULL,
 hash TEXT NOT NULL,
 temporary INTEGER NOT NULL DEFAULT 1
);
