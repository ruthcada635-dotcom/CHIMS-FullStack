const express = require('express');
const pool = require('../db');

const router = express.Router();

router.get('/overview', async (req, res, next) => {
  try {
    const [center, programs, announcements, medicines] = await Promise.all([
      pool.query(`
        SELECT center_name, address, contact_number, operating_hours, services
        FROM health_center_info
        ORDER BY info_id DESC
        LIMIT 1
      `),
      pool.query(`
        SELECT program_id, title, description, start_date, end_date, location, status
        FROM health_program
        WHERE LOWER(status) IN ('upcoming', 'ongoing', 'published', 'active')
          AND (end_date IS NULL OR end_date >= CURRENT_DATE)
        ORDER BY start_date
        LIMIT 10
      `),
      pool.query(`
        SELECT announcement_id, title, body, publish_start, publish_end
        FROM announcement
        WHERE LOWER(status) = 'published'
          AND publish_start <= NOW()
          AND (publish_end IS NULL OR publish_end >= NOW())
        ORDER BY publish_start DESC
        LIMIT 10
      `),
      pool.query(`
        SELECT
          m.medicine_id,
          m.generic_name,
          m.brand_name,
          m.dosage_form,
          m.strength,
          CASE
            WHEN COALESCE(stock.available_quantity, 0) <= 0 THEN 'Unavailable'
            WHEN COALESCE(stock.available_quantity, 0) <= m.reorder_level THEN 'Low Stock'
            ELSE 'Available'
          END AS availability_status
        FROM medicine AS m
        LEFT JOIN (
          SELECT medicine_id, SUM(quantity_on_hand) AS available_quantity
          FROM medicine_batch
          WHERE expiry_date IS NULL OR expiry_date >= CURRENT_DATE
          GROUP BY medicine_id
        ) AS stock ON stock.medicine_id = m.medicine_id
        ORDER BY m.generic_name
      `)
    ]);

    res.json({
      center: center.rows[0] || null,
      programs: programs.rows,
      announcements: announcements.rows,
      medicines: medicines.rows,
      services: center.rows[0]?.services || ''
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
