// Table allowlist: request values are never used directly as SQL identifiers.
const resources = {
  residents: {
    table: 'resident',
    key: 'resident_id',
    roles: ['admin', 'staff'],
    fields: ['registered_by', 'household_code', 'full_name', 'birth_date', 'sex', 'contact_number', 'purok', 'is_active'],
    searchable: ['full_name', 'household_code', 'purok']
  },
  seniors: {
    table: 'senior_citizen',
    key: 'resident_id',
    roles: ['admin', 'staff'],
    fields: ['resident_id', 'senior_id_number', 'registration_date', 'status'],
    searchable: ['senior_id_number', 'status']
  },
  consultations: {
    table: 'health_consultation',
    key: 'consultation_id',
    roles: ['admin', 'staff'],
    fields: ['resident_id', 'recorded_by', 'consultation_date', 'diagnosis', 'notes'],
    searchable: ['diagnosis', 'notes']
  },
  medicines: {
    table: 'medicine',
    key: 'medicine_id',
    roles: ['admin', 'staff'],
    fields: ['generic_name', 'brand_name', 'dosage_form', 'strength', 'requires_prescription', 'reorder_level'],
    searchable: ['generic_name', 'brand_name', 'strength']
  },
  batches: {
    table: 'medicine_batch',
    key: 'batch_id',
    roles: ['admin', 'staff'],
    fields: ['medicine_id', 'batch_code', 'expiry_date', 'quantity_on_hand', 'received_at'],
    searchable: ['batch_code'],
    workflowOnly: true
  },
  distributions: {
    table: 'medicine_distribution',
    key: 'distribution_id',
    roles: ['admin', 'staff'],
    fields: ['resident_id', 'batch_id', 'recorded_by', 'quantity', 'distributed_at'],
    searchable: [],
    workflowOnly: true
  },
  verifications: {
    table: 'prescription_verification',
    key: 'verification_id',
    roles: ['admin', 'staff'],
    fields: ['distribution_id', 'checked_by', 'prescription_checked', 'checked_at', 'reference_code'],
    searchable: ['reference_code'],
  },
  transactions: {
    table: 'inventory_transaction',
    key: 'transaction_id',
    roles: ['admin', 'staff'],
    fields: [],
    searchable: ['transaction_type', 'note'],
    readOnly: true
  },
  programs: {
    table: 'health_program',
    key: 'program_id',
    roles: ['admin', 'staff'],
    fields: ['created_by', 'title', 'description', 'start_date', 'end_date', 'location', 'status'],
    searchable: ['title', 'description', 'location', 'status']
  },
  announcements: {
    table: 'announcement',
    key: 'announcement_id',
    roles: ['admin', 'staff'],
    fields: ['created_by', 'title', 'body', 'publish_start', 'publish_end', 'status'],
    searchable: ['title', 'body', 'status']
  },
  center: {
    table: 'health_center_info',
    key: 'info_id',
    roles: ['admin', 'staff'],
    fields: ['updated_by', 'center_name', 'address', 'contact_number', 'operating_hours', 'services'],
    searchable: ['center_name', 'address']
  },
  users: {
    table: 'app_user',
    key: 'user_id',
    roles: ['admin'],
    fields: ['full_name', 'username', 'role', 'is_active'],
    searchable: ['full_name', 'username']
  }
};
module.exports = resources;
