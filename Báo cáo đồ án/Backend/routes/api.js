/* Gộp tất cả router con dưới tiền tố /api. */
const express = require('express');
const router = express.Router();

router.use(require('./bootstrap'));
router.use('/auth', require('./auth'));
router.use(require('./rooms'));
router.use(require('./bookings'));
router.use(require('./payments'));
router.use(require('./reviews'));
router.use(require('./admin'));

module.exports = router;
