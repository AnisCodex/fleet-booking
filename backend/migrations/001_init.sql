-- ============================================================
-- Mini Fleet Booking Platform — Initial schema
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(120) NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20) NOT NULL CHECK (role IN ('CUSTOMER', 'DRIVER', 'ADMIN')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rides (
    id                 SERIAL PRIMARY KEY,
    customer_id        INTEGER NOT NULL REFERENCES users(id),
    driver_id          INTEGER REFERENCES users(id),
    pickup             VARCHAR(255) NOT NULL,
    destination         VARCHAR(255) NOT NULL,
    estimated_distance  NUMERIC(6,2) NOT NULL,
    estimated_fare       NUMERIC(8,2) NOT NULL,
    status             VARCHAR(20) NOT NULL DEFAULT 'REQUESTED'
                         CHECK (status IN ('REQUESTED','ACCEPTED','DRIVER_ARRIVING','STARTED','COMPLETED','CANCELLED')),
    requested_time     TIMESTAMPTZ NOT NULL,
    notes              TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ride_status_history (
    id              SERIAL PRIMARY KEY,
    ride_id         INTEGER NOT NULL REFERENCES rides(id),
    previous_status VARCHAR(20),
    new_status      VARCHAR(20) NOT NULL,
    changed_by      INTEGER NOT NULL REFERENCES users(id),
    timestamp       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Indexes — each one supports a specific query pattern used
-- by the API. Rationale documented in README section 7.
-- ============================================================

-- Drivers polling for open work: "WHERE status = 'REQUESTED'"
CREATE INDEX IF NOT EXISTS idx_rides_status ON rides (status);

-- Customer's "My Bookings" page: "WHERE customer_id = ?"
CREATE INDEX IF NOT EXISTS idx_rides_customer_id ON rides (customer_id);

-- Driver's "Assigned Rides" page: "WHERE driver_id = ?"
CREATE INDEX IF NOT EXISTS idx_rides_driver_id ON rides (driver_id);

-- Admin filter by date range on requested_time
CREATE INDEX IF NOT EXISTS idx_rides_requested_time ON rides (requested_time);

-- Ride details page loads full history ordered by time: "WHERE ride_id = ? ORDER BY timestamp"
CREATE INDEX IF NOT EXISTS idx_ride_status_history_ride_id ON ride_status_history (ride_id);
