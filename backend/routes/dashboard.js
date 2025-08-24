const express = require('express');
const router = express.Router();
const { checkRole } = require('../middleware/role');

// @route   GET api/dashboard/admin
// @desc    Admin dashboard
// @access  Private/Admin
router.get('/admin', checkRole('admin'), (req, res) => {
  res.json({
    message: 'Welcome to Admin Dashboard',
    user: req.user
  });
});

// @route   GET api/dashboard/employee
// @desc    Employee dashboard
// @access  Private/Employee
router.get('/employee', checkRole('employee'), (req, res) => {
  res.json({
    message: 'Welcome to Employee Dashboard',
    user: req.user
  });
});

// @route   GET api/dashboard/support
// @desc    IT Support dashboard
// @access  Private/IT Support
router.get('/support', checkRole('it_support'), (req, res) => {
  res.json({
    message: 'Welcome to IT Support Dashboard',
    user: req.user
  });
});

module.exports = router;
