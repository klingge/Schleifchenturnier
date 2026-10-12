ALTER TABLE courts ADD COLUMN skin TEXT NOT NULL DEFAULT 'green' CHECK (skin IN ('green', 'clay', 'hard'));
ALTER TABLE events ADD COLUMN last_court_skin TEXT NOT NULL DEFAULT 'green' CHECK (last_court_skin IN ('green', 'clay', 'hard'));
