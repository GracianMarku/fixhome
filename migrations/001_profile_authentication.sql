BEGIN;

ALTER TABLE profiles
    ADD COLUMN auth_provider TEXT NOT NULL DEFAULT 'github',
    ADD COLUMN provider_account_id TEXT,
    ADD COLUMN first_name TEXT,
    ADD COLUMN last_name TEXT,
    ADD COLUMN email TEXT,
    ADD COLUMN phone_number TEXT,
    ALTER COLUMN github_user_id DROP NOT NULL;

UPDATE profiles SET provider_account_id = github_user_id;

-- Keep legacy GitHub inserts valid while requiring a verified email for Google profiles.
ALTER TABLE profiles
    ADD CONSTRAINT profiles_provider_account_unique UNIQUE (auth_provider, provider_account_id),
    ADD CONSTRAINT profiles_provider_identity_check CHECK (
        (auth_provider = 'github' AND github_user_id IS NOT NULL
            AND (provider_account_id IS NULL OR provider_account_id = github_user_id))
        OR (auth_provider = 'google' AND github_user_id IS NULL
            AND provider_account_id IS NOT NULL AND btrim(provider_account_id) <> ''
            AND email IS NOT NULL AND btrim(email) <> '')
    ),
    ADD CONSTRAINT profiles_completion_fields_check CHECK (
        btrim(first_name) <> '' AND btrim(last_name) <> '' AND btrim(phone_number) <> ''
    );

COMMIT;
