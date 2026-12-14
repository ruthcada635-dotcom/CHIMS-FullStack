-- BARANGAY LUPI COMMUNITY HEALTH INFORMATION MANAGEMENT SYSTEM (CHIMS)
-- Original MySQL schema from the group's Database project.
-- Database: barangay_lupi_chims

CREATE DATABASE IF NOT EXISTS barangay_lupi_chims
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE barangay_lupi_chims;

CREATE TABLE app_user (
    user_id INT UNSIGNED AUTO_INCREMENT,
    full_name VARCHAR(150) NOT NULL,
    username VARCHAR(80) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin','staff') NOT NULL DEFAULT 'staff',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (user_id),
    UNIQUE (username)
) ENGINE=InnoDB;

CREATE TABLE resident (
    resident_id INT UNSIGNED AUTO_INCREMENT,
    registered_by INT UNSIGNED,
    household_code VARCHAR(50),
    full_name VARCHAR(150) NOT NULL,
    birth_date DATE,
    sex VARCHAR(30),
    contact_number VARCHAR(30),
    purok VARCHAR(80),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (resident_id),
    CONSTRAINT fk_resident_user FOREIGN KEY (registered_by)
        REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE senior_citizen (
    resident_id INT UNSIGNED NOT NULL,
    senior_id_number VARCHAR(80) NOT NULL,
    registration_date DATE,
    status VARCHAR(40) NOT NULL,
    PRIMARY KEY (resident_id),
    UNIQUE (senior_id_number),
    CONSTRAINT fk_senior_resident FOREIGN KEY (resident_id)
        REFERENCES resident(resident_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE health_consultation (
    consultation_id INT UNSIGNED AUTO_INCREMENT,
    resident_id INT UNSIGNED NOT NULL,
    recorded_by INT UNSIGNED NOT NULL,
    consultation_date DATETIME NOT NULL,
    diagnosis TEXT,
    notes TEXT,
    PRIMARY KEY (consultation_id),
    CONSTRAINT fk_consultation_resident FOREIGN KEY (resident_id)
        REFERENCES resident(resident_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_consultation_user FOREIGN KEY (recorded_by)
        REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_consultation_resident_date (resident_id, consultation_date)
) ENGINE=InnoDB;

CREATE TABLE health_program (
    program_id INT UNSIGNED AUTO_INCREMENT,
    created_by INT UNSIGNED NOT NULL,
    title VARCHAR(180) NOT NULL,
    description TEXT,
    start_date DATE NOT NULL,
    end_date DATE,
    location VARCHAR(180),
    status VARCHAR(40) NOT NULL,
    PRIMARY KEY (program_id),
    CONSTRAINT fk_program_user FOREIGN KEY (created_by)
        REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_program_dates CHECK (end_date IS NULL OR end_date >= start_date)
) ENGINE=InnoDB;

CREATE TABLE announcement (
    announcement_id INT UNSIGNED AUTO_INCREMENT,
    created_by INT UNSIGNED NOT NULL,
    title VARCHAR(180) NOT NULL,
    body TEXT NOT NULL,
    publish_start DATETIME NOT NULL,
    publish_end DATETIME,
    status VARCHAR(40) NOT NULL,
    PRIMARY KEY (announcement_id),
    CONSTRAINT fk_announcement_user FOREIGN KEY (created_by)
        REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_announcement_dates CHECK (publish_end IS NULL OR publish_end >= publish_start)
) ENGINE=InnoDB;

CREATE TABLE health_center_info (
    info_id INT UNSIGNED AUTO_INCREMENT,
    updated_by INT UNSIGNED NOT NULL,
    center_name VARCHAR(180) NOT NULL,
    address VARCHAR(255) NOT NULL,
    contact_number VARCHAR(30),
    operating_hours VARCHAR(180),
    services TEXT,
    PRIMARY KEY (info_id),
    CONSTRAINT fk_center_user FOREIGN KEY (updated_by)
        REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE medicine (
    medicine_id INT UNSIGNED AUTO_INCREMENT,
    generic_name VARCHAR(180) NOT NULL,
    brand_name VARCHAR(180),
    dosage_form VARCHAR(80),
    strength VARCHAR(80),
    requires_prescription BOOLEAN NOT NULL DEFAULT FALSE,
    reorder_level INT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (medicine_id)
) ENGINE=InnoDB;

CREATE TABLE medicine_batch (
    batch_id INT UNSIGNED AUTO_INCREMENT,
    medicine_id INT UNSIGNED NOT NULL,
    batch_code VARCHAR(100) NOT NULL,
    expiry_date DATE,
    quantity_on_hand INT NOT NULL DEFAULT 0,
    received_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (batch_id),
    UNIQUE (medicine_id, batch_code),
    CONSTRAINT fk_batch_medicine FOREIGN KEY (medicine_id)
        REFERENCES medicine(medicine_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_batch_quantity CHECK (quantity_on_hand >= 0),
    INDEX idx_batch_expiry (expiry_date)
) ENGINE=InnoDB;

CREATE TABLE medicine_distribution (
    distribution_id INT UNSIGNED AUTO_INCREMENT,
    resident_id INT UNSIGNED NOT NULL,
    batch_id INT UNSIGNED NOT NULL,
    recorded_by INT UNSIGNED NOT NULL,
    quantity INT NOT NULL,
    distributed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (distribution_id),
    CONSTRAINT fk_distribution_resident FOREIGN KEY (resident_id)
        REFERENCES resident(resident_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_distribution_batch FOREIGN KEY (batch_id)
        REFERENCES medicine_batch(batch_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_distribution_user FOREIGN KEY (recorded_by)
        REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_distribution_quantity CHECK (quantity > 0),
    INDEX idx_distribution_resident_date (resident_id, distributed_at),
    INDEX idx_distribution_batch_date (batch_id, distributed_at)
) ENGINE=InnoDB;

CREATE TABLE prescription_verification (
    verification_id INT UNSIGNED AUTO_INCREMENT,
    distribution_id INT UNSIGNED NOT NULL,
    checked_by INT UNSIGNED NOT NULL,
    prescription_checked BOOLEAN NOT NULL,
    checked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reference_code VARCHAR(100),
    PRIMARY KEY (verification_id),
    UNIQUE (distribution_id),
    CONSTRAINT fk_verification_distribution FOREIGN KEY (distribution_id)
        REFERENCES medicine_distribution(distribution_id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_verification_user FOREIGN KEY (checked_by)
        REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE inventory_transaction (
    transaction_id INT UNSIGNED AUTO_INCREMENT,
    batch_id INT UNSIGNED NOT NULL,
    recorded_by INT UNSIGNED NOT NULL,
    distribution_id INT UNSIGNED,
    transaction_type VARCHAR(50) NOT NULL,
    quantity INT NOT NULL,
    transaction_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    note TEXT,
    PRIMARY KEY (transaction_id),
    UNIQUE (distribution_id),
    CONSTRAINT fk_transaction_batch FOREIGN KEY (batch_id)
        REFERENCES medicine_batch(batch_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_transaction_user FOREIGN KEY (recorded_by)
        REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_transaction_distribution FOREIGN KEY (distribution_id)
        REFERENCES medicine_distribution(distribution_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_transaction_quantity CHECK (quantity > 0),
    INDEX idx_transaction_batch_date (batch_id, transaction_date)
) ENGINE=InnoDB;

-- BARANGAY LUPI CHIMS: original sample data (all records are fictional)
USE barangay_lupi_chims;

INSERT INTO app_user (user_id, full_name, username, password_hash, role, is_active) VALUES
(1, 'Maria Santos', 'msantos', 'sample_hash_001', 'admin', TRUE),
(2, 'Juan Reyes', 'jreyes', 'sample_hash_002', 'staff', TRUE),
(3, 'Ana Cruz', 'acruz', 'sample_hash_003', 'staff', TRUE);

INSERT INTO resident (resident_id, registered_by, household_code, full_name,
 birth_date, sex, contact_number, purok, is_active) VALUES
(1, 1, 'HH-001', 'Pedro Dela Cruz', '1955-04-12', 'Male', '09000000001', 'Purok 1', TRUE),
(2, 1, 'HH-002', 'Rosa Mendoza', '1960-08-20', 'Female', '09000000002', 'Purok 2', TRUE),
(3, 2, 'HH-003', 'Carlo Garcia', '1998-02-15', 'Male', '09000000003', 'Purok 3', TRUE),
(4, 2, 'HH-004', 'Liza Fernandez', '2001-11-05', 'Female', '09000000004', 'Purok 1', TRUE),
(5, 3, 'HH-005', 'Mario Bautista', '1972-06-30', 'Male', '09000000006', 'Purok 2', TRUE);

INSERT INTO senior_citizen (resident_id, senior_id_number, registration_date, status) VALUES
(1, 'SC-2026-001', '2026-01-10', 'Active'),
(2, 'SC-2026-002', '2026-02-15', 'Active');

INSERT INTO health_consultation (consultation_id, resident_id, recorded_by, consultation_date, diagnosis, notes) VALUES
(1, 1, 1, '2026-10-15', 'Hypertension', 'Routine blood pressure monitoring.'),
(2, 3, 2, '2026-10-20', 'Common cold', 'Advised rest and adequate fluid intake.'),
(3, 2, 1, '2026-10-25', 'Follow-up consultation', 'Routine health assessment.');

INSERT INTO health_program (program_id, created_by, title, description, start_date, end_date, location, status) VALUES
(1, 1, 'Community Medical Mission', 'Free basic health checkups for residents.',
 '2026-11-15', '2026-11-15', 'Barangay Lupi Health Center', 'Upcoming'),
(2, 2, 'Nutrition Awareness Program', 'Community education about proper nutrition.',
 '2026-11-20', '2026-11-20', 'Barangay Lupi Covered Court', 'Upcoming');

INSERT INTO announcement (announcement_id, created_by, title, body, publish_start, publish_end, status) VALUES
(1, 1, 'Health Center Schedule', 'The health center will provide regular services during posted operating hours.',
 '2026-11-01 08:00:00', '2026-11-30 17:00:00', 'Published'),
(2, 2, 'Upcoming Medical Mission', 'Residents are invited to participate in the community medical mission.',
 '2026-11-05 08:00:00', '2026-11-15 17:00:00', 'Published');

INSERT INTO health_center_info (info_id, updated_by, center_name, address, contact_number, operating_hours, services) VALUES
(1, 1, 'Barangay Lupi Health Center', 'Barangay Lupi, Tinambac, Camarines Sur',
 '09000000005', 'Monday-Friday, 8:00 AM-5:00 PM', 'Basic consultation, health monitoring, medicine distribution.');

INSERT INTO medicine (medicine_id, generic_name, brand_name, dosage_form, strength, requires_prescription, reorder_level) VALUES
(1, 'Paracetamol', 'Biogesic', 'Tablet', '500 mg', FALSE, 20),
(2, 'Amoxicillin', 'Amoxil', 'Capsule', '500 mg', TRUE, 15),
(3, 'Cetirizine', NULL, 'Tablet', '10 mg', FALSE, 10);

INSERT INTO medicine_batch (batch_id, medicine_id, batch_code, expiry_date, quantity_on_hand, received_at) VALUES
(1, 1, 'PAR-2026-001', '2027-12-31', 90, '2026-10-01'),
(2, 1, 'PAR-2026-002', '2028-06-30', 50, '2026-10-15'),
(3, 2, 'AMX-2026-001', '2027-09-30', 45, '2026-10-05'),
(4, 3, 'CET-2026-001', '2028-03-31', 75, '2026-10-10');

INSERT INTO medicine_distribution (distribution_id, resident_id, batch_id, recorded_by, quantity, distributed_at) VALUES
(1, 1, 1, 1, 10, '2026-10-20 09:30:00'),
(2, 3, 3, 2, 5, '2026-10-21 10:00:00');

INSERT INTO prescription_verification (verification_id, distribution_id, checked_by, prescription_checked, checked_at, reference_code) VALUES
(1, 2, 1, TRUE, '2026-10-21 09:55:00', 'RX-2026-001');

INSERT INTO inventory_transaction (transaction_id, batch_id, recorded_by, distribution_id, transaction_type, quantity, transaction_date, note) VALUES
(1, 1, 1, NULL, 'Stock In', 100, '2026-10-01 08:00:00', 'Initial medicine stock received.'),
(2, 1, 1, 1, 'Stock Out', 10, '2026-10-20 09:30:00', 'Medicine distributed to resident 1.'),
(3, 3, 2, NULL, 'Stock In', 50, '2026-10-05 08:00:00', 'Initial medicine stock received.'),
(4, 3, 2, 2, 'Stock Out', 5, '2026-10-21 10:00:00', 'Medicine distributed to resident 3.');

