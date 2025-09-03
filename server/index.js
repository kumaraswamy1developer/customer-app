const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const Joi = require('joi');

const { run, get, all } = require('./db');
const logger = require('./logger');
const errorHandler = require('./errorHandler');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// ---------- Validation Schemas ----------
const customerSchema = Joi.object({
  first_name: Joi.string().trim().min(2).max(50).required(),
  last_name: Joi.string().trim().min(2).max(50).required(),
  phone: Joi.string().trim().pattern(/^[0-9]{10}$/).required(),
  email: Joi.string().email({ tlds: { allow: false } }).allow(null, ''),
  account_type: Joi.string().valid('regular', 'premium', 'business').default('regular')
});
const customerUpdateSchema = customerSchema.fork(
  ['first_name','last_name','phone','email','account_type'],
  (f)=>f.optional()
);

const addressSchema = Joi.object({
  line1: Joi.string().trim().min(3).max(100).required(),
  line2: Joi.string().allow('', null),
  city: Joi.string().trim().min(2).max(50).required(),
  state: Joi.string().trim().min(2).max(50).required(),
  pincode: Joi.string().trim().pattern(/^[1-9][0-9]{5}$/).required(),
  country: Joi.string().trim().default('India'),
  type: Joi.string().valid('shipping','billing','other').default('shipping'),
  is_active: Joi.boolean().default(true)
});
const addressUpdateSchema = addressSchema.fork(
  ['line1','line2','city','state','pincode','country','type','is_active'],
  (f)=>f.optional()
);

// ---------- Helpers ----------
async function paginateAndSort(queryBase, params, { page=1, limit=10, sortBy='created_at', sortOrder='DESC' }) {
  const allowedSort = ['created_at','first_name','last_name','phone','city','state','pincode'];
  if (!allowedSort.includes(sortBy)) sortBy = 'created_at';
  sortOrder = (''+sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const offset = (page-1) * limit;
  const sql = `${queryBase} ORDER BY ${sortBy} ${sortOrder} LIMIT ? OFFSET ?`;
  const rows = await all(sql, [...params, limit, offset]);

  const countSql = `SELECT COUNT(*) as cnt FROM (${queryBase}) AS sub`;
  const totalRow = await get(countSql, params);
  const total = totalRow ? totalRow.cnt : 0;

  const totalPages = Math.max(1, Math.ceil(total/limit));
  return { rows, meta: { page, limit, total, totalPages, sortBy, sortOrder } };
}

// ---------- Routes ----------
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.get('/api/customers', async (req, res, next) => {
  try {
    const {
      page = 1, limit = 10, sortBy = 'created_at', sortOrder = 'DESC',
      search = '', city = '', state = '', pincode = '', onlyOneAddress
    } = req.query;

    let base = `
      SELECT c.*, 
        (SELECT COUNT(*) FROM addresses a WHERE a.customer_id=c.id) as address_count
      FROM customers c WHERE 1=1
    `;
    const params = [];

    if (search) {
      base += ` AND (c.first_name LIKE ? OR c.last_name LIKE ? OR c.phone LIKE ? OR IFNULL(c.email,'') LIKE ?)`;
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }
    if (city) { base += ` AND EXISTS (SELECT 1 FROM addresses a WHERE a.customer_id=c.id AND a.city LIKE ?)`; params.push(`%${city}%`); }
    if (state) { base += ` AND EXISTS (SELECT 1 FROM addresses a WHERE a.customer_id=c.id AND a.state LIKE ?)`; params.push(`%${state}%`); }
    if (pincode) { base += ` AND EXISTS (SELECT 1 FROM addresses a WHERE a.customer_id=c.id AND a.pincode LIKE ?)`; params.push(`%${pincode}%`); }
    if (typeof onlyOneAddress !== 'undefined' && onlyOneAddress !== '') {
      base += ` AND c.only_one_address = ?`;
      params.push(onlyOneAddress == '1' ? 1 : 0);
    }

    const { rows, meta } = await paginateAndSort(base, params, {
      page: Number(page), limit: Number(limit), sortBy, sortOrder
    });
    res.json({ data: rows, pagination: meta });
  } catch (err) { next(err); }
});

app.post('/api/customers', async (req, res, next) => {
  try {
    const { value, error } = customerSchema.validate(req.body, { abortEarly: false });
    if (error) { error.status = 422; return next(error); }

    const phoneExists = await get(`SELECT id FROM customers WHERE phone=?`, [value.phone]);
    if (phoneExists) return res.status(409).json({ error: { message: 'Phone already exists' }});
    if (value.email) {
      const emailExists = await get(`SELECT id FROM customers WHERE email=?`, [value.email]);
      if (emailExists) return res.status(409).json({ error: { message: 'Email already exists' }});
    }

    const info = await run(`
      INSERT INTO customers (first_name,last_name,phone,email,account_type)
      VALUES (?,?,?,?,?)
    `, [value.first_name, value.last_name, value.phone, value.email || null, value.account_type || 'regular']);
    const created = await get(`SELECT * FROM customers WHERE id=?`, [info.lastID]);
    res.status(201).json({ data: created, message: 'Customer created successfully' });
  } catch (err) { next(err); }
});

app.get('/api/customers/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const customer = await get(`SELECT * FROM customers WHERE id=?`, [id]);
    if (!customer) return res.status(404).json({ error: { message: 'Customer not found' } });

    const addresses = await all(`SELECT * FROM addresses WHERE customer_id=? ORDER BY created_at DESC`, [id]);
    res.json({ data: { customer, addresses } });
  } catch (err) { next(err); }
});

