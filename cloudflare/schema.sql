-- ?BLIZKO! — Cloudflare D1 schéma (náhrada Supabase Postgresu).
--
-- Aplikovanie:  wrangler d1 execute <DB> --file cloudflare/schema.sql
--
-- Každá tabuľka: id TEXT PRIMARY KEY, data TEXT (JSON celého riadku
-- v tvare, aký vracal Postgres/PostgREST) + extrahované stĺpce pre
-- polia, podľa ktorých serverový kód reálne filtruje/radí. Extrahované
-- stĺpce udržiava d1-client.ts pri každom zápise z data — ručne ich
-- needituj, rozídu sa s data. Filtre na ostatné polia idú cez
-- json_extract(data, …).
--
-- Zámerne tu nie sú FK ani CHECK constrainty z Postgres migrácií:
-- kaskádové mazanie robí d1-client.ts (delete games/players/missions
-- v jednom batchi) a CHECKy (mode/status/kind) shim nevynucuje —
-- pozri hlavičku d1-client.ts.
--
-- Unikátne indexy zodpovedajú migráciám 0001–0027; porušenie shim
-- prekladá na PG chybu 23505, na ktorú sa kód spolieha (duplicitný
-- kód hry, meno hráča, slovo partie, …).

-- Hry -----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  code TEXT,
  status TEXT,
  mode TEXT,
  created_at TEXT,
  is_test INTEGER,
  kviz_version TEXT,
  kviz_suboj TEXT,
  chameleon_version TEXT,
  kresli_version TEXT,
  hadajkto_version TEXT,
  tiebreak_version TEXT,
  asociacie_special_round TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS games_code_unique ON games (code);
CREATE INDEX IF NOT EXISTS games_created_at_idx ON games (created_at);
CREATE INDEX IF NOT EXISTS games_mode_status_suboj_idx
  ON games (mode, status, kviz_suboj, created_at);

-- Hráči ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  game_id TEXT,
  token_hash TEXT,
  active INTEGER,
  is_bot INTEGER,
  created_at TEXT,
  total_points INTEGER,
  score INTEGER,
  name_lower TEXT
);
-- Jedinečné meno v rámci hry medzi aktívnymi hráčmi (lower skladá
-- v JS aj diakritiku, preto name_lower a nie lower(name)).
CREATE UNIQUE INDEX IF NOT EXISTS players_game_name_unique
  ON players (game_id, name_lower) WHERE active = 1;
CREATE INDEX IF NOT EXISTS players_game_active_idx ON players (game_id, active);
CREATE INDEX IF NOT EXISTS players_game_token_hash_idx ON players (game_id, token_hash);
CREATE INDEX IF NOT EXISTS players_created_at_idx ON players (created_at);

-- Misie ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS missions (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  game_id TEXT,
  hunter_id TEXT,
  target_id TEXT,
  status TEXT,
  round INTEGER,
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS missions_game_status_idx ON missions (game_id, status);
CREATE INDEX IF NOT EXISTS missions_game_hunter_status_idx
  ON missions (game_id, hunter_id, status);
CREATE INDEX IF NOT EXISTS missions_game_target_status_idx
  ON missions (game_id, target_id, status);

-- Reakcie -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reactions (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  mission_id TEXT,
  player_id TEXT,
  created_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS reactions_mission_player_unique
  ON reactions (mission_id, player_id);
CREATE INDEX IF NOT EXISTS reactions_mission_idx ON reactions (mission_id);

-- Vlastné slová partie ------------------------------------------------------
CREATE TABLE IF NOT EXISTS custom_words (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  game_id TEXT,
  word_lower TEXT,
  created_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS custom_words_game_word_unique
  ON custom_words (game_id, word_lower);
CREATE INDEX IF NOT EXISTS custom_words_game_idx ON custom_words (game_id);

-- Rozdané slová za večer (v PG bez id, PK game_id+word) ---------------------
CREATE TABLE IF NOT EXISTS dealt_words (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  game_id TEXT,
  word TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS dealt_words_game_word_unique
  ON dealt_words (game_id, word);

-- Hlásenia chýb / dopyty Súboja ---------------------------------------------
CREATE TABLE IF NOT EXISTS bug_reports (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  created_at TEXT,
  message_lower TEXT
);
CREATE INDEX IF NOT EXISTS bug_reports_created_at_idx ON bug_reports (created_at);

-- Stav hádania slova (jeden riadok na hru) ----------------------------------
CREATE TABLE IF NOT EXISTS guess_state (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  game_id TEXT,
  describer_id TEXT,
  status TEXT,
  buzzed_by TEXT,
  swapped INTEGER,
  round INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS guess_state_game_unique ON guess_state (game_id);

-- Denné počítadlo hier a hráčov (v PG bez id, PK day) -----------------------
CREATE TABLE IF NOT EXISTS daily_stats (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  day TEXT,
  games INTEGER,
  players INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS daily_stats_day_unique ON daily_stats (day);

-- Push odbery v hre ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  game_id TEXT,
  player_id TEXT,
  created_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS push_subscriptions_game_player_unique
  ON push_subscriptions (game_id, player_id);

-- Denní návštevníci (v PG bez id, PK day+visitor_id) ------------------------
CREATE TABLE IF NOT EXISTS daily_visitors (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  day TEXT,
  visitor_id TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS daily_visitors_day_visitor_unique
  ON daily_visitors (day, visitor_id);
CREATE INDEX IF NOT EXISTS daily_visitors_day_idx ON daily_visitors (day);

-- Push odbery zariadení -----------------------------------------------------
CREATE TABLE IF NOT EXISTS device_push_subscriptions (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  device_id TEXT,
  endpoint TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS device_push_device_unique
  ON device_push_subscriptions (device_id);
CREATE UNIQUE INDEX IF NOT EXISTS device_push_endpoint_unique
  ON device_push_subscriptions (endpoint);

-- Denný rebríček ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS daily_results (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  day TEXT,
  game_id TEXT,
  player_id TEXT,
  round_no INTEGER,
  name_key TEXT,
  created_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS daily_results_game_player_round_unique
  ON daily_results (game_id, player_id, round_no);
CREATE INDEX IF NOT EXISTS daily_results_day_idx ON daily_results (day, name_key);
CREATE INDEX IF NOT EXISTS daily_results_day_created_idx
  ON daily_results (day, created_at);

CREATE TABLE IF NOT EXISTS daily_challenge_results (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  day TEXT,
  kind TEXT,
  name_key TEXT,
  points INTEGER,
  seconds REAL,
  created_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS daily_challenge_day_kind_name_unique
  ON daily_challenge_results (day, kind, name_key);
CREATE INDEX IF NOT EXISTS daily_challenge_day_idx
  ON daily_challenge_results (day, kind);
CREATE INDEX IF NOT EXISTS daily_challenge_name_day_idx
  ON daily_challenge_results (name_key, day);

-- Živé ťahy Čmáranice (30. 12. 2026): jeden malý riadok na hru,
-- aby sa pri kreslení neprepisoval celý JSON stav hry. Server si
-- tabuľku vie vytvoriť aj lenivo sám (ensureKresliLiveTable).
CREATE TABLE IF NOT EXISTS kresli_live (
  game_id TEXT PRIMARY KEY,
  round_seq INTEGER,
  seq INTEGER,
  epoch INTEGER,
  strokes TEXT,
  updated_at TEXT
);
