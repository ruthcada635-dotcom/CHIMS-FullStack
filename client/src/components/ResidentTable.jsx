import React from 'react';
import { Eye, Pencil, Trash2, Users } from 'lucide-react';
export default function ResidentTable({
  residents,
  onView,
  onEdit,
  onDelete
}) {
  if (!residents.length) return <div className="empty-state"><Users size={34} /><h3>No residents found</h3><p>Try changing your search or filter, or add a resident.</p></div>;
  return <div className="table-wrap"><table>
    <thead><tr><th>Resident</th><th>Household code</th><th>Birth date</th><th>Purok</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
    <tbody>{residents.map(resident => <tr key={resident.resident_id}>
      <td><div className="resident-cell"><span className="avatar">{resident.full_name.split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase()}</span><span><strong>{resident.full_name}</strong><small>ID #{resident.resident_id}</small></span></div></td>
      <td>{resident.household_code || '—'}</td><td>{resident.birth_date ? new Date(`${resident.birth_date.slice(0, 10)}T00:00:00`).toLocaleDateString() : '—'}</td><td>{resident.purok || '—'}</td>
      <td><span className={`status ${resident.is_active ? 'active' : 'inactive'}`}>{resident.is_active ? 'Active' : 'Archived'}</span></td>
      <td><div className="row-actions"><button aria-label={`View ${resident.full_name}`} title="View" onClick={() => onView(resident)}><Eye size={17} /></button><button aria-label={`Edit ${resident.full_name}`} title="Edit" onClick={() => onEdit(resident)}><Pencil size={17} /></button><button aria-label={`Delete ${resident.full_name}`} title="Delete" className="danger-action" onClick={() => onDelete(resident)}><Trash2 size={17} /></button></div></td>
    </tr>)}</tbody>
  </table></div>;
}
