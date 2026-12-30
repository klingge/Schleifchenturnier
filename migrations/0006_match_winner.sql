-- Nur noch der Sieger zählt. Die alten Spielstände in team_a_games und
-- team_b_games bleiben unverändert als Archiv liegen und werden nicht mehr
-- gelesen oder beschrieben.
ALTER TABLE matches ADD COLUMN winner TEXT
  CHECK(winner IS NULL OR winner IN ('teamA', 'teamB'));

UPDATE matches
SET winner = CASE WHEN team_a_games > team_b_games THEN 'teamA' ELSE 'teamB' END
WHERE result_type = 'played'
  AND team_a_games IS NOT NULL
  AND team_b_games IS NOT NULL
  AND team_a_games <> team_b_games;
