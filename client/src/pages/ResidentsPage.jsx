
import React, { useState, useEffect, useCallback } from 'react';
import {
  HeartPulse, Users, Activity, Plus, ShieldCheck,
  LayoutDashboard, ClipboardList, Bell, CircleHelp
} from 'lucide-react';

import { residentApi } from '../api';
import ResidentTable from '../components/ResidentTable';
import SearchFilters from '../components/SearchFilters';
import ResidentForm from '../components/ResidentForm';
import ResidentDetails from '../components/ResidentDetails';
import { LoadingState, ErrorState, SuccessMessage } from '../components/Feedback';

export default function ResidentsPage() {
  const [residents, setResidents] = useState([]);
  const [staff, setStaff] = useState([]);

  const [search, setSearch] = useState('');
  const [purok, setPurok] = useState('all');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formResident, setFormResident] = useState(undefined);
  const [selectedResident, setSelectedResident] = useState(null);

  // Load residents from the database
  const loadResidents = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await residentApi.list({ q: search, purok });
      setResidents(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, purok]);

  useEffect(() => {
    loadResidents();
  }, [loadResidents]);

  // Load staff names for the resident form
  useEffect(() => {
    residentApi.staff()
      .then(setStaff)
      .catch(err => setError(err.message));
  }, []);

  // Count active residents
  const activeCount = residents.filter(r => r.is_active).length;

  const puroks = [
    ...new Set(residents.map(r => r.purok).filter(Boolean))
  ].sort();

  // Add or update resident
  async function saveResident(values) {
    setSaving(true);
    setError('');

    try {
      if (formResident) {
        await residentApi.update(formResident.resident_id, values);
        setSuccess('Resident information updated.');
      } else {
        await residentApi.create(values);
        setSuccess('Resident added successfully.');
      }

      setFormResident(undefined);
      await loadResidents();
    } catch (err) {
      alert([err.message, ...(err.errors || [])].join('\n'));
    } finally {
      setSaving(false);
    }
  }

  // Get complete resident details
  async function viewResident(resident) {
    try {
      const data = await residentApi.get(resident.resident_id);
      setSelectedResident(data);
    } catch (err) {
      alert(err.message);
    }
  }

  // Archive resident without deleting health records
  async function deleteResident(resident) {
    const confirmDelete = window.confirm(
      `Are you sure you want to archive ${resident.full_name}?`
    );

    if (!confirmDelete) return;

    try {
      await residentApi.remove(resident.resident_id);
      setSuccess('Resident archived successfully.');
      await loadResidents();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app-shell">

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <HeartPulse size={25} />
          </div>
          <div>
            <strong>CHIMS</strong>
            <small>BARANGAY LUPI</small>
          </div>
        </div>

        <div className="nav-label">MAIN MENU</div>

        <nav>
          <a href="#dashboard" className="nav-link">
            <LayoutDashboard size={18} />
            Dashboard
          </a>

          <a href="#residents" className="nav-link active">
            <Users size={18} />
            Residents
            <span className="nav-count">{residents.length}</span>
          </a>

          <a href="#health" className="nav-link muted">
            <Activity size={18} />
            Health records
          </a>

          <a href="#programs" className="nav-link muted">
            <ClipboardList size={18} />
            Programs
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <CircleHelp size={20} />
            <strong>Need assistance?</strong>
            <p>Contact your system administrator for help.</p>
          </div>

          <div className="profile">
            <div className="profile-avatar">BH</div>
            <div>
              <strong>Health Personnel</strong>
              <small>System user</small>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">

        <header className="topbar">
          <div className="breadcrumb">
            Workspace / <strong>Residents</strong>
          </div>

          <div className="topbar-actions">
            <span className="secure-label">
              <ShieldCheck size={15} />
              Community Health System
            </span>
            <Bell size={19} />
          </div>
        </header>

        <section className="page-content">

          {/* Page heading */}
          <div className="welcome-row">
            <div>
              <span className="eyebrow">
                COMMUNITY HEALTH INFORMATION MANAGEMENT
              </span>
              <h1>Residents</h1>
              <p>Manage registered Barangay Lupi residents.</p>
            </div>

            <button
              className="button primary add-button"
              onClick={() => setFormResident(null)}
            >
              <Plus size={18} />
              Add resident
            </button>
          </div>

          {/* Summary cards */}
          <div className="summary-grid">

            <article className="summary-card">
              <div className="summary-icon blue">
                <Users size={20} />
              </div>
              <div>
                <span>Active residents</span>
                <strong>{loading ? '—' : activeCount}</strong>
                <small>Currently registered</small>
              </div>
            </article>

            <article className="summary-card">
              <div className="summary-icon yellow">
                <Activity size={20} />
              </div>
              <div>
                <span>Puroks represented</span>
                <strong>{puroks.length}</strong>
                <small>Based on loaded records</small>
              </div>
            </article>

            <article className="summary-card">
              <div className="summary-icon green">
                <ShieldCheck size={20} />
              </div>
              <div>
                <span>Database status</span>
                <strong className="status-text">
                  {error ? 'Check connection' : 'Connected'}
                </strong>
                <small>PostgreSQL database</small>
              </div>
            </article>

          </div>

          {/* Resident directory */}
          <section className="content-card">

            <div className="section-heading">
              <div>
                <h2>Resident directory</h2>
                <p>View, search, and manage resident information.</p>
              </div>

              <span className="record-count">
                {residents.length} records
              </span>
            </div>

            <SearchFilters
              search={search}
              setSearch={setSearch}
              purok={purok}
              setPurok={setPurok}
              puroks={puroks}
            />

            <SuccessMessage>{success}</SuccessMessage>

            {loading ? (
              <LoadingState />
            ) : error ? (
              <ErrorState
                message={error}
                onRetry={loadResidents}
              />
            ) : (
              <ResidentTable
                residents={residents}
                onView={viewResident}
                onEdit={setFormResident}
                onDelete={deleteResident}
              />
            )}

          </section>

          <footer className="footer">
            Barangay Lupi CHIMS • Community Health Information Management System
          </footer>

        </section>
      </main>

      {/* Add and edit form */}
      {formResident !== undefined && (
        <ResidentForm
          resident={formResident}
          staff={staff}
          onClose={() => setFormResident(undefined)}
          onSave={saveResident}
          saving={saving}
        />
      )}

      {/* Resident details */}
      {selectedResident && (
        <ResidentDetails
          resident={selectedResident}
          onClose={() => setSelectedResident(null)}
        />
      )}

    </div>
  );
}
