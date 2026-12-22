CREATE SCHEMA IF NOT EXISTS scoutiq;
CREATE TABLE IF NOT EXISTS scoutiq.stats (
 competition text NOT NULL, slot integer NOT NULL, uid text NOT NULL,
 name text NOT NULL, club text NOT NULL, position text NOT NULL,
 minutes integer NOT NULL CHECK(minutes >= 900), goals integer NOT NULL,
 assists integer NOT NULL, payload jsonb NOT NULL,
 PRIMARY KEY (competition,slot)
);
CREATE INDEX IF NOT EXISTS stats_uid ON scoutiq.stats(uid);
CREATE TABLE IF NOT EXISTS scoutiq.valuations (
 uid text NOT NULL, season integer NOT NULL, eur integer NOT NULL CHECK(eur > 0),
 quoted date NOT NULL, tm text NOT NULL, PRIMARY KEY(uid,season)
);
CREATE TABLE IF NOT EXISTS scoutiq.fantasy (slot integer PRIMARY KEY,payload jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS scoutiq.preferences (
 key text PRIMARY KEY, payload jsonb NOT NULL, updated_at timestamptz DEFAULT now()
);
