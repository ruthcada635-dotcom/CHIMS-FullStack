
const express = require('express');
const pool = require('../db');
const resources = require('../config/resources');
const {
  authenticate,
  allowRoles
} = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

const validId = value =>
  /^\d+$/.test(String(value)) &&
  Number(value) > 0 &&
  Number.isSafeInteger(Number(value));

function validateResident(body) {
  const fullName = String(body.full_name || '').trim();
  const purok = String(body.purok || '').trim();
  const birthDate = String(body.birth_date || '');
  const today = new Date().toISOString().slice(0, 10);

  if (!fullName) return 'Full name is required.';
  if (!birthDate) return 'Birth date is required.';

  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    return 'Enter a valid birth date.';
  }

  const parsedDate = new Date(`${birthDate}T00:00:00.000Z`);

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== birthDate
  ) {
    return 'Enter a valid birth date.';
  }

  if (birthDate > today) {
    return 'Birth date cannot be in the future.';
  }

  if (!['Male', 'Female', 'Other'].includes(body.sex)) {
    return 'Please select a valid sex.';
  }

  if (!purok) return 'Purok is required.';

  return null;
}

// GET all records in a module.
router.get('/:name', async (req, res, next) => {
  try {
    const cfg = resources[req.params.name];

    if (!cfg) {
      return res.status(404).json({
        error: 'Module not found.'
      });
    }

    if (!cfg.roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'You do not have permission to view this module.'
      });
    }

    const q = String(req.query.q || '').trim().slice(0, 100);

    let sql = `SELECT * FROM ${cfg.table}`;
    const params = [];

    if (req.params.name === 'residents') {
      const status = String(req.query.status || 'active');

      if (!['active', 'archived'].includes(status)) {
        return res.status(400).json({
          error: 'Invalid resident status filter.'
        });
      }

      if (status === 'archived' && req.user.role !== 'admin') {
        return res.status(403).json({
          error: 'Only administrators can view archived residents.'
        });
      }

      sql += status === 'archived'
        ? ' WHERE is_active=FALSE'
        : ' WHERE is_active=TRUE';
    }

    if (req.params.name === 'users') {
      sql = 'SELECT user_id,full_name,username,role,is_active FROM app_user';
    }

    if (q && cfg.searchable.length) {
      const clauses = cfg.searchable.map(
        c => `${c}::text ILIKE $1`
      );

      sql += (sql.includes(' WHERE ') ? ' AND ' : ' WHERE ') +
        `(${clauses.join(' OR ')})`;

      params.push(`%${q}%`);
    }

    sql += ` ORDER BY ${cfg.key} DESC LIMIT 500`;

    const result = await pool.query(sql, params);

    res.json(result.rows);
  } catch (e) {
    next(e);
  }
});

// GET one record.
router.get('/:name/:id', async (req, res, next) => {
  try {
    const cfg = resources[req.params.name];

    if (!cfg) {
      return res.status(404).json({
        error: 'Module not found.'
      });
    }

    if (!cfg.roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Permission denied.'
      });
    }

    if (!validId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid record ID.'
      });
    }

    const r = await pool.query(
      `SELECT * FROM ${cfg.table} WHERE ${cfg.key}=$1`,
      [req.params.id]
    );

    if (!r.rowCount) {
      return res.status(404).json({
        error: 'Record not found.'
      });
    }

    if (req.params.name === 'users') {
      delete r.rows[0].password_hash;
    }

    res.json(r.rows[0]);
  } catch (e) {
    next(e);
  }
});

// Restore an archived resident.
router.post('/:name/:id/restore', allowRoles('admin'), async (req, res, next) => {
  try {
    if (req.params.name !== 'residents') {
      return res.status(404).json({
        error: 'Restore is only available for resident records.'
      });
    }

    if (!validId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid resident ID.'
      });
    }

    const result = await pool.query(
      `UPDATE resident
       SET is_active=TRUE
       WHERE resident_id=$1
       RETURNING resident_id,full_name,is_active`,
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        error: 'Resident not found.'
      });
    }

    res.json(result.rows[0]);
  } catch (e) {
    next(e);
  }
});


