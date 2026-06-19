const express = require('express');
const router = express.Router();
const { readData } = require('../db');

router.get('/', (req, res) => {
  res.json(readData('categories'));
});

module.exports = router;
