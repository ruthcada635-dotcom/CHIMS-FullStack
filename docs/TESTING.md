# CHIMS test checklist

- [ ] `/api/health` reports database status `ok`.
- [ ] Public homepage loads without login.
- [ ] Public API returns center/program/announcement information only.
- [ ] Public browser cannot access `/api/residents` or other protected resources (401).
- [ ] Admin can log in and open all modules.
- [ ] BHW can log in but cannot access admin-only modules (403).
- [ ] Resident create/edit and admin archive work.
- [ ] Senior citizen and consultation records save with valid resident/user foreign keys.
- [ ] Admin medicine catalog and stock receipt work.
- [ ] Stock receipt creates an inventory transaction.
- [ ] Distribution with insufficient stock is rejected and does not partially change inventory.
- [ ] Successful distribution reduces batch stock and creates distribution + inventory transaction.
- [ ] Prescription-required distribution records prescription verification.
- [ ] Public announcements appear only when status and publication dates permit.
- [ ] Invalid IDs, duplicate usernames, and broken foreign keys return safe errors.
- [ ] Mobile layout works at 390px.

The project has not been tested against your private Supabase database. Complete this checklist after configuring your own connection.