// PERMANENTLY DELETE an archived resident.
// Only administrators can use this route.
router.delete(
  '/residents/:id/permanent',
  allowRoles('admin'),
  async (req, res, next) => {
    try {
      if (!validId(req.params.id)) {
        return res.status(400).json({
          error: 'Invalid resident ID.'
        });
      }

      const result = await pool.query(
        `DELETE FROM resident
         WHERE resident_id=$1
         AND is_active=FALSE
         RETURNING resident_id`,
        [req.params.id]
      );

      if (!result.rowCount) {
        return res.status(404).json({
          error: 'Archived resident not found.'
        });
      }

      return res.status(204).end();
    } catch (e) {
      // Protect linked health records through foreign key restrictions.
      if (e.code === '23503') {
        return res.status(409).json({
          error: 'This resident has linked health records and cannot be permanently deleted.'
        });
      }

      next(e);
    }
  }
);


// CREATE a record.
router.post('/:name', async (req, res, next) => {
  try {
    const cfg = resources[req.params.name];

    if (!cfg) {
      return res.status(404).json({
        error: 'Module not found.'
      });
    }

    if (!cfg.roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Permission denied.'
      });
    }

    if (cfg.writeRoles && !cfg.writeRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'This module is read-only for your role.'
      });
    }

    if (
      cfg.readOnly ||
      cfg.workflowOnly ||
      req.params.name === 'users'
    ) {
      return res.status(405).json({
        error: 'Use the dedicated action for this module.'
      });
    }

    const body = { ...req.body };

    if (req.params.name === 'residents') {
      const validationError = validateResident(body);

      if (validationError) {
        return res.status(400).json({
          error: validationError
        });
      }

      body.full_name = body.full_name.trim();
      body.purok = body.purok.trim();
    }

    if (
      [
        'residents',
        'consultations',
        'distributions',
        'programs',
        'announcements',
        'center',
        'verifications'
      ].includes(req.params.name)
    ) {
      body[{
        residents: 'registered_by',
        consultations: 'recorded_by',
        distributions: 'recorded_by',
        programs: 'created_by',
        announcements: 'created_by',
        center: 'updated_by',
        verifications: 'checked_by'
      }[req.params.name]] = req.user.user_id;
    }

    if (
      req.params.name === 'residents' &&
      !Object.prototype.hasOwnProperty.call(body, 'is_active')
    ) {
      body.is_active = true;
    }

    const fields = cfg.fields.filter(
      f => Object.prototype.hasOwnProperty.call(body, f)
    );

    if (!fields.length) {
      return res.status(400).json({
        error: 'Provide at least one field.'
      });
    }

    if (
      req.params.name === 'residents' &&
      !String(body.full_name || '').trim()
    ) {
      return res.status(400).json({
        error: 'Resident name is required.'
      });
    }

    if (
      req.params.name === 'programs' &&
      !String(body.title || '').trim()
    ) {
      return res.status(400).json({
        error: 'Program title is required.'
      });
    }

    if (
      req.params.name === 'announcements' &&
      (
        !String(body.title || '').trim() ||
        !String(body.body || '').trim()
      )
    ) {
      return res.status(400).json({
        error: 'Announcement title and body are required.'
      });
    }

    const values = fields.map(f => body[f]);
    const cols = fields.join(',');
    const marks = fields.map((_, i) => `$${i + 1}`).join(',');

    const result = await pool.query(
      `INSERT INTO ${cfg.table} (${cols})
       VALUES (${marks})
       RETURNING *`,
      values
    );

    res.status(201).json(result.rows[0]);
  } catch (e) {
    next(e);
  }
});

