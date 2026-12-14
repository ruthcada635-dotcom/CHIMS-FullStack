import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, AlertCircle, Archive, ArrowRight, ArrowUpRight, BookOpen,
  Boxes, Building2, CalendarDays, CheckCircle2, ChevronRight, ClipboardList,
  Clock3, HeartPulse, Home, LogOut, MapPin, Megaphone, Menu, Package,
  Phone, Plus, RefreshCw, Search, Shield, ShieldCheck, Stethoscope,
  User, Users, X
} from 'lucide-react';
import { api } from './api';
import './styles.css';

const modules = [
  ['residents', 'Residents', 'Residents', Users],
  ['seniors', 'Senior citizens', 'Senior citizens', User],
  ['consultations', 'Consultations', 'Health consultations', Stethoscope],
  ['medicines', 'Medicines', 'Medicine catalog', Package],
  ['batches', 'Medicine batches', 'Inventory batches', Boxes],
  ['distributions', 'Distributions', 'Medicine distributions', Activity],
  ['verifications', 'Prescription checks', 'Prescription verification', Shield],
  ['transactions', 'Inventory history', 'Inventory transactions', ClipboardList],
  ['programs', 'Health programs', 'Community programs', CalendarDays],
  ['announcements', 'Announcements', 'Public announcements', Megaphone],
  ['center', 'Health center', 'Health center information', Building2],
  ['users', 'User accounts', 'Staff accounts', Users]
];

const fields = {
  residents: [
    ['full_name', 'Full name', 'text', true],
    ['household_code', 'Household code'],
    ['birth_date', 'Birth date', 'date', true],
    ['sex', 'Sex', 'select', true, ['Male', 'Female', 'Other']],
    ['contact_number', 'Contact number'],
    ['purok', 'Purok', 'text', true],
    ['is_active', 'Active status', 'checkbox']
  ],

  seniors: [
    ['resident_id', 'Select resident', 'reference', true, 'residents'],
    ['senior_id_number', 'Senior citizen ID'],
    ['registration_date', 'Registration date', 'date'],
    ['status', 'Status', 'select', true, ['Active', 'Inactive']]
  ],

  consultations: [
    ['resident_id', 'Select resident', 'reference', true, 'residents'],
    ['consultation_date', 'Consultation date and time', 'datetime-local', true],
    ['diagnosis', 'Diagnosis'],
    ['notes', 'Notes', 'textarea']
  ],

  medicines: [
    ['generic_name', 'Generic name', 'text', true],
    ['brand_name', 'Brand name'],
    ['dosage_form', 'Dosage form'],
    ['strength', 'Strength'],
    ['requires_prescription', 'Prescription required', 'checkbox'],
    ['reorder_level', 'Reorder level', 'number']
  ],

  batches: [
    ['medicine_id', 'Select medicine', 'reference', true, 'medicines'],
    ['batch_code', 'Batch code', 'text', true],
    ['expiry_date', 'Expiry date', 'date'],
    ['quantity_on_hand', 'Quantity on hand', 'number'],
    ['received_at', 'Date and time received', 'datetime-local']
  ],

  programs: [
    ['title', 'Program title', 'text', true],
    ['description', 'Description', 'textarea'],
    ['start_date', 'Start date', 'date', true],
    ['end_date', 'End date', 'date'],
    ['location', 'Location'],
    ['status', 'Status', 'select', true, ['Upcoming', 'Ongoing', 'Completed', 'Cancelled']]
  ],

  announcements: [
    ['title', 'Title', 'text', true],
    ['body', 'Announcement', 'textarea', true],
    ['publish_start', 'Publication start date and time', 'datetime-local', true],
    ['publish_end', 'Publication end date and time', 'datetime-local'],
    ['status', 'Status', 'select', true, ['Draft', 'Published', 'Archived']]
  ],

  center: [
    ['center_name', 'Health center name', 'text', true],
    ['address', 'Address', 'text', true],
    ['contact_number', 'Contact number'],
    ['operating_hours', 'Operating hours'],
    ['services', 'Services', 'textarea']
  ],

  verifications: [
    ['distribution_id', 'Select distribution', 'reference', true, 'distributions'],
    ['prescription_checked', 'Prescription checked', 'checkbox'],
    ['reference_code', 'Reference code']
  ],

  distributions: [
    ['resident_id', 'Select resident', 'reference', true, 'residents'],
    ['batch_id', 'Select medicine batch', 'reference', true, 'batches'],
    ['quantity', 'Quantity', 'number', true]
  ],

  users: [
    ['full_name', 'Full name', 'text', true],
    ['username', 'Username', 'text', true],
    ['password', 'Temporary password', 'password', true],
    ['role', 'Role', 'select', true, ['staff', 'admin']],
    ['is_active', 'Account active', 'checkbox']
  ]
};

const dateColumns = new Set([
  'birth_date',
  'registration_date',
  'consultation_date',
  'expiry_date',
  'received_at',
  'start_date',
  'end_date',
  'publish_start',
  'publish_end',
  'created_at',
  'updated_at'
]);

const dateTimeColumns = new Set([
  'consultation_date',
  'received_at',
  'publish_start',
  'publish_end',
  'created_at',
  'updated_at'
]);

const referenceIds = {
  residents: 'resident_id',
  medicines: 'medicine_id',
  batches: 'batch_id',
  distributions: 'distribution_id'
};

