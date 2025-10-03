import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { EmailVerifier } from './services/EmailVerifier.js';
import { VerificationStatus, VerificationResult } from './types/verification.js';

dotenv.config();

const app = express();
const PORT = process.env['PORT'] || '3000';
const emailVerifier = new EmailVerifier();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Helper function to create summary
function createSummary(results: VerificationResult[]) {
  const summary = {
    total: results.length,
    deliverable: 0,
    undeliverable: 0,
    acceptAll: 0,
    disposable: 0,
    role: 0,
    unknown: 0
  };

  results.forEach(result => {
    switch (result.status) {
      case 'DELIVERABLE':
        summary.deliverable++;
        break;
      case 'UNDELIVERABLE':
        summary.undeliverable++;
        break;
      case 'ACCEPT-ALL':
        summary.acceptAll++;
        break;
      case 'DISPOSABLE':
        summary.disposable++;
        break;
      case 'ROLE':
        summary.role++;
        break;
      case 'UNKNOWN':
        summary.unknown++;
        break;
    }
  });

  return summary;
}

// Health check endpoint
app.get('/health', (req: express.Request, res: express.Response) => {
  res.json({ 
    status: 'OK', 
    message: 'Professional Email Verification API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// API Documentation endpoint
app.get('/', (req: express.Request, res: express.Response) => {
  res.json({
    name: 'Professional Email Verification API',
    version: '1.0.0',
    description: 'High-accuracy email verification service similar to Verifalia',
    endpoints: {
      'GET /health': 'Health check',
      'GET /verify': 'Verify single email',
      'POST /verify': 'Verify single email (body)',
      'POST /verify/batch': 'Verify multiple emails',
      'POST /verify/summary': 'Verify multiple emails with summary'
    },
    features: [
      'Format validation (RFC compliant)',
      'DNS validation (MX, A, TXT records)',
      'Disposable email detection',
      'Role email detection',
      'SMTP handshake verification',
      'Accept-all server detection',
      'Greylisting support with retry',
      'High accuracy classification'
    ],
    statusFormats: ['DELIVERABLE', 'UNDELIVERABLE', 'ACCEPT-ALL', 'DISPOSABLE', 'ROLE', 'UNKNOWN']
  });
});

// Verify single email - GET with query parameter
app.get('/verify', async (req: express.Request, res: express.Response) => {
  try {
    const { email } = req.query;
    
    if (!email || typeof email !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Email parameter is required',
        code: 'MISSING_EMAIL'
      });
    }

    console.log(`Verifying email: ${email}`);
    
    const result = await emailVerifier.verify(email);
    
    res.json({
      success: true,
      verification: result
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

// Verify single email - POST with body
app.post('/verify', async (req: express.Request, res: express.Response) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Email is required',
        code: 'MISSING_EMAIL'
      });
    }

    console.log(`Verifying email: ${email}`);
    
    const result = await emailVerifier.verify(email);
    
    res.json({
      success: true,
      verification: result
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

// Verify multiple emails
app.post('/verify/batch', async (req: express.Request, res: express.Response) => {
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
    
    const results = await emailVerifier.verifyBatch(emails);


    res.json({
      success: true,
      results: results,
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

// Verify multiple emails with summary
app.post('/verify/summary', async (req: express.Request, res: express.Response) => {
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

    console.log(`Verifying ${emails.length} emails with summary`);
    
    const results = await emailVerifier.verifyBatch(emails);
    const summary = createSummary(results);

    res.json({
      success: true,
      results: results,
      summary: summary,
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
app.use((err: express.ErrorRequestHandler, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use('*', (req: express.Request, res: express.Response) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    code: 'NOT_FOUND',
    path: req.originalUrl,
    timestamp: new Date().toISOString()
  });
});

app.listen(parseInt(PORT, 10), () => {
  console.log(`🚀 Professional Email Verification API running on port ${PORT}`);
  console.log(`📍 Base URL: http://localhost:${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/health`);
  console.log(`📍 Verify single email: GET http://localhost:${PORT}/verify?email=test@example.com`);
  console.log(`📍 Verify single email: POST http://localhost:${PORT}/verify`);
  console.log(`📍 Verify multiple emails: POST http://localhost:${PORT}/verify/batch`);
  console.log(`📍 Verify with summary: POST http://localhost:${PORT}/verify/summary`);
});

export default app;