// UPDATE a record.
router.put('/:name/:id', async (req, res, next) => {
  try {
    const cfg = resources[req.params.name];

    if (!cfg) {
      return res.status(404).json({
        error: 'Module not found.'
      });
    }

    if (!cfg.roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Permission denied.'
      });
    }

    if (cfg.writeRoles && !cfg.writeRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'This module is read-only for your role.'
      });
    }

    if (
      cfg.readOnly ||
      cfg.workflowOnly ||
      req.params.name === 'transactions'
    ) {
      return res.status(405).json({
        error: 'This record is managed through its workflow and cannot be edited here.'
      });
    }

    if (!validId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid record ID.'
      });
    }

    if (req.params.name === 'residents') {
      const validationError = validateResident(req.body);

      if (validationError) {
        return res.status(400).json({
          error: validationError
        });
      }

      req.body.full_name = req.body.full_name.trim();
      req.body.purok = req.body.purok.trim();
    }

    const fields = cfg.fields.filter(
      f =>
        Object.prototype.hasOwnProperty.call(req.body, f) &&
        ![
          'registered_by',
          'recorded_by',
          'created_by',
          'updated_by',
          'checked_by',
          'resident_id'
        ].includes(f)
    );

    if (!fields.length) {
      return res.status(400).json({
        error: 'No editable fields supplied.'
      });
    }

    const values = fields.map(f => req.body[f]);
    const sets = fields.map((f, i) => `${f}=$${i + 1}`).join(',');

    values.push(req.params.id);

    const result = await pool.query(
      `UPDATE ${cfg.table}
       SET ${sets}
       WHERE ${cfg.key}=$${values.length}
       RETURNING *`,
      values
    );

    if (!result.rowCount) {
      return res.status(404).json({
        error: 'Record not found.'
      });
    }

    res.json(result.rows[0]);
  } catch (e) {
    next(e);
  }
});

// ARCHIVE residents or delete announcements.
router.delete('/:name/:id', async (req, res, next) => {
  try {
    const cfg = resources[req.params.name];

    if (!cfg) {
      return res.status(404).json({
        error: 'Module not found.'
      });
    }

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Only administrators can archive records.'
      });
    }

    if (!validId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid record ID.'
      });
    }

    if (req.params.name === 'residents') {
      const r = await pool.query(
        `UPDATE resident
         SET is_active=FALSE
         WHERE resident_id=$1
         RETURNING resident_id`,
        [req.params.id]
      );

      if (!r.rowCount) {
        return res.status(404).json({
          error: 'Resident not found.'
        });
      }

      return res.status(204).end();
    }

    if (req.params.name === 'announcements') {
      const r = await pool.query(
        `DELETE FROM announcement
         WHERE announcement_id=$1
         RETURNING announcement_id`,
        [req.params.id]
      );

      if (!r.rowCount) {
        return res.status(404).json({
          error: 'Announcement not found.'
        });
      }

      return res.status(204).end();
    }

    return res.status(405).json({
      error: 'This record cannot be permanently deleted. Update its status when applicable.'
    });
  } catch (e) {
    next(e);
  }
});

// Create a staff account.
router.post('/users/create', allowRoles('admin'), async (req, res, next) => {
  try {
    const {
      full_name,
      username,
      password,
      role = 'staff'
    } = req.body;

    if (
      !String(full_name || '').trim() ||
      !String(username || '').trim() ||
      String(password || '').length < 8
    ) {
      return res.status(400).json({
        error: 'Enter a name, username, and password with at least 8 characters.'
      });
    }

    if (!['staff', 'admin'].includes(role)) {
      return res.status(400).json({
        error: 'Invalid role.'
      });
    }

    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash(password, 12);

    const r = await pool.query(
      `INSERT INTO app_user(full_name,username,password_hash,role)
       VALUES($1,$2,$3,$4)
       RETURNING user_id,full_name,username,role,is_active`,
      [full_name.trim(), username.trim(), hash, role]
    );

    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.code === '23505') {
      return res.status(409).json({
        error: 'That username is already in use.'
      });
    }

    next(e);
  }
});