function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatPhilippineDate(value, includeTime = false) {
  if (!value) return '—';

  const raw = String(value);

  // Date-only fields are handled separately to avoid timezone date shifts.
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [year, month, day] = raw.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    return date.toLocaleDateString('en-PH', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  const parsedValue = raw.includes('T')
    ? raw
    : raw.replace(' ', 'T');

  const date = new Date(parsedValue);

  if (Number.isNaN(date.getTime())) return raw;

  const options = includeTime
    ? {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Manila'
      }
    : {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Manila'
      };

  return date.toLocaleString('en-PH', options);
}

function formatDateTimeInput(value) {
  if (!value) return '';

  const raw = String(value);

  // Preserve a normal date-time value returned by MySQL.
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(raw) && !raw.endsWith('Z')) {
    return raw.replace(' ', 'T').slice(0, 16);
  }

  const date = new Date(raw);

  if (Number.isNaN(date.getTime())) {
    return raw.replace(' ', 'T').slice(0, 16);
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map(part => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
}

function formValue(row, key, type) {
  const value = row?.[key];

  if (value === null || value === undefined) return '';

  if (type === 'date') {
    return String(value).slice(0, 10);
  }

  if (type === 'datetime-local') {
    return formatDateTimeInput(value);
  }

  return value;
}

function getColumnLabel(key) {
  const specialLabels = {
    resident_id: 'Resident ID',
    medicine_id: 'Medicine ID',
    batch_id: 'Batch ID',
    distribution_id: 'Distribution ID',
    consultation_id: 'Consultation ID',
    verification_id: 'Verification ID',
    transaction_id: 'Transaction ID',
    program_id: 'Program ID',
    announcement_id: 'Announcement ID',
    info_id: 'Information ID',
    user_id: 'User ID',
    full_name: 'Full name',
    birth_date: 'Birth date',
    registration_date: 'Registration date',
    consultation_date: 'Consultation date',
    expiry_date: 'Expiry date',
    received_at: 'Date received',
    quantity_on_hand: 'Available quantity',
    publish_start: 'Publication starts',
    publish_end: 'Publication ends',
    created_at: 'Date created',
    updated_at: 'Last updated'
  };

  return specialLabels[key] ||
    key.replaceAll('_', ' ').replace(/\b\w/g, character => character.toUpperCase());
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('chims_token') || '');
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem('chims_user') || 'null')
  );

  const [publicData, setPublicData] = useState(null);
  const [publicLoading, setPublicLoading] = useState(true);
  const [summary, setSummary] = useState(null);

  const [page, setPage] = useState(
    localStorage.getItem('chims_token') ? 'dashboard' : 'home'
  );

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [residentView, setResidentView] = useState('active');

  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState('');
  const [formError, setFormError] = useState('');

  const [referenceData, setReferenceData] = useState({
    residents: [],
    medicines: [],
    batches: [],
    distributions: []
  });

  const [referenceLoading, setReferenceLoading] = useState(false);
  const [referenceError, setReferenceError] = useState('');

  const [apiStatus, setApiStatus] = useState('Checking');
  const [mobileNav, setMobileNav] = useState(false);

  const isAdmin = user?.role === 'admin';

  const visible = modules.filter(([id]) => id !== 'users' || isAdmin);

  useEffect(() => {
    api.publicOverview()
      .then(setPublicData)
      .catch(() => setPublicData(null))
      .finally(() => setPublicLoading(false));

    api.health()
      .then(() => setApiStatus('Connected'))
      .catch(() => setApiStatus('Offline'));
  }, []);

  useEffect(() => {
    const handleSessionExpired = () => {
      setToken('');
      setUser(null);
      setPage('home');
    };

    window.addEventListener('chims-session-expired', handleSessionExpired);

    return () => {
      window.removeEventListener('chims-session-expired', handleSessionExpired);
    };
  }, []);

  useEffect(() => {
    if (token && page !== 'home' && page !== 'login') {
      if (page === 'dashboard') {
        api.summary()
          .then(setSummary)
          .catch(e => setError(e.message));
      } else {
        load(page);
      }
    }
  }, [page, token, residentView]);

  // Load dropdown choices when a form needs linked records.
  useEffect(() => {
    if (!modal || !token) return;

    const requiredReferences = new Set();

    if (modal.mode === 'workflow') {
      if (modal.resource === 'batches') {
        requiredReferences.add('medicines');
      }

      if (modal.resource === 'distributions') {
        requiredReferences.add('residents');
        requiredReferences.add('batches');
      }
    } else {
      (fields[modal.resource] || []).forEach((field) => {
        if (field[2] === 'reference') {
          requiredReferences.add(field[4]);
        }
      });
    }

    if (requiredReferences.size === 0) return;

    let cancelled = false;

    async function loadReferences() {
      setReferenceLoading(true);
      setReferenceError('');

      const referenceNames = [...requiredReferences];

      const results = await Promise.all(
        referenceNames.map(async (name) => {
          try {
            const status = name === 'residents' ? 'active' : undefined;
            const result = await api.list(name, '', status);

            return {
              name,
              data: Array.isArray(result) ? result : [],
              error: null
            };
          } catch (e) {
            return {
              name,
              data: [],
              error: e.message
            };
          }
        })
      );

      if (cancelled) return;

      setReferenceData(previous => {
        const updated = { ...previous };

        results.forEach(result => {
          updated[result.name] = result.data;
        });

        return updated;
      });

      const failed = results.filter(result => result.error);

      if (failed.length > 0) {
        setReferenceError(
          `Some selection lists could not be loaded: ${failed.map(item => item.name).join(', ')}. Please refresh or try again.`
        );
      }

      setReferenceLoading(false);
    }

    loadReferences();

    return () => {
      cancelled = true;
    };
  }, [modal, token]);

  async function load(name = page) {
    setLoading(true);
    setError('');

    try {
      const result = await api.list(
        name,
        query,
        name === 'residents' ? residentView : undefined
      );

      setRows(Array.isArray(result) ? result : []);
    } catch (e) {
      setError(e.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  async function login(e) {
    e.preventDefault();

    const fd = new FormData(e.currentTarget);

    setError('');

    try {
      const d = await api.login({
        username: fd.get('username'),
        password: fd.get('password')
      });

      localStorage.setItem('chims_token', d.token);
      localStorage.setItem('chims_user', JSON.stringify(d.user));

      setToken(d.token);
      setUser(d.user);
      setPage('dashboard');
    } catch (e) {
      setError(e.message);
    }
  }

  function logout() {
    localStorage.removeItem('chims_token');
    localStorage.removeItem('chims_user');

    setToken('');
    setUser(null);
    setPage('home');
    setRows([]);
  }

  function startCreate() {
    setFormError('');
    setReferenceError('');

    setModal({
      mode: 'create',
      resource: page,
      row: null
    });
  }

  function startEdit(row) {
    setFormError('');
    setReferenceError('');

    setModal({
      mode: 'edit',
      resource: page,
      row
    });
  }

  function primaryKey(name) {
    return {
      residents: 'resident_id',
      seniors: 'resident_id',
      consultations: 'consultation_id',
      medicines: 'medicine_id',
      batches: 'batch_id',
      distributions: 'distribution_id',
      verifications: 'verification_id',
      transactions: 'transaction_id',
      programs: 'program_id',
      announcements: 'announcement_id',
      center: 'info_id',
      users: 'user_id'
    }[name];
  }

  function validateRecord(resource, values) {
    const today = getTodayString();

    if (resource === 'residents') {
      if (!String(values.full_name || '').trim()) return 'Full name is required.';
      if (!values.birth_date) return 'Birth date is required.';
      if (values.birth_date > today) return 'Birth date cannot be in the future.';
      if (!['Male', 'Female', 'Other'].includes(values.sex)) return 'Please select the resident’s sex.';
      if (!String(values.purok || '').trim()) return 'Purok is required.';
    }

    if (resource === 'programs') {
      if (
        values.start_date &&
        values.end_date &&
        values.end_date < values.start_date
      ) {
        return 'The program end date cannot be earlier than its start date.';
      }
    }

    if (resource === 'announcements') {
      if (
        values.publish_start &&
        values.publish_end &&
        values.publish_end < values.publish_start
      ) {
        return 'The publication end date and time cannot be earlier than the start date and time.';
      }
    }

    if (resource === 'medicines') {
      if (
        values.reorder_level !== null &&
        Number(values.reorder_level) < 0
      ) {
        return 'Reorder level cannot be negative.';
      }
    }

    if (resource === 'batches') {
      if (
        values.quantity_on_hand !== null &&
        Number(values.quantity_on_hand) < 0
      ) {
        return 'Quantity cannot be negative.';
      }
    }

    if (resource === 'distributions') {
      if (!Number.isInteger(Number(values.quantity)) || Number(values.quantity) < 1) {
        return 'Quantity must be a whole number greater than zero.';
      }
    }

    return '';
  }

  async function saveRecord(e) {
    e.preventDefault();

    const fd = new FormData(e.currentTarget);
    const cfg = fields[modal.resource] || [];
    const values = {};

    cfg.forEach(([key, , type]) => {
      const rawValue = fd.get(key);

      if (type === 'checkbox') {
        values[key] = rawValue === 'on';
      } else if (type === 'number') {
        if (key === 'reorder_level' && !rawValue) {
          values[key] = 0;
        } else {
          values[key] = rawValue === '' ? null : Number(rawValue);
        }
      } else {
        values[key] = rawValue === '' ? null : rawValue;
      }
    });

    const validationMessage = validateRecord(modal.resource, values);

    if (validationMessage) {
      setFormError(validationMessage);
      return;
    }

    setFormError('');

    try {
      if (modal.resource === 'users' && modal.mode === 'create') {
        await api.createUser(values);
      } else if (modal.mode === 'edit') {
        await api.update(
          modal.resource,
          modal.row[primaryKey(modal.resource)],
          values
        );
      } else {
        await api.create(modal.resource, values);
      }

      const savedResource = modal.resource;

      setModal(null);
      setNotice('Changes saved successfully.');
      load(savedResource);
    } catch (e) {
      setFormError(e.message);
    }
  }

  async function archive(row) {
    if (!confirm('Archive this resident record? Existing linked health records will be preserved.')) {
      return;
    }

    try {
      await api.archive(page, row.resident_id);
      setNotice('Resident archived.');
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function restoreResident(row) {
    if (
      !confirm(
        `Restore ${row.full_name} to the active residents list? Their existing record and linked health records will be preserved.`
      )
    ) {
      return;
    }

    try {
      await api.restore('residents', row.resident_id);
      setNotice('Resident restored successfully.');
      load('residents');
    } catch (e) {
      setError(e.message);
    }
  }

  async function deleteResidentForever(row) {
    if (!confirm(`Permanently delete ${row.full_name}?\n\nThis will remove the resident profile and any linked senior-citizen profile. Existing health records are protected and may prevent deletion. This action cannot be undone.`)) return;

    setNotice('');
    setError('');

    try {
      await api.deleteResident(row.resident_id);
      setNotice(`${row.full_name} was permanently deleted.`);
      load('residents');
    } catch (e) {
      setError(e.message);
    }
  }

  async function deleteAnnouncement(row) {
    if (!confirm(`Delete the announcement "${row.title}"? This cannot be undone.`)) return;

    try {
      await api.archive('announcements', row.announcement_id);
      setNotice('Announcement deleted successfully.');
      load('announcements');
    } catch (e) {
      setError(e.message);
    }
  }

  async function stockForm(e) {
    e.preventDefault();

    const f = new FormData(e.currentTarget);
    const values = Object.fromEntries(f.entries());

    values.medicine_id = Number(values.medicine_id);
    values.quantity = Number(values.quantity);

    if (!Number.isInteger(values.quantity) || values.quantity < 1) {
      setFormError('Quantity received must be a whole number greater than zero.');
      return;
    }

    if (!values.medicine_id) {
      setFormError('Please select a medicine.');
      return;
    }

    setFormError('');

    try {
      await api.stockIn(values);

      setModal(null);
      setNotice('Stock received and inventory transaction recorded.');
      setPage('batches');
    } catch (e) {
      setFormError(e.message);
    }
  }

  async function distributionForm(e) {
    e.preventDefault();

    const f = new FormData(e.currentTarget);
    const values = Object.fromEntries(f.entries());

    values.resident_id = Number(values.resident_id);
    values.batch_id = Number(values.batch_id);
    values.quantity = Number(values.quantity);

    if (!values.resident_id || !values.batch_id) {
      setFormError('Please select a resident and medicine batch.');
      return;
    }

    if (!Number.isInteger(values.quantity) || values.quantity < 1) {
      setFormError('Quantity must be a whole number greater than zero.');
      return;
    }

    const selectedBatch = referenceData.batches.find(
      batch => Number(batch.batch_id) === values.batch_id
    );

    if (!selectedBatch) {
      setFormError('The selected batch could not be found. Please refresh the form.');
      return;
    }

    const availableQuantity = Number(selectedBatch.quantity_on_hand || 0);

    if (values.quantity > availableQuantity) {
      setFormError(
        `Only ${availableQuantity} unit(s) are currently available in this batch.`
      );
      return;
    }

    setFormError('');

    try {
      await api.distribute(values);

      setModal(null);
      setNotice('Distribution saved and stock updated.');
      setPage('distributions');
    } catch (e) {
      setFormError(e.message);
    }
  }

  function getReferenceOptions(referenceType, currentValue) {
    const items = [...(referenceData[referenceType] || [])];
    const idKey = referenceIds[referenceType];

    if (!idKey) return [];

    // Keep the currently linked record selectable when editing.
    if (
      currentValue !== null &&
      currentValue !== undefined &&
      !items.some(item => String(item[idKey]) === String(currentValue))
    ) {
      items.unshift({
        [idKey]: currentValue,
        full_name: 'Currently linked record'
      });
    }

    return items;
  }

  function getReferenceLabel(referenceType, item) {
    if (referenceType === 'residents') {
      return item.full_name || 'Unnamed resident';
    }

    if (referenceType === 'medicines') {
      const name = item.generic_name || 'Unnamed medicine';
      const strength = item.strength ? ` · ${item.strength}` : '';
      const brand = item.brand_name ? ` (${item.brand_name})` : '';

      return `${name}${strength}${brand}`;
    }

    if (referenceType === 'batches') {
      const medicine = referenceData.medicines.find(
        med => Number(med.medicine_id) === Number(item.medicine_id)
      );

      const medicineName = medicine?.generic_name || 'Medicine';
      const available = Number(item.quantity_on_hand || 0);

      return `${item.batch_code || `Batch ${item.batch_id}`} — ${medicineName} · Available: ${available}`;
    }

    if (referenceType === 'distributions') {
      return `Distribution #${item.distribution_id} · Resident ID ${item.resident_id} · Quantity: ${item.quantity}`;
    }

    return `Record #${item[idKey]}`;
  }

  function referenceIsUnavailable(referenceType, item) {
    return referenceType === 'batches' &&
      Number(item.quantity_on_hand || 0) <= 0;
  }

  function getFieldHint(key) {
    const hints = {
      birth_date: 'Select the resident’s date of birth. Future dates are not allowed.',
      registration_date: 'Select the date the resident was registered as a senior citizen.',
      consultation_date: 'Select the date and time of the consultation.',
      expiry_date: 'Enter the expiration date printed on the medicine packaging.',
      received_at: 'Enter when the medicine stock was received.',
      start_date: 'Select when the program begins.',
      end_date: 'Select when the program ends. It cannot be earlier than the start date.',
      publish_start: 'Choose when this announcement should become visible to the public.',
      publish_end: 'Optional. Choose when this announcement should stop being visible.',
      resident_id: 'Choose a resident from the list instead of typing a Resident ID.',
      medicine_id: 'Choose the medicine from the existing medicine catalog.',
      batch_id: 'Choose the batch from the inventory list. Available quantities are shown.',
      distribution_id: 'Choose the medicine distribution that needs verification.',
      quantity: 'Enter a whole number. The quantity must be greater than zero.',
      quantity_on_hand: 'Enter the number of units currently in this batch.',
      reorder_level: 'Enter the minimum stock level that should trigger a reorder.'
    };

    return hints[key] || '';
  }

  function renderReferenceSelect(key, label, required, referenceType, currentValue) {
    const options = getReferenceOptions(referenceType, currentValue);
    const idKey = referenceIds[referenceType];

    return (
      <label key={key}>
        {label}
        <select
          key={`${modal?.resource}-${key}-${referenceLoading ? 'loading' : 'ready'}`}
          name={key}
          defaultValue={currentValue ?? ''}
          required={required}
          disabled={referenceLoading || Boolean(referenceError)}
        >
          <option value="">Select {label.toLowerCase()}</option>

          {options.map(item => (
            <option
              key={item[idKey]}
              value={item[idKey]}
              disabled={referenceIsUnavailable(referenceType, item)}
            >
              {getReferenceLabel(referenceType, item)}
            </option>
          ))}
        </select>

        {getFieldHint(key) && (
          <small className="field-help">{getFieldHint(key)}</small>
        )}

        {referenceLoading && (
          <small className="field-help">Loading available records...</small>
        )}
      </label>
    );
  }

  function renderNormalField([key, label, type = 'text', required, options]) {
    const currentValue = modal.row?.[key];

    if (type === 'reference') {
      return renderReferenceSelect(
        key,
        label,
        required,
        options,
        currentValue
      );
    }

    if (type === 'select') {
      return (
        <label key={key}>
          {label}
          <select
            name={key}
            defaultValue={currentValue ?? ''}
            required={required}
          >
            <option value="">Select {label.toLowerCase()}</option>
            {options.map(option => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      );
    }

    if (type === 'textarea') {
      return (
        <label key={key} className="span-2">
          {label}
          <textarea
            name={key}
            defaultValue={currentValue ?? ''}
            required={required}
            rows={4}
          />
        </label>
      );
    }

    if (type === 'checkbox') {
      return (
        <label key={key} className="checkbox-field">
          <span>{label}</span>
          <input
            name={key}
            type="checkbox"
            defaultChecked={key === 'is_active' && modal.resource === 'residents' && !modal.row ? true : Boolean(currentValue)}
          />
        </label>
      );
    }

    const inputProps = {
      name: key,
      type,
      defaultValue: formValue(modal.row, key, type),
      required: Boolean(required)
    };

    if (type === 'number') {
      inputProps.step = '1';
      inputProps.min = key === 'reorder_level' || key === 'quantity_on_hand' ? '0' : '1';
    }

    if (key === 'birth_date') {
      inputProps.max = getTodayString();
    }

    return (
      <label key={key}>
        {label}
        <input {...inputProps} />

        {getFieldHint(key) && (
          <small className="field-help">{getFieldHint(key)}</small>
        )}
      </label>
    );
  }

  const activeTitle = modules.find(module => module[0] === page)?.[1] || 'Dashboard';

  const columns = useMemo(
    () => rows.length
      ? Object.keys(rows[0]).filter(key => key !== 'password_hash' && !(page === 'seniors' && key === 'auto_generated'))
      : [],
    [rows]
  );

  function formatTableValue(key, value) {
    if (value === null || value === undefined || value === '') return '—';

    if (key === 'is_active' && typeof value === 'boolean') {
      return value ? 'Active' : 'Archived';
    }

    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No';
    }

    if (dateColumns.has(key)) {
      return formatPhilippineDate(value, dateTimeColumns.has(key));
    }

    const stringValue = String(value);

    return stringValue.length > 90
      ? `${stringValue.slice(0, 90)}…`
      : stringValue;
  }

  const workflowFields = modal?.resource === 'batches'
    ? [
        ['medicine_id', 'Select medicine', 'reference', true, 'medicines'],
        ['batch_code', 'Batch code', 'text', true],
        ['expiry_date', 'Expiry date', 'date'],
        ['quantity', 'Quantity received', 'number', true],
        ['note', 'Note', 'text']
      ]
    : [
        ['resident_id', 'Select resident', 'reference', true, 'residents'],
        ['batch_id', 'Select medicine batch', 'reference', true, 'batches'],
        ['quantity', 'Quantity to distribute', 'number', true],
        ['reference_code', 'Prescription reference (if applicable)', 'text']
      ];

  return (
    <>
      {!token ? (
        <>
          <header className="public-nav">
            <div className="public-nav-inner">
              <button
                className="public-brand"
                onClick={() => setPage('home')}
                aria-label="CHIMS public home"
              >
                <span className="public-brand-mark">
                  <HeartPulse size={23} />
                </span>
                <span className="public-brand-copy">
                  <b>CHIMS</b>
                  <small>BARANGAY LUPI</small>
                </span>
              </button>

              <nav className="public-nav-links" aria-label="Public navigation">
                <button className="is-current" onClick={() => setPage('home')}>
                  Home
                </button>
                <button onClick={() => document.getElementById('center-public')?.scrollIntoView({ behavior: 'smooth' })}>
                  Health center
                </button>
                <button onClick={() => document.getElementById('programs-public')?.scrollIntoView({ behavior: 'smooth' })}>
                  Programs
                </button>
                <button onClick={() => document.getElementById('medicines-public')?.scrollIntoView({ behavior: 'smooth' })}>
                  Medicines
                </button>
                <button onClick={() => document.getElementById('announcements-public')?.scrollIntoView({ behavior: 'smooth' })}>
                  Announcements
                </button>
              </nav>

              <button
                className="btn btn-primary public-staff-login"
                onClick={() => setPage('login')}
              >
                <ShieldCheck size={16} />
                Staff portal
                <ArrowUpRight size={15} />
              </button>
            </div>
          </header>

          {page === 'login' ? (
            <main className="login-wrap">
              <div className="login-card">
                <div className="brand-icon large">
                  <HeartPulse />
                </div>

                <span className="eyebrow">STAFF PORTAL</span>
                <h1>Welcome back</h1>
                <p>Sign in using your authorized CHIMS account.</p>

                <form onSubmit={login}>
                  <label>
                    Username
                    <input name="username" required autoComplete="username" />
                  </label>

                  <label>
                    Password
                    <input
                      name="password"
                      type="password"
                      required
                      autoComplete="current-password"
                    />
                  </label>

                  {error && (
                    <div className="alert">
                      <AlertCircle size={16} />
                      {error}
                    </div>
                  )}

                  <button className="btn btn-primary full">
                    Sign in
                  </button>
                </form>

                <button
                  className="text-btn"
                  onClick={() => {
                    setPage('home');
                    setError('');
                  }}
                >
                  ← Back to public page
                </button>
              </div>
            </main>
          ) : (
            <main className="public-home">
              <section className="public-hero">
                <div className="public-hero-orb public-hero-orb-one" aria-hidden="true" />
                <div className="public-hero-orb public-hero-orb-two" aria-hidden="true" />

                <div className="public-hero-inner">
                  <div className="public-hero-copy">
                    <div className="public-hero-kickers">
                      <span className="public-eyebrow">
                        BARANGAY LUPI · TINAMBAC, CAMARINES SUR
                      </span>
                      <span className="public-portal-badge">
                        <span />
                        Public information portal
                      </span>
                    </div>

                    <h1>
                      Community health,
                      <br />
                      <em>closer to home.</em>
                    </h1>

                    <p>
                      Find health center information, discover community programs,
                      and stay updated with announcements for Barangay Lupi.
                    </p>

                    <div className="public-hero-actions">
                      <a className="btn btn-white" href="#programs-public">
                        Explore programs
                        <ArrowRight size={16} />
                      </a>

                      <button
                        className="public-hero-link"
                        onClick={() => document.getElementById('center-public')?.scrollIntoView({ behavior: 'smooth' })}
                      >
                        Visit health center details
                        <ArrowUpRight size={16} />
                      </button>
                    </div>

                    <div className="public-hero-trust">
                      <ShieldCheck size={16} />
                      Public updates from your local health center
                    </div>
                  </div>

                  <aside className="public-hero-panel" aria-label="Health center overview">
                    <div className="public-hero-panel-head">
                      <span className="public-panel-logo">
                        <HeartPulse size={22} />
                      </span>

                      <span>
                        <small>COMMUNITY HEALTH</small>
                        <b>Barangay Lupi</b>
                      </span>

                      <span className="public-panel-label">CHIMS</span>
                    </div>

                    <div className="public-hero-art" aria-hidden="true">
                      <div className="public-art-ring public-art-ring-one" />
                      <div className="public-art-ring public-art-ring-two" />
                      <div className="public-art-center">
                        <HeartPulse size={54} strokeWidth={1.55} />
                      </div>
                      <span className="public-art-dot public-art-dot-one" />
                      <span className="public-art-dot public-art-dot-two" />
                      <span className="public-art-dot public-art-dot-three" />
                    </div>

                    <div className="public-hero-panel-copy">
                      <span className="public-panel-overline">YOUR LOCAL HEALTH CENTER</span>
                      <h2>
                        {publicData?.center?.center_name || 'Barangay Lupi Health Center'}
                      </h2>
                      <p>
                        {publicData?.center?.address || 'Barangay Lupi, Tinambac, Camarines Sur'}
                      </p>
                    </div>

                    <div className="public-hero-panel-meta">
                      <div>
                        <Clock3 size={16} />
                        <span>
                          <small>Operating hours</small>
                          <b>{publicData?.center?.operating_hours || 'To be announced'}</b>
                        </span>
                      </div>

                      <div>
                        <Phone size={16} />
                        <span>
                          <small>Contact number</small>
                          <b>{publicData?.center?.contact_number || 'To be announced'}</b>
                        </span>
                      </div>
                    </div>
                  </aside>
                </div>

                <div className="public-hero-bottomline">
                  <span>COMMUNITY INFORMATION</span>
                  <span>ACCESSIBLE · INFORMATIVE · LOCAL</span>
                </div>
              </section>

              <div className="public-content">
                <section className="public-quick-links" aria-label="Quick links">
                  <button onClick={() => document.getElementById('center-public')?.scrollIntoView({ behavior: 'smooth' })}>
                    <span className="public-quick-icon quick-sage">
                      <Building2 size={19} />
                    </span>
                    <span>
                      <b>Health center</b>
                      <small>Location and contact details</small>
                    </span>
                    <ChevronRight size={18} />
                  </button>

                  <button onClick={() => document.getElementById('programs-public')?.scrollIntoView({ behavior: 'smooth' })}>
                    <span className="public-quick-icon quick-lilac">
                      <CalendarDays size={19} />
                    </span>
                    <span>
                      <b>Health programs</b>
                      <small>Community activities</small>
                    </span>
                    <ChevronRight size={18} />
                  </button>

                  <button onClick={() => document.getElementById('announcements-public')?.scrollIntoView({ behavior: 'smooth' })}>
                    <span className="public-quick-icon quick-peach">
                      <Megaphone size={19} />
                    </span>
                    <span>
                      <b>Announcements</b>
                      <small>Latest health center updates</small>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                </section>

                <section className="public-section public-center-section" id="center-public">
                  <div className="public-section-heading">
                    <div>
                      <span className="public-section-kicker">VISIT AND CONNECT</span>
                      <h2>Your community health center</h2>
                      <p>
                        Important information to help you connect with the
                        Barangay Lupi Health Center.
                      </p>
                    </div>

                    <span className="public-section-number">
                      01 <i /> HEALTH CENTER
                    </span>
                  </div>

                  <div className="public-center-layout">
                    <article className="public-center-feature">
                      <div className="public-center-feature-top">
                        <span className="public-center-icon">
                          <Building2 size={25} />
                        </span>
                        <span className="public-center-tag">BARANGAY HEALTH FACILITY</span>
                      </div>

                      <h3>
                        {publicData?.center?.center_name || 'Barangay Lupi Health Center'}
                      </h3>

                      <p className="public-center-address">
                        <MapPin size={16} />
                        {publicData?.center?.address || 'Barangay Lupi, Tinambac, Camarines Sur'}
                      </p>

                      <div className="public-center-detail-grid">
                        <div>
                          <span>
                            <Clock3 size={15} />
                            OPERATING HOURS
                          </span>
                          <b>{publicData?.center?.operating_hours || 'To be announced'}</b>
                        </div>

                        <div>
                          <span>
                            <Phone size={15} />
                            CONTACT NUMBER
                          </span>
                          <b>{publicData?.center?.contact_number || 'To be announced'}</b>
                        </div>
                      </div>
                    </article>

                    <aside className="public-services-card">
                      <span className="public-services-icon">
                        <HeartPulse size={21} />
                      </span>
                      <span className="public-section-kicker">HEALTH CENTER INFORMATION</span>
                      <h3>Available health services</h3>
                      <p>
                        {publicData?.services ||
                          'For information about available health services, please contact or visit the Barangay Lupi Health Center.'}
                      </p>
                      <div className="public-services-note">
                        <ShieldCheck size={15} />
                        For the latest service details, please coordinate with the health center.
                      </div>
                    </aside>
                  </div>
                </section>

                <section className="public-section public-program-section" id="programs-public">
                  <div className="public-section-heading">
                    <div>
                      <span className="public-section-kicker">COMMUNITY ACTIVITIES</span>
                      <h2>Health programs</h2>
                      <p>
                        Stay informed about programs and activities posted for
                        the residents of Barangay Lupi.
                      </p>
                    </div>

                    <span className="public-section-number">
                      02 <i /> PROGRAMS
                    </span>
                  </div>

                  {publicLoading ? (
                    <div className="public-loading-grid">
                      <div />
                      <div />
                      <div />
                    </div>
                  ) : (
                    <div className="public-program-grid">
                      {(publicData?.programs || []).map(program => (
                        <article className="public-program-card" key={program.program_id}>
                          <div className="public-program-card-top">
                            <span className="public-program-icon">
                              <CalendarDays size={20} />
                            </span>
                            <span
                              className={`public-program-status status-${String(program.status || 'upcoming').toLowerCase().replace(/\s+/g, '-')}`}
                            >
                              {program.status || 'Posted'}
                            </span>
                          </div>

                          <h3>{program.title}</h3>
                          <p>
                            {program.description ||
                              'More information about this community health program will be provided by the health center.'}
                          </p>

                          <div className="public-program-meta">
                            <span>
                              <CalendarDays size={15} />
                              {program.start_date
                                ? formatPhilippineDate(program.start_date)
                                : 'Date to be announced'}
                            </span>

                            {program.location && (
                              <span>
                                <MapPin size={15} />
                                {program.location}
                              </span>
                            )}
                          </div>
                        </article>
                      ))}

                      {!publicData?.programs?.length && (
                        <div className="public-empty-state">
                          <span className="public-empty-icon">
                            <CalendarDays size={22} />
                          </span>
                          <div>
                            <h3>No public programs posted yet</h3>
                            <p>
                              New community health activities will appear here
                              when they are published by the health center.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>

                <section className="public-section public-medicine-section" id="medicines-public">
                  <div className="public-section-heading">
                    <div>
                      <span className="public-section-kicker">MEDICINE INFORMATION</span>
                      <h2>Available medicines</h2>
                      <p>Check the availability status of medicines at Barangay Lupi Health Center.</p>
                    </div>
                    <span className="public-section-number">
                      03 <i /> MEDICINES
                    </span>
                  </div>

                  {publicLoading ? (
                    <div className="public-loading-grid">
                      <div /><div /><div />
                    </div>
                  ) : (
                    <div className="public-program-grid">
                      {(publicData?.medicines || []).map(medicine => (
                        <article className="public-program-card" key={medicine.medicine_id}>
                          <div className="public-program-card-top">
                            <span className="public-program-icon">
                              <Package size={20} />
                            </span>
                            <span className={`medicine-availability ${
                              medicine.availability_status === 'Available'
                                ? 'medicine-available'
                                : medicine.availability_status === 'Low Stock'
                                  ? 'medicine-low'
                                  : 'medicine-unavailable'
                            }`}>
                              {medicine.availability_status}
                            </span>
                          </div>
                          <h3>{medicine.generic_name}</h3>
                          <p>
                            {medicine.brand_name || 'Generic medicine'}
                            {medicine.strength ? ` • ${medicine.strength}` : ''}
                            {medicine.dosage_form ? ` • ${medicine.dosage_form}` : ''}
                          </p>
                        </article>
                      ))}

                      {!publicData?.medicines?.length && (
                        <div className="public-empty-state">
                          <span className="public-empty-icon"><Package size={22} /></span>
                          <div>
                            <h3>No medicine information available</h3>
                            <p>Medicine availability has not been posted yet. Please contact the health center for assistance.</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>

                <section className="public-section public-announcement-section" id="announcements-public">
                  <div className="public-section-heading">
                    <div>
                      <span className="public-section-kicker">STAY INFORMED</span>
                      <h2>Latest announcements</h2>
                      <p>
                        Important updates and notices from the Barangay Lupi
                        Health Center.
                      </p>
                    </div>

                    <span className="public-section-number">
                      04 <i /> UPDATES
                    </span>
                  </div>

                  {publicLoading ? (
                    <div className="public-loading-list">
                      <div />
                      <div />
                    </div>
                  ) : (
                    <div className="public-announcement-grid">
                      {(publicData?.announcements || []).map(announcement => (
                        <article
                          className="public-announcement-card"
                          key={announcement.announcement_id}
                        >
                          <div className="public-announcement-mark">
                            <Megaphone size={20} />
                          </div>

                          <div className="public-announcement-content">
                            <span className="public-announcement-label">
                              HEALTH CENTER UPDATE
                            </span>
                            <h3>{announcement.title}</h3>
                            <p>{announcement.body}</p>
                            <small>
                              <CalendarDays size={14} />
                              {announcement.publish_start
                                ? formatPhilippineDate(announcement.publish_start, true)
                                : 'Recently published'}
                            </small>
                          </div>
                        </article>
                      ))}

                      {!publicData?.announcements?.length && (
                        <div className="public-empty-state">
                          <span className="public-empty-icon empty-peach">
                            <Megaphone size={22} />
                          </span>
                          <div>
                            <h3>No current announcements</h3>
                            <p>
                              There are no public announcements at the moment.
                              Please check again for future updates.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </div>

              <footer className="public-footer">
                <div className="public-footer-inner">
                  <div className="public-footer-brand">
                    <span className="public-footer-mark">
                      <HeartPulse size={21} />
                    </span>
                    <span>
                      <b>CHIMS</b>
                      <small>BARANGAY LUPI</small>
                    </span>
                  </div>

                  <p>
                    Community Health Information Management System
                    <br />
                    Barangay Lupi, Tinambac, Camarines Sur
                  </p>

                  <span className="public-footer-note">
                    This portal displays public information only. Individual
                    resident and health records are restricted to authorized personnel.
                  </span>
                </div>
              </footer>
            </main>
          )}
        </>
      ) : (
        <div className="workspace">
          <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
            <div className="side-brand">
              <div className="brand-icon">
                <HeartPulse />
              </div>

              <div>
                <b>CHIMS</b>
                <small>BARANGAY LUPI</small>
              </div>

              <button
                className="mobile-close"
                onClick={() => setMobileNav(false)}
              >
                <X />
              </button>
            </div>

            <div className="side-caption">WORKSPACE</div>

            <button
              className={`side-link ${page === 'dashboard' ? 'active' : ''}`}
              onClick={() => {
                setPage('dashboard');
                setMobileNav(false);
              }}
            >
              <Home />
              Dashboard
            </button>

            <div className="side-caption">RECORD MANAGEMENT</div>

            {visible.map(([id, label, , Icon]) => (
              <button
                key={id}
                className={`side-link ${page === id ? 'active' : ''}`}
                onClick={() => {
                  setPage(id);
                  setMobileNav(false);
                  setQuery('');
                }}
              >
                <Icon />
                {label}
              </button>
            ))}

            <div className="side-bottom">
              <div className="connection">
                <span className={apiStatus === 'Connected' ? 'dot' : 'dot off'} />
                <div>
                  <b>{apiStatus}</b>
                  <small>Database connection</small>
                </div>
              </div>

              <div className="user-card">
                <div className="user-avatar">
                  {user?.full_name?.slice(0, 1) || 'U'}
                </div>

                <div>
                  <b>{user?.full_name}</b>
                  <small>
                    {isAdmin ? 'Administrator' : 'Barangay Health Worker'}
                  </small>
                </div>

                <button title="Log out" onClick={logout}>
                  <LogOut size={17} />
                </button>
              </div>
            </div>
          </aside>

          <main className="main-area">
            <header className="app-topbar">
              <button
                className="mobile-menu"
                onClick={() => setMobileNav(true)}
              >
                <Menu />
              </button>

              <div>
                <small>BARANGAY LUPI CHIMS / WORKSPACE</small>
                <b>{page === 'dashboard' ? 'Overview' : activeTitle}</b>
              </div>

              <div className="top-actions">
                <span className="role-chip">
                  <Shield size={14} />
                  {isAdmin ? 'ADMINISTRATOR' : 'BHW ACCOUNT'}
                </span>

                <button
                  className="icon-button"
                  onClick={() => load()}
                  title="Refresh"
                >
                  <RefreshCw size={18} />
                </button>
              </div>
            </header>

            <div className="page-wrap">
              {page === 'dashboard' ? (
                <>
                  <div className="page-heading">
                    <div>
                      <span className="eyebrow">COMMUNITY HEALTH MANAGEMENT</span>
                      <h1>Good day, {user?.full_name?.split(' ')[0]}.</h1>
                      <p>Here is your CHIMS workspace overview.</p>
                    </div>
                  </div>

                  <div className="welcome-banner">
                    <div>
                      <span>BARANGAY LUPI HEALTH CENTER</span>
                      <h2>
                        Organized health records.
                        <br />
                        Accessible community information.
                      </h2>
                      <p>
                        Use the modules below to manage authorized community health records.
                      </p>
                    </div>
                    <HeartPulse size={70} />
                  </div>

                  <div className="stats-grid">
                    {[
                      ['Active residents', summary?.activeResidents],
                      ['Senior citizens', summary?.seniorCitizens],
                      ['Consultations', summary?.consultations],
                      ['Upcoming programs', summary?.upcomingPrograms],
                      ['Low-stock medicines', summary?.lowStockMedicines]
                    ].map(([label, value]) => (
                      <article className="stat-card" key={label}>
                        <span>{label}</span>
                        <b>
                          {value === undefined
                            ? '—'
                            : Number(value).toLocaleString()}
                        </b>
                        <small>Live database count</small>
                      </article>
                    ))}
                  </div>

                  <div className="module-grid">
                    {visible
                      .filter(([id]) => id !== 'users')
                      .map(([id, label, desc, Icon]) => (
                        <button
                          className="module-card"
                          key={id}
                          onClick={() => setPage(id)}
                        >
                          <div className="module-icon">
                            <Icon />
                          </div>
                          <h3>{label}</h3>
                          <p>{desc}</p>
                          <ArrowRight size={17} />
                        </button>
                      ))}
                  </div>
                </>
              ) : (
                <>
                  <div className="page-heading">
                    <div>
                      <span className="eyebrow">RECORD MANAGEMENT</span>
                      <h1>{activeTitle}</h1>
                      <p>
                        View and manage authorized {activeTitle.toLowerCase()} records.
                      </p>
                    </div>

                    <div className="heading-actions">
                      {(page === 'distributions' || page === 'batches') && (
                        <button
                          className="btn btn-outline"
                          onClick={() => {
                            setFormError('');
                            setReferenceError('');

                            setModal({
                              mode: 'workflow',
                              resource: page
                            });
                          }}
                        >
                          <Plus size={16} />
                          {page === 'batches' ? 'Receive stock' : 'Record distribution'}
                        </button>
                      )}

                      {!['transactions'].includes(page) &&
                        !['batches', 'distributions'].includes(page) &&
                        (
                          <button className="btn btn-primary" onClick={startCreate}>
                            <Plus size={16} />
                            Add new
                          </button>
                        )}
                    </div>
                  </div>

                  <div className="toolbar">
                    <div className="searchbox">
                      <Search size={17} />
                      <input
                        placeholder={`Search ${activeTitle.toLowerCase()}...`}
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && load(page)}
                      />
                    </div>

                    {page === 'residents' && isAdmin && (
                      <div
                        className="resident-view-toggle"
                        role="group"
                        aria-label="Resident record status"
                      >
                        <button
                          type="button"
                          className={residentView === 'active' ? 'active' : ''}
                          aria-pressed={residentView === 'active'}
                          onClick={() => setResidentView('active')}
                        >
                          Active residents
                        </button>

                        <button
                          type="button"
                          className={residentView === 'archived' ? 'active' : ''}
                          aria-pressed={residentView === 'archived'}
                          onClick={() => setResidentView('archived')}
                        >
                          Archived residents
                        </button>
                      </div>
                    )}

                    <button
                      className="btn btn-outline"
                      onClick={() => load(page)}
                    >
                      <RefreshCw size={16} />
                      Refresh
                    </button>
                  </div>

                  {notice && (
                    <div className="success">
                      <CheckCircle2 size={17} />
                      {notice}
                      <button onClick={() => setNotice('')}>
                        <X size={15} />
                      </button>
                    </div>
                  )}

                  {error && (
                    <div className="alert">
                      <AlertCircle size={16} />
                      {error}
                      <button onClick={() => setError('')}>
                        <X size={15} />
                      </button>
                    </div>
                  )}

                  <section className="data-card">
                    <div className="data-head">
                      <div>
                        <h2>
                          {page === 'residents' && residentView === 'archived'
                            ? 'Archived residents'
                            : `${activeTitle} directory`}
                        </h2>

                        <p>
                          {rows.length} {rows.length === 1 ? 'record' : 'records'}{' '}
                          {page === 'residents'
                            ? (residentView === 'archived' ? 'archived' : 'active')
                            : 'loaded'}
                        </p>
                      </div>

                      <span className="data-tag">LIVE DATABASE</span>
                    </div>

                    {loading ? (
                      <div className="loading">Loading records…</div>
                    ) : rows.length === 0 ? (
                      <div className="empty-state">
                        <Archive size={28} />
                        <b>No records to display</b>
                        <span>
                          {page === 'residents' && residentView === 'archived'
                            ? 'Archived residents will appear here. You can restore a record when needed.'
                            : 'Records will appear here when available in the database.'}
                        </span>
                      </div>
                    ) : (
                      <div className="table-wrap">
                        <table className="records-table">
                          <thead>
                            <tr>
                              {columns.map(column => (
                                <th key={column}>{getColumnLabel(column)}</th>
                              ))}

                              {!['transactions'].includes(page) && <th>Actions</th>}
                            </tr>
                          </thead>

                          <tbody>
                            {rows.map((row, index) => (
                              <tr
                                key={row[primaryKey(page)] ?? index}
                              >
                                {columns.map(column => (
                                  <td key={column}>
                                    {formatTableValue(column, row[column])}
                                  </td>
                                ))}

                                {page !== 'transactions' && (
                                  <td>
                                    <div className="row-actions">
                                      {!['distributions', 'batches', 'transactions'].includes(page) &&
                                        !(page === 'residents' && residentView === 'archived') && (
                                          <button
                                            type="button"
                                            onClick={() => startEdit(row)}
                                            title="Edit record"
                                          >
                                            Edit
                                          </button>
                                        )}

                                      {page === 'announcements' && isAdmin && (
                                        <button
                                          className="danger-link"
                                          onClick={() => deleteAnnouncement(row)}
                                          title="Delete announcement"
                                        >
                                          Delete
                                        </button>
                                      )}

                                      {page === 'residents' && isAdmin && (
                                        residentView === 'archived' ? (
                                          <>
                                            <button
                                              type="button"
                                              className="restore-link"
                                              onClick={() => restoreResident(row)}
                                              title={`Restore ${row.full_name}`}
                                            >
                                              Restore
                                            </button>

                                            <button
                                              type="button"
                                              className="danger-link permanent-delete"
                                              onClick={() => deleteResidentForever(row)}
                                              title={`Permanently delete ${row.full_name}`}
                                            >
                                              Delete permanently
                                            </button>
                                          </>
                                        ) : (
                                          <button
                                            type="button"
                                            className="action-archive"
                                            onClick={() => archive(row)}
                                            title={`Archive ${row.full_name}`}
                                          >
                                            Archive
                                          </button>
                                        )
                                      )}
                                    </div>
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                  <p className="privacy-note">
                    <Shield size={14} />
                    Access is restricted according to your assigned account role.
                    Do not share resident or health information outside authorized personnel.
                  </p>
                </>
              )}
            </div>
          </main>
        </div>
      )}

      {modal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <div>
                <span className="eyebrow">CHIMS WORKFLOW</span>
                <h2>
                  {modal.mode === 'workflow'
                    ? modal.resource === 'batches'
                      ? 'Receive medicine stock'
                      : 'Record medicine distribution'
                    : `${modal.mode === 'edit' ? 'Edit' : 'Add'} ${modules.find(module => module[0] === modal.resource)?.[1]}`}
                </h2>
              </div>

              <button
                className="icon-button"
                onClick={() => setModal(null)}
              >
                <X />
              </button>
            </div>

            {formError && (
              <div className="alert form-alert">
                <AlertCircle size={16} />
                {formError}
              </div>
            )}

            {referenceError && (
              <div className="alert form-alert">
                <AlertCircle size={16} />
                {referenceError}
              </div>
            )}

            {modal.mode === 'workflow' ? (
              <form
                onSubmit={modal.resource === 'batches' ? stockForm : distributionForm}
                className="form-grid"
              >
                {workflowFields.map(field => {
                  const [key, label, type, required, referenceType] = field;

                  if (type === 'reference') {
                    return renderReferenceSelect(
                      key,
                      label,
                      required,
                      referenceType,
                      null
                    );
                  }

                  return (
                    <label key={key}>
                      {label}

                      <input
                        name={key}
                        type={type}
                        required={Boolean(required)}
                        min={type === 'number' ? '1' : undefined}
                        step={type === 'number' ? '1' : undefined}
                      />

                      {getFieldHint(key) && (
                        <small className="field-help">
                          {getFieldHint(key)}
                        </small>
                      )}
                    </label>
                  );
                })}

                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setModal(null)}
                  >
                    Cancel
                  </button>

                  <button
                    className="btn btn-primary"
                    disabled={referenceLoading || Boolean(referenceError)}
                  >
                    Save transaction
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={saveRecord} className="form-grid">
                {(fields[modal.resource] || [])
                  .filter(([key]) => !(
                    modal.resource === 'users' &&
                    modal.mode === 'edit' &&
                    key === 'password'
                  ))
                  .filter(([key]) => !(
                    modal.resource === 'users' &&
                    modal.mode === 'create' &&
                    key === 'is_active'
                  ))
                  .map(renderNormalField)}

                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setModal(null)}
                  >
                    Cancel
                  </button>

                  <button
                    className="btn btn-primary"
                    disabled={referenceLoading || Boolean(referenceError)}
                  >
                    Save record
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
