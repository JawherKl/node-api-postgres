const pool = require('../config/db');
const bcrypt = require('bcryptjs');

const SORT_ORDERS = new Map([
  ['id', 'id ASC'],
  ['id ASC', 'id ASC'],
  ['id DESC', 'id DESC'],
  ['name', 'name ASC'],
  ['name ASC', 'name ASC'],
  ['name DESC', 'name DESC'],
  ['email', 'email ASC'],
  ['email ASC', 'email ASC'],
  ['email DESC', 'email DESC'],
]);

class User {
  static isValidSort(sort) {
    return sort === undefined || SORT_ORDERS.has(sort);
  }

  static async getAll({ page = 1, limit = 10, search, sort }) {
    const offset = (page - 1) * limit;
    let query = 'SELECT id, name, email, picture, role FROM users';
    const params = [];
    const orderBy = sort === undefined ? 'id ASC' : SORT_ORDERS.get(sort);

    if (!orderBy) {
      throw new TypeError('Invalid sort parameter');
    }

    if (search) {
      query += ` WHERE name ILIKE $${params.length + 1} OR email ILIKE $${params.length + 2}`;
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY ${orderBy}`;
    query += ` LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);
    return result.rows;
  }

  static async getById(id) {
    const result = await pool.query(
      'SELECT id, name, email, picture, role FROM users WHERE id = $1',
      [id]
    );
    if (result.rows.length === 0) {
      return null;
    }
    return result.rows[0];
  }

  static async create({ name, email, password, picture }) {
    if (!password) {
      throw new Error("Password is required");
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (name, email, password, picture) VALUES ($1, $2, $3, $4) RETURNING id',
      [name, email, hashedPassword, picture]
    );
    return result.rows[0].id;
  }

  static async update(id, { name, email, password }) {
    // Hash the new password before updating
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Update query includes updated_at column
    const updatedAt = new Date(); // Current timestamp
    await pool.query(
      'UPDATE users SET name = $1, email = $2, password = $3, updated_at = $4 WHERE id = $5',
      [name, email, hashedPassword, updatedAt, id]
    );
  }

  static async delete(id) {
    await pool.query('UPDATE users SET deleted_at = NOW() WHERE id = $1', [id]);
  }

  static async uploadProfilePicture(id, profilePicture) {
    await pool.query(
      'UPDATE users SET profile_picture = $1 WHERE id = $2',
      [profilePicture, id]
    );
  }
}

module.exports = User;