// Receive stock and create its audit record.
router.post('/inventory/stock-in', allowRoles('admin', 'staff'), async (req, res, next) => {
  const client = await pool.connect();

  try {
    const {
      medicine_id,
      batch_code,
      expiry_date,
      quantity,
      note
    } = req.body;

    const qty = Number(quantity);

    if (!Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({
        error: 'Quantity must be a positive whole number.'
      });
    }

    await client.query('BEGIN');

    const b = await client.query(
      `INSERT INTO medicine_batch
       (medicine_id,batch_code,expiry_date,quantity_on_hand)
       VALUES($1,$2,$3,$4)
       RETURNING *`,
      [medicine_id, batch_code, expiry_date || null, qty]
    );

    await client.query(
      `INSERT INTO inventory_transaction
       (batch_id,recorded_by,transaction_type,quantity,note)
       VALUES($1,$2,'Stock In',$3,$4)`,
      [
        b.rows[0].batch_id,
        req.user.user_id,
        qty,
        note || 'Stock received'
      ]
    );

    await client.query('COMMIT');

    res.status(201).json(b.rows[0]);
  } catch (e) {
    await client.query('ROLLBACK');
    next(e);
  } finally {
    client.release();
  }
});

// Distribute medicine and update stock.
router.post('/inventory/distribute', allowRoles('admin', 'staff'), async (req, res, next) => {
  const client = await pool.connect();

  try {
    const {
      resident_id,
      batch_id,
      quantity,
      reference_code
    } = req.body;

    const qty = Number(quantity);

    if (!Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({
        error: 'Quantity must be a positive whole number.'
      });
    }

    await client.query('BEGIN');

    const b = await client.query(
      `SELECT mb.*,m.requires_prescription
       FROM medicine_batch mb
       JOIN medicine m USING(medicine_id)
       WHERE batch_id=$1
       FOR UPDATE`,
      [batch_id]
    );

    if (!b.rowCount) {
      throw Object.assign(new Error('Medicine batch not found.'), {
        status: 404
      });
    }

    if (b.rows[0].quantity_on_hand < qty) {
      throw Object.assign(new Error('Not enough stock in this batch.'), {
        status: 400
      });
    }

    if (
      b.rows[0].requires_prescription &&
      !String(reference_code || '').trim()
    ) {
      throw Object.assign(
        new Error('This medicine requires a prescription reference before distribution.'),
        { status: 400 }
      );
    }

    const r = await client.query(
      `INSERT INTO medicine_distribution
       (resident_id,batch_id,recorded_by,quantity)
       VALUES($1,$2,$3,$4)
       RETURNING *`,
      [resident_id, batch_id, req.user.user_id, qty]
    );

    await client.query(
      `UPDATE medicine_batch
       SET quantity_on_hand=quantity_on_hand-$1
       WHERE batch_id=$2`,
      [qty, batch_id]
    );

    await client.query(
      `INSERT INTO inventory_transaction
       (batch_id,recorded_by,distribution_id,transaction_type,quantity,note)
       VALUES($1,$2,$3,'Stock Out',$4,$5)`,
      [
        batch_id,
        req.user.user_id,
        r.rows[0].distribution_id,
        qty,
        'Medicine distributed'
      ]
    );

    if (b.rows[0].requires_prescription) {
      await client.query(
        `INSERT INTO prescription_verification
         (distribution_id,checked_by,prescription_checked,reference_code)
         VALUES($1,$2,$3,$4)`,
        [
          r.rows[0].distribution_id,
          req.user.user_id,
          Boolean(reference_code),
          reference_code || null
        ]
      );
    }

    await client.query('COMMIT');

    res.status(201).json(r.rows[0]);
  } catch (e) {
    await client.query('ROLLBACK');
    next(e);
  } finally {
    client.release();
  }
});

module.exports = router;
