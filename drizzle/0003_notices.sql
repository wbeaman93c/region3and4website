CREATE TABLE notices (
 section TEXT PRIMARY KEY,
 title TEXT NOT NULL,
 message TEXT NOT NULL,
 extra TEXT NOT NULL,
 revision INTEGER NOT NULL
);
