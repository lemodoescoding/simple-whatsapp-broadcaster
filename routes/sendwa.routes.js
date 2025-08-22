const express = require('express');
const sendwaController = require('../controllers/sendwa.controller');
const { upload, handleUploadError } = require('../utils/upload.utils');
const router = express.Router();

router.post('/send', sendwaController.sendMessageWA);

router.post('/bulk', sendwaController.sendBulkMessages);

router.post(
  '/bulk/upload',
  upload.single('csvFile'),
  handleUploadError,
  sendwaController.sendBulkUploaded,
);

router.get('/status', sendwaController.getStatus);

module.exports = router;
