import { X } from 'lucide-react';
export default function ResidentDetails({
  resident,
  onClose
}) {
  if (!resident) return null;
  const items = [['Resident ID', resident.resident_id], ['Full name', resident.full_name], ['Household code', resident.household_code], ['Birth date', resident.birth_date?.slice(0, 10)], ['Sex', resident.sex], ['Contact number', resident.contact_number], ['Purok', resident.purok], ['Registered by', resident.registered_by_name || resident.registered_by], ['Status', resident.is_active ? 'Active' : 'Archived']];
  return <div className="modal-backdrop" role="presentation" onMouseDown={e => e.target === e.currentTarget && onClose()}><section className="modal details-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title"><div className="modal-heading"><div><span className="eyebrow">RESIDENT DETAILS</span><h2 id="detail-title">{resident.full_name}</h2><p>Complete resident record information.</p></div><button className="icon-button" onClick={onClose} aria-label="Close details"><X /></button></div><dl className="details-grid">{items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl><div className="modal-actions"><button className="button primary" onClick={onClose}>Close</button></div></section></div>;
}
