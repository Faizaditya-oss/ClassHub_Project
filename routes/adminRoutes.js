const express = require('express');
const router = express.Router();
const { requireAdmin, optionalAdmin } = require('../middleware/auth');
const adminAuthController = require('../controllers/adminAuthController');
const adminMemberController = require('../controllers/adminMemberController');
const adminActivityController = require('../controllers/adminActivityController');
const { uploadActivityImage } = require('../middleware/upload');

// Auth routes (no requireAdmin middleware)
router.get('/login', optionalAdmin, adminAuthController.getLogin);
router.post('/login', optionalAdmin, adminAuthController.postLogin);
router.get('/logout', adminAuthController.getLogout);

// Protected routes (requireAdmin middleware)
router.get('/', requireAdmin, adminAuthController.getDashboard);

// Members management
router.get('/members', requireAdmin, adminMemberController.getMembers);
router.get('/members/create', requireAdmin, adminMemberController.getCreateMember);
router.post('/members/create', requireAdmin, adminMemberController.postCreateMember);
router.get('/members/:id/edit', requireAdmin, adminMemberController.getEditMember);
router.post('/members/:id/edit', requireAdmin, adminMemberController.postEditMember);
router.post('/members/:id/delete', requireAdmin, adminMemberController.postDeleteMember);

// Activities management
router.get('/activities', requireAdmin, adminActivityController.getActivities);
router.get('/activities/create', requireAdmin, adminActivityController.getCreateActivity);
router.post('/activities/create', requireAdmin, adminActivityController.postCreateActivity);
router.get('/activities/:id/edit', requireAdmin, adminActivityController.getEditActivity);
router.post('/activities/:id/edit', requireAdmin, uploadActivityImage, adminActivityController.postEditActivity);
router.post('/activities/:id/delete', requireAdmin, adminActivityController.postDeleteActivity);

module.exports = router;