const express = require('express');
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const authorizeOwnerOrAdmin = require('../middleware/authorizeOwnerOrAdmin');
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

const router = express.Router();

/**
 * @openapi
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *   schemas:
 *     User:
 *       type: object
 *       properties:
 *         name:
 *           type: string
 *         email:
 *           type: string
 *         password:
 *           type: string
 *         profile_picture:
 *           type: string
 *           format: binary
 * 
 * /users:
 *   get:
 *     tags:
 *       - Users
 *     summary: Get all users (admin only)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of users retrieved successfully
 *       401:
 *         description: Unauthorized - invalid token
 *       403:
 *         description: Forbidden - administrator role required
 * 
 *   post:
 *     tags:
 *       - Users
 *     summary: Create a new user
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               picture:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: User created successfully
 *       401:
 *         description: Unauthorized - invalid token
 * 
 * /users/{id}:
 *   get:
 *     tags:
 *       - Users
 *     summary: Get user by ID (owner or admin)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: User found successfully
 *       401:
 *         description: Unauthorized - invalid token
 *       404:
 *         description: User not found
 *       403:
 *         description: Forbidden - owner or administrator access required
 * 
 *   put:
 *     tags:
 *       - Users
 *     summary: Update user (owner or admin)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: User updated successfully
 *       401:
 *         description: Unauthorized - invalid token
 *       404:
 *         description: User not found
 *       403:
 *         description: Forbidden - owner or administrator access required
 * 
 *   delete:
 *     tags:
 *       - Users
 *     summary: Delete user (owner or admin)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: User deleted successfully
 *       401:
 *         description: Unauthorized - invalid token
 *       404:
 *         description: User not found
 *       403:
 *         description: Forbidden - owner or administrator access required
 */

router.get('/', auth, authorize('admin'), userController.getUsers);
router.post('/', auth, upload.single('picture'), userController.createUser);
router.get('/:id', auth, authorizeOwnerOrAdmin(), userController.getUserById);
router.put('/:id', auth, authorizeOwnerOrAdmin(), userController.updateUser);
router.delete('/:id', auth, authorizeOwnerOrAdmin(), userController.deleteUser);

module.exports = router;