app.put('/api/customers/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const exists = await get(`SELECT * FROM customers WHERE id=?`, [id]);
    if (!exists) return res.status(404).json({ error: { message: 'Customer not found' } });

    const { value, error } = customerUpdateSchema.validate(req.body, { abortEarly: false });
    if (error) { error.status = 422; return next(error); }

    if (value.phone) {
      const phoneExists = await get(`SELECT id FROM customers WHERE phone=? AND id<>?`, [value.phone, id]);
      if (phoneExists) return res.status(409).json({ error: { message: 'Phone already exists' }});
    }
    if (value.email) {
      const emailExists = await get(`SELECT id FROM customers WHERE email=? AND id<>?`, [value.email, id]);
      if (emailExists) return res.status(409).json({ error: { message: 'Email already exists' }});
    }

    const fields = [];
    const params = [];
    for (const k of ['first_name','last_name','phone','email','account_type']) {
      if (typeof value[k] !== 'undefined') { fields.push(`${k}=?`); params.push(value[k]); }
    }
    if (fields.length > 0) {
      await run(`UPDATE customers SET ${fields.join(', ')} WHERE id=?`, [...params, id]);
    }
    const updated = await get(`SELECT * FROM customers WHERE id=?`, [id]);
    res.json({ data: updated, message: 'Customer updated successfully' });
  } catch (err) { next(err); }
});

// ---- Addresses ----
app.get('/api/customers/:id/addresses', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const sortBy = ['created_at','city','state','pincode','type'].includes(req.query.sortBy) ? req.query.sortBy : 'created_at';
    const sortOrder = String(req.query.sortOrder || 'DESC').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const rows = await all(`SELECT * FROM addresses WHERE customer_id=? ORDER BY ${sortBy} ${sortOrder}`, [id]);
    res.json({ data: rows });
  } catch (err) { next(err); }
});

app.post('/api/customers/:id/addresses', async (req, res, next) => {
  try {
    const customer_id = Number(req.params.id);
    const exists = await get(`SELECT id FROM customers WHERE id=?`, [customer_id]);
    if (!exists) return res.status(404).json({ error: { message: 'Customer not found' } });

    const { value, error } = addressSchema.validate(req.body, { abortEarly: false });
    if (error) { error.status = 422; return next(error); }

    const info = await run(`
      INSERT INTO addresses (customer_id,line1,line2,city,state,pincode,country,type,is_active)
      VALUES (?,?,?,?,?,?,?,?,?)
    `, [customer_id, value.line1, value.line2 || null, value.city, value.state, value.pincode, value.country || 'India', value.type || 'shipping', value.is_active ? 1 : 0]);
    const created = await get(`SELECT * FROM addresses WHERE id=?`, [info.lastID]);
    res.status(201).json({ data: created, message: 'Address created successfully' });
  } catch (err) { next(err); }
});

