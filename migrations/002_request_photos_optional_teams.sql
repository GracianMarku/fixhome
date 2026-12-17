BEGIN;

-- Each position can be used only once, so a request has at most three photos.
CREATE TABLE service_request_photos (
    service_request_id INTEGER NOT NULL REFERENCES service_requests (id) ON DELETE CASCADE,
    position SMALLINT NOT NULL CHECK (position BETWEEN 1 AND 3),
    image_data BYTEA NOT NULL CHECK (octet_length(image_data) BETWEEN 1 AND 2097152),
    image_content_type TEXT NOT NULL CHECK (image_content_type IN ('image/jpeg', 'image/png', 'image/webp')),
    PRIMARY KEY (service_request_id, position)
);

-- Copy historical photos without changing the originals or the previous application's reads.
INSERT INTO service_request_photos (service_request_id, position, image_data, image_content_type)
SELECT id, 1, image_data, image_content_type
FROM service_requests
WHERE image_data IS NOT NULL;

ALTER TABLE service_requests
    DROP CONSTRAINT service_requests_scheduling_details,
    ADD CONSTRAINT service_requests_scheduling_details CHECK (
        status NOT IN ('Scheduled', 'InProgress', 'Completed') OR scheduled_at IS NOT NULL
    );

COMMIT;
