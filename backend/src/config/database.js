const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

const DB_TYPE = process.env.DB_TYPE || 'sqlite';
const DB_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DB_DIR, 'expense_erp.db');

let dbInstance = null;

function normalizeSQL(sql) {
  let result = sql
    .replace(/\$(\d+)/g, '?')
    .replace(/NOW\(\)\s*-\s*INTERVAL\s+'(\d+)\s+(\w+)'/gi, (_, num, unit) => {
      const n = parseInt(num);
      if (unit === 'week' || unit === 'weeks') return `datetime('now', '-${n * 7} days')`;
      if (unit === 'month' || unit === 'months') return `datetime('now', '-${n} months')`;
      if (unit === 'year' || unit === 'years') return `datetime('now', '-${n} years')`;
      if (unit === 'day' || unit === 'days') return `datetime('now', '-${n} days')`;
      return `datetime('now', '-${n} ${unit}s')`;
    })
    .replace(/\bNOW\(\)/g, "datetime('now')")
    .replace(/\bCURRENT_DATE\b/g, "date('now')")
    .replace(/::int/g, '')
    .replace(/::numeric/g, '')
    .replace(/::text/g, '')
    .replace(/\bTRUE\b/g, '1')
    .replace(/\bFALSE\b/g, '0')
    .replace(/\bILIKE\b/g, 'LIKE')
    .replace(/TO_CHAR\(([^,]+)\s*,\s*'([^']+)'\)/g, (_, field, fmt) => {
      const f = field.trim();
      if (fmt === 'YYYY-MM' || fmt === 'YYYY-mm') return `strftime('%Y-%m', ${f})`;
      if (fmt === 'YYYYMMDD') return `strftime('%Y%m%d', ${f})`;
      return `strftime('${fmt}', ${f})`;
    })
    .replace(/EXTRACT\(YEAR FROM (\w+(?:\.\w+)?)\)/g, "CAST(strftime('%Y', $1) AS INTEGER)")
    .replace(/\bFOR UPDATE\b/gi, '');

  return result;
}

function initSQLite() {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error('Database not initialized. Run: npm run setup');
  }
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA busy_timeout = 5000');
  return db;
}

function toArray(val) {
  if (Array.isArray(val)) return val;
  if (val === null || val === undefined) return [];
  return [val];
}

function wrapSQLite(db) {
  return {
    query: (sql, params) => {
      const normalized = normalizeSQL(sql);
      const rows = db.prepare(normalized).all(...toArray(params));
      return { rows, rowCount: rows.length };
    },
    get: (sql, params) => {
      return db.prepare(normalizeSQL(sql)).get(...toArray(params));
    },
    all: (sql, params) => {
      return db.prepare(normalizeSQL(sql)).all(...toArray(params));
    },
    run: (sql, params) => {
      const stmt = db.prepare(normalizeSQL(sql));
      const result = stmt.run(...toArray(params));
      return { changes: db.changes, lastInsertRowid: Number(result) };
    },
    exec: (sql) => {
      db.exec(normalizeSQL(sql));
      return true;
    },
    transaction: (fn) => {
      db.exec('BEGIN');
      try {
        const result = fn();
        db.exec('COMMIT');
        return result;
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
    prepare: (sql) => db.prepare(normalizeSQL(sql)),
    close: () => { db.close(); dbInstance = null; },
    raw: db,
  };
}

function initDb() {
  if (dbInstance) return dbInstance;

  if (DB_TYPE === 'postgresql') {
    const { Pool } = require('pg');
    const pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || 'expense_erp',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      max: 5,
    });
    dbInstance = {
      query: (sql, params) => pool.query(sql, params),
      get: (sql, params) => pool.query(sql, params).then(r => r.rows[0]),
      all: (sql, params) => pool.query(sql, params).then(r => r.rows),
      run: (sql, params) => pool.query(sql, params),
      exec: (sql) => pool.query(sql),
      transaction: null,
      close: () => pool.end(),
      isPostgres: true,
      pool,
    };
  } else {
    dbInstance = wrapSQLite(initSQLite());
  }
  return dbInstance;
}

function getDb() {
  if (!dbInstance) return initDb();
  return dbInstance;
}

function closeDb() {
  if (dbInstance && dbInstance.close) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  getDb, closeDb,
  query: (...args) => getDb().query(...args),
  get: (...args) => getDb().get(...args),
  all: (...args) => getDb().all(...args),
  run: (...args) => getDb().run(...args),
  exec: (...args) => getDb().exec(...args),
  transaction: (...args) => getDb().transaction(...args),
};