app.put('/api/addresses/:addressId', async (req, res, next) => {
  try {
    const id = Number(req.params.addressId);
    const exists = await get(`SELECT * FROM addresses WHERE id=?`, [id]);
    if (!exists) return res.status(404).json({ error: { message: 'Address not found' } });

    const { value, error } = addressUpdateSchema.validate(req.body, { abortEarly: false });
    if (error) { error.status = 422; return next(error); }

    const fields = [];
    const params = [];
    for (const k of ['line1','line2','city','state','pincode','country','type','is_active']) {
      if (typeof value[k] !== 'undefined') {
        if (k === 'is_active') { fields.push(`${k}=?`); params.push(value[k] ? 1 : 0); }
        else { fields.push(`${k}=?`); params.push(value[k]); }
      }
    }
    if (fields.length > 0) {
      await run(`UPDATE addresses SET ${fields.join(', ')} WHERE id=?`, [...params, id]);
    }
    const updated = await get(`SELECT * FROM addresses WHERE id=?`, [id]);
    res.json({ data: updated, message: 'Address updated successfully' });
  } catch (err) { next(err); }
});

app.delete('/api/addresses/:addressId', async (req, res, next) => {
  try {
    const id = Number(req.params.addressId);
    const exists = await get(`SELECT * FROM addresses WHERE id=?`, [id]);
    if (!exists) return res.status(404).json({ error: { message: 'Address not found' } });

    await run(`DELETE FROM addresses WHERE id=?`, [id]);
    res.json({ message: 'Address deleted successfully' });
  } catch (err) { next(err); }
});

app.get('/api/addresses/multiple', async (req, res, next) => {
  try {
    const min = Number(req.query.min || 2);
    const rows = await all(`
      SELECT c.id as customer_id, c.first_name, c.last_name, COUNT(a.id) as address_count
      FROM customers c
      JOIN addresses a ON a.customer_id=c.id
      GROUP BY c.id
      HAVING COUNT(a.id) >= ?
      ORDER BY address_count DESC
    `, [min]);
    res.json({ data: rows });
  } catch (err) { next(err); }
});

app.post('/api/customers/:id/mark-only-one-address', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const exists = await get(`SELECT * FROM customers WHERE id=?`, [id]);
    if (!exists) return res.status(404).json({ error: { message: 'Customer not found' } });
    const countRow = await get(`SELECT COUNT(*) as cnt FROM addresses WHERE customer_id=?`, [id]);
    const count = countRow ? countRow.cnt : 0;

    const value = (count === 1) ? 1 : 0;
    await run(`UPDATE customers SET only_one_address=? WHERE id=?`, [value, id]);
    const updated = await get(`SELECT * FROM customers WHERE id=?`, [id]);
    if (value === 0) {
      return res.status(422).json({ data: updated, message: 'Flag invalidated because customer does not have exactly one address.' });
    }
    res.json({ data: updated, message: 'Flag set: Only One Address' });
  } catch (err) { next(err); }
});

app.get('/api/search', async (req, res, next) => {
  try {
    const { city = '', state = '', pincode = '' } = req.query;
    let sql = `
      SELECT DISTINCT c.id, c.first_name, c.last_name, c.phone, 
             (SELECT COUNT(*) FROM addresses a WHERE a.customer_id=c.id) as address_count
      FROM customers c
      JOIN addresses a ON a.customer_id=c.id
      WHERE 1=1
    `;
    const params = [];
    if (city) { sql += ` AND a.city LIKE ?`; params.push(`%${city}%`); }
    if (state) { sql += ` AND a.state LIKE ?`; params.push(`%${state}%`); }
    if (pincode) { sql += ` AND a.pincode LIKE ?`; params.push(`%${pincode}%`); }

    sql += ` ORDER BY c.created_at DESC LIMIT 100`;
    const rows = await all(sql, params);
    res.json({ data: rows });
  } catch (err) { next(err); }
});

// ---- DELETE CUSTOMER (cascade, no 409) ----
app.delete('/api/customers/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    // remove child rows first to avoid FK/logic issues
    await run('DELETE FROM addresses WHERE customer_id = ?', [id]);
    const result = await run('DELETE FROM customers WHERE id = ?', [id]);

    if (result && result.changes === 0) {
      return res.status(404).json({ error: { message: 'Customer not found' } });
    }
    res.json({ message: 'Customer deleted', cascaded: true });
  } catch (e) { next(e); }
});

// ---------- Error Handler & Server ----------
app.use(errorHandler);

app.listen(PORT, () => {
  logger.info('server.start', { port: PORT });
  console.log(`Server listening on http://localhost:${PORT}`);
});
