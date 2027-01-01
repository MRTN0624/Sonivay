BEGIN;
CREATE TABLE IF NOT EXISTS users (id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS conversations (id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, slug text NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS participants (conversation_id integer REFERENCES conversations(id), user_id integer REFERENCES users(id), PRIMARY KEY(conversation_id,user_id));
CREATE TABLE IF NOT EXISTS messages (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, conversation_id integer NOT NULL, sender_id integer NOT NULL, username varchar(40) NOT NULL, content varchar(2000) NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), FOREIGN KEY(conversation_id,sender_id) REFERENCES participants(conversation_id,user_id), CHECK(length(trim(content))>0), CHECK(length(trim(username))>0));
CREATE INDEX IF NOT EXISTS messages_history_idx ON messages(conversation_id,id DESC);
INSERT INTO conversations(slug) VALUES ('general') ON CONFLICT DO NOTHING;
ALTER TABLE users ADD COLUMN IF NOT EXISTS username varchar(40) UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;
CREATE TABLE IF NOT EXISTS sessions (token_hash text PRIMARY KEY, user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS direct_conversations (
 conversation_id integer PRIMARY KEY REFERENCES conversations(id),
 user_low integer NOT NULL REFERENCES users(id),
 user_high integer NOT NULL REFERENCES users(id),
 UNIQUE(user_low,user_high), CHECK(user_low < user_high)
);
CREATE INDEX IF NOT EXISTS direct_high_idx ON direct_conversations(user_high);
COMMIT;
