BEGIN;

-- OAuth phone numbers are editable contact information, never sign-in identities.
ALTER TABLE profiles
    ADD COLUMN login_phone TEXT UNIQUE,
    ADD COLUMN password_hash TEXT,
    DROP CONSTRAINT profiles_provider_identity_check,
    ADD CONSTRAINT profiles_provider_identity_check CHECK (
        (auth_provider = 'credentials' AND role = 'Customer'
            AND github_user_id IS NULL AND email IS NULL
            AND provider_account_id IS NOT NULL AND btrim(provider_account_id) <> ''
            AND login_phone IS NOT NULL AND login_phone ~ '^[0-9]{7,15}$'
            AND password_hash IS NOT NULL AND length(password_hash) = 60
            AND first_name IS NOT NULL AND last_name IS NOT NULL AND phone_number IS NOT NULL)
        OR (login_phone IS NULL AND password_hash IS NULL AND (
            (auth_provider = 'github' AND github_user_id IS NOT NULL
                AND (provider_account_id IS NULL OR provider_account_id = github_user_id))
            OR (auth_provider = 'google' AND github_user_id IS NULL
                AND provider_account_id IS NOT NULL AND btrim(provider_account_id) <> ''
                AND email IS NOT NULL AND btrim(email) <> '')
        ))
    );

-- Share attempt counters across serverless instances without storing raw addresses.
CREATE TABLE auth_attempts (
    bucket TEXT PRIMARY KEY,
    attempts INTEGER NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX auth_attempts_expiry_idx ON auth_attempts (expires_at);

COMMIT;
