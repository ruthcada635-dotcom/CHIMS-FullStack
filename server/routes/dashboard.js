const express = require('express');
const pool = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/summary', async (req, res, next) => {
  try {
    const [residents, seniors, consultations, programs, lowStock] = await Promise.all([
      pool.query(`
        SELECT COUNT(*)::INTEGER AS count
        FROM resident
        WHERE is_active = TRUE
      `),
      pool.query(`
        SELECT COUNT(*)::INTEGER AS count
        FROM senior_citizen
        JOIN resident USING (resident_id)
        WHERE resident.is_active = TRUE
      `),
      pool.query(`
        SELECT COUNT(*)::INTEGER AS count
        FROM health_consultation
      `),
      pool.query(`
        SELECT COUNT(*)::INTEGER AS count
        FROM health_program
        WHERE start_date >= CURRENT_DATE
          AND LOWER(status) IN ('upcoming', 'ongoing', 'active')
      `),
      pool.query(`
        SELECT COUNT(*)::INTEGER AS count
        FROM medicine AS m
        LEFT JOIN (
          SELECT medicine_id, SUM(quantity_on_hand) AS available_quantity
          FROM medicine_batch
          WHERE expiry_date IS NULL OR expiry_date >= CURRENT_DATE
          GROUP BY medicine_id
        ) AS stock ON stock.medicine_id = m.medicine_id
        WHERE COALESCE(stock.available_quantity, 0) <= m.reorder_level
      `)
    ]);

    res.json({
      activeResidents: residents.rows[0].count,
      seniorCitizens: seniors.rows[0].count,
      consultations: consultations.rows[0].count,
      upcomingPrograms: programs.rows[0].count,
      lowStockMedicines: lowStock.rows[0].count
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
