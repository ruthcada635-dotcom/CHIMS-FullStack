import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
const empty = {
  registered_by: '',
  household_code: '',
  full_name: '',
  birth_date: '',
  sex: '',
  contact_number: '',
  purok: ''
};
export default function ResidentForm({
  resident,
  staff,
  onClose,
  onSave,
  saving
}) {
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  useEffect(() => {
    setValues(resident ? {
      registered_by: String(resident.registered_by || ''),
      household_code: resident.household_code || '',
      full_name: resident.full_name || '',
      birth_date: resident.birth_date ? resident.birth_date.slice(0, 10) : '',
      sex: resident.sex || '',
      contact_number: resident.contact_number || '',
      purok: resident.purok || ''
    } : {
      ...empty,
      registered_by: staff[0] ? String(staff[0].user_id) : ''
    });
    setErrors({});
  }, [resident, staff]);
  const update = (field, value) => setValues(current => ({
    ...current,
    [field]: value
  }));
  function validate() {
    const next = {};
    if (!values.full_name.trim()) next.full_name = 'Full name is required.';
    if (values.full_name.trim().length > 150) next.full_name = 'Maximum 150 characters.';
    if (!values.registered_by) next.registered_by = 'Select the staff member.';
    if (values.household_code.length > 50) next.household_code = 'Maximum 50 characters.';
    if (values.contact_number.length > 30) next.contact_number = 'Maximum 30 characters.';
    if (values.purok.length > 80) next.purok = 'Maximum 80 characters.';
    if (values.sex && !['Male', 'Female', 'Other'].includes(values.sex)) next.sex = 'Select a valid option.';
    if (values.birth_date && values.birth_date > new Date().toISOString().slice(0, 10)) next.birth_date = 'Birth date cannot be in the future.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }
  async function submit(event) {
    event.preventDefault();
    if (!validate()) return;
    await onSave({
      ...values,
      registered_by: Number(values.registered_by),
      household_code: values.household_code.trim(),
      full_name: values.full_name.trim(),
      contact_number: values.contact_number.trim(),
      purok: values.purok.trim(),
      birth_date: values.birth_date || null,
      sex: values.sex || null
    });
  }
  const field = (name, label, control, required = false) => <div className="form-field"><label htmlFor={name}>{label}{required && <span aria-hidden="true"> *</span>}</label>{control}{errors[name] && <small className="field-error">{errors[name]}</small>}</div>;
  return <div className="modal-backdrop" role="presentation" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <section className="modal form-modal" role="dialog" aria-modal="true" aria-labelledby="form-title">
      <div className="modal-heading"><div><span className="eyebrow">RESIDENT RECORD</span><h2 id="form-title">{resident ? 'Edit resident' : 'Add new resident'}</h2><p>Enter the resident information below.</p></div><button className="icon-button" onClick={onClose} aria-label="Close form"><X /></button></div>
      <form onSubmit={submit} noValidate><div className="form-grid">
        {field('full_name', 'Full name', <input id="full_name" value={values.full_name} maxLength="150" onChange={e => update('full_name', e.target.value)} placeholder="Enter complete name" required />, true)}
        {field('registered_by', 'Registered by', <select id="registered_by" value={values.registered_by} onChange={e => update('registered_by', e.target.value)}><option value="">Select staff member</option>{staff.map(person => <option key={person.user_id} value={person.user_id}>{person.full_name}</option>)}</select>, true)}
        {field('household_code', 'Household code', <input id="household_code" value={values.household_code} maxLength="50" onChange={e => update('household_code', e.target.value)} placeholder="e.g. HH-016" />)}
        {field('birth_date', 'Birth date', <input id="birth_date" type="date" max={new Date().toISOString().slice(0, 10)} value={values.birth_date} onChange={e => update('birth_date', e.target.value)} />)}
        {field('sex', 'Sex', <select id="sex" value={values.sex} onChange={e => update('sex', e.target.value)}><option value="">Select option</option><option>Female</option><option>Male</option><option>Other</option></select>)}
        {field('contact_number', 'Contact number', <input id="contact_number" value={values.contact_number} maxLength="30" onChange={e => update('contact_number', e.target.value)} placeholder="Enter contact number" />)}
        {field('purok', 'Purok', <input id="purok" value={values.purok} maxLength="80" onChange={e => update('purok', e.target.value)} placeholder="e.g. Purok 1" />)}
      </div><div className="form-note">Fields marked with * are required.</div><div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" disabled={saving}>{saving ? 'Saving...' : resident ? 'Save changes' : 'Add resident'}</button></div></form>
    </section>
  </div>;
}
