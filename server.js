const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const emailVerifier = require('./services/emailVerifier');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Email Verification API is running',
    timestamp: new Date().toISOString()
  });
});

// Email verification endpoint
app.post('/verify-email', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Email address is required',
        code: 'MISSING_EMAIL'
      });
    }

    console.log(`Verifying email: ${email}`);
    
    const verificationResult = await emailVerifier.verifyEmail(email);
    
    res.json({
      success: true,
      email: email,
      verification: verificationResult,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Email verification error:', error);
    
    res.status(500).json({
      success: false,
      error: 'Internal server error during email verification',
      code: 'VERIFICATION_ERROR',
      timestamp: new Date().toISOString()
    });
  }
});

// Bulk email verification endpoint
app.post('/verify-emails', async (req, res) => {
  try {
    const { emails } = req.body;
    
    if (!emails || !Array.isArray(emails)) {
      return res.status(400).json({
        success: false,
        error: 'Emails array is required',
        code: 'MISSING_EMAILS'
      });
    }

    if (emails.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Emails array cannot be empty',
        code: 'EMPTY_EMAILS'
      });
    }

    if (emails.length > 100) {
      return res.status(400).json({
        success: false,
        error: 'Maximum 100 emails allowed per request',
        code: 'TOO_MANY_EMAILS'
      });
    }

    console.log(`Verifying ${emails.length} emails`);
    
    const verificationResults = await Promise.allSettled(
      emails.map(email => emailVerifier.verifyEmail(email))
    );
    
    const results = emails.map((email, index) => ({
      email,
      verification: verificationResults[index].status === 'fulfilled' 
        ? verificationResults[index].value 
        : { format: false, smtp: false, dns: false, error: verificationResults[index].reason.message }
    }));
    
    res.json({
      success: true,
      results: results,
      summary: {
        total: emails.length,
        valid: results.filter(r => r.verification.format && r.verification.smtp && r.verification.dns).length,
        invalid: results.filter(r => !r.verification.format || !r.verification.smtp || !r.verification.dns).length
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Bulk email verification error:', error);
    
    res.status(500).json({
      success: false,
      error: 'Internal server error during bulk email verification',
      code: 'BULK_VERIFICATION_ERROR',
      timestamp: new Date().toISOString()
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    code: 'NOT_FOUND',
    path: req.originalUrl,
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Email Verification API running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/health`);
  console.log(`📍 Verify single email: POST http://localhost:${PORT}/verify-email`);
  console.log(`📍 Verify multiple emails: POST http://localhost:${PORT}/verify-emails`);
});

module.exports = app;
