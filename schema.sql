BEGIN;

-- Backend writes must set updated_at when they change a record.
CREATE TABLE profiles (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    github_user_id TEXT NOT NULL UNIQUE CHECK (btrim(github_user_id) <> ''),
    display_name TEXT,
    role TEXT NOT NULL DEFAULT 'Customer' CHECK (role IN ('Customer', 'Admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL UNIQUE CHECK (btrim(name) <> '')
);

CREATE TABLE teams (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL UNIQUE CHECK (btrim(name) <> ''),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE service_requests (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES profiles (id),
    category_id INTEGER NOT NULL REFERENCES categories (id),
    team_id INTEGER REFERENCES teams (id) ON DELETE RESTRICT,
    submission_id UUID NOT NULL UNIQUE,
    title TEXT NOT NULL CHECK (btrim(title) <> ''),
    description TEXT NOT NULL CHECK (btrim(description) <> ''),
    address TEXT NOT NULL CHECK (btrim(address) <> ''),
    phone_number TEXT NOT NULL CHECK (btrim(phone_number) <> ''),
    status TEXT NOT NULL DEFAULT 'Pending',
    scheduled_at TIMESTAMPTZ,
    rejection_reason TEXT,
    completion_note TEXT,
    image_data BYTEA,
    image_content_type TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT service_requests_valid_status CHECK (
        status IN ('Pending', 'Accepted', 'Rejected', 'Scheduled', 'InProgress', 'Completed', 'Cancelled')
    ),
    CONSTRAINT service_requests_scheduling_details CHECK (
        status NOT IN ('Scheduled', 'InProgress', 'Completed')
        OR (team_id IS NOT NULL AND scheduled_at IS NOT NULL)
    ),
    CONSTRAINT service_requests_rejection_reason CHECK (
        status <> 'Rejected' OR (rejection_reason IS NOT NULL AND btrim(rejection_reason) <> '')
    ),
    CONSTRAINT service_requests_completion_note CHECK (
        status <> 'Completed' OR (completion_note IS NOT NULL AND btrim(completion_note) <> '')
    ),
    CONSTRAINT service_requests_valid_image CHECK (
        (image_data IS NULL AND image_content_type IS NULL)
        OR (
            image_data IS NOT NULL
            AND image_content_type IS NOT NULL
            AND image_content_type IN ('image/jpeg', 'image/png', 'image/webp')
            AND octet_length(image_data) BETWEEN 1 AND 2097152
        )
    )
);

CREATE TABLE notifications (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    recipient_id INTEGER NOT NULL REFERENCES profiles (id),
    service_request_id INTEGER NOT NULL REFERENCES service_requests (id),
    -- Reuse the event ID when retrying an action that produces notifications.
    event_id UUID NOT NULL,
    message TEXT NOT NULL CHECK (btrim(message) <> ''),
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (recipient_id, event_id)
);

CREATE INDEX service_requests_customer_created_idx ON service_requests (customer_id, created_at DESC);
CREATE INDEX service_requests_category_created_idx ON service_requests (category_id, created_at DESC);
CREATE INDEX service_requests_team_idx ON service_requests (team_id);
CREATE INDEX service_requests_status_created_idx ON service_requests (status, created_at DESC);
CREATE INDEX service_requests_created_idx ON service_requests (created_at DESC);

CREATE INDEX notifications_recipient_created_idx ON notifications (recipient_id, created_at DESC, id DESC);
CREATE INDEX notifications_request_recipient_idx ON notifications (service_request_id, recipient_id);
CREATE INDEX notifications_unread_idx ON notifications (recipient_id) WHERE read_at IS NULL;

INSERT INTO categories (name) VALUES
    ('Electrical'),
    ('Plumbing'),
    ('Sanitary'),
    ('Heating and Air Conditioning'),
    ('Household Appliances'),
    ('General Maintenance'),
    ('Other');

COMMIT;
