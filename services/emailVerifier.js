const validator = require('validator');
const dns = require('dns').promises;

class EmailVerifier {
  constructor() {
    // SMTP credentials not needed for handshake verification
    // We perform direct SMTP connections using net.Socket
    console.log('✅ Email Verifier initialized - ready for SMTP handshake verification');
  }


  async verifyEmail(email) {
    const result = {
      format: false,
      smtp: false,
      dns: false,
      status: 'UNDELIVERABLE',
      details: {
        format: null,
        smtp: null,
        dns: null
      }
    };

    try {
      // 1. Format validation using validator.js
      result.format = this.validateEmailFormat(email);
      result.details.format = {
        isValid: result.format,
        message: result.format ? 'Valid email format' : 'Invalid email format'
      };

      if (!result.format) {
        result.status = 'UNDELIVERABLE';
        return result;
      }

      // 2. SMTP validation with handshake (prioritas utama)
      const smtpResult = await this.validateSMTP(email);
      result.smtp = smtpResult.isValid;
      result.details.smtp = smtpResult;
      
      // Status ditentukan oleh SMTP handshake
      if (result.smtp) {
        result.status = 'DELIVERABLE';
        result.dns = true; // Jika SMTP OK, berarti DNS juga OK
        result.details.dns = {
          isValid: true,
          message: 'Domain accessible (confirmed by SMTP)',
          verified_via_smtp: true
        };
      } else {
        result.status = 'UNDELIVERABLE';
        // Jika SMTP gagal, baru cek DNS untuk informasi tambahan
        try {
          const dnsResult = await this.validateDnsRecords(email);
          result.dns = dnsResult.isValid;
          result.details.dns = dnsResult;
        } catch (dnsError) {
          result.dns = false;
          result.details.dns = {
            isValid: false,
            error: dnsError.message,
            message: 'DNS check failed'
          };
        }
      }

    } catch (error) {
      console.error('Error verifying email:', email, error);
      result.status = 'UNDELIVERABLE';
      result.details.error = error.message;
    }

    return result;
  }

  validateEmailFormat(email) {
    try {
      return validator.isEmail(email);
    } catch (error) {
      return false;
    }
  }

  async validateDnsRecords(email) {
    try {
      const domain = email.split('@')[1].toLowerCase();
      const results = {
        isValid: false,
        domain: domain,
        mx: null,
        a: null,
        txt: null,
        message: ''
      };

      // Check MX records
      try {
        const mxRecords = await dns.resolveMx(domain);
        if (mxRecords && mxRecords.length > 0) {
          results.mx = {
            found: true,
            records: mxRecords.map(record => ({
              priority: record.priority,
              exchange: record.exchange
            }))
          };
        } else {
          results.mx = { found: false, records: [] };
        }
      } catch (error) {
        results.mx = { found: false, error: error.message };
      }

      // Check A records
      try {
        const aRecords = await dns.resolve4(domain);
        if (aRecords && aRecords.length > 0) {
          results.a = {
            found: true,
            records: aRecords
          };
        } else {
          results.a = { found: false, records: [] };
        }
      } catch (error) {
        results.a = { found: false, error: error.message };
      }

      // Check TXT records for SPF, DKIM, DMARC
      try {
        const txtRecords = await dns.resolveTxt(domain);
        if (txtRecords && txtRecords.length > 0) {
          results.txt = {
            found: true,
            records: txtRecords.map(record => record.join('')),
            spf: this.checkSPF(txtRecords),
            dmarc: this.checkDMARC(txtRecords)
          };
        } else {
          results.txt = { found: false, records: [] };
        }
      } catch (error) {
        results.txt = { found: false, error: error.message };
      }

      // Determine overall DNS validity
      results.isValid = results.mx.found || results.a.found;
      results.message = results.isValid 
        ? 'Domain has valid DNS records' 
        : 'Domain has no valid DNS records';

      return results;

    } catch (error) {
      return {
        isValid: false,
        domain: email.split('@')[1]?.toLowerCase() || 'unknown',
        error: error.message,
        message: 'DNS resolution failed'
      };
    }
  }
  async validateSMTP(email) {
    try {
      const result = {
        isValid: false,
        message: '',
        response: null,
        error: null,
        status: 'UNDELIVERABLE'
      };

      // Get domain from email
      const domain = email.split('@')[1];
      
      // Step 1: Get MX records for the domain (inside SMTP method to be more dynamic)
      let mxRecords;
      try {
        mxRecords = await dns.resolveMx(domain);
      } catch (dnsError) {
        // If no MX, try A record as fallback
        try {
          const aRecords = await dns.resolve4(domain);
          mxRecords = [{ priority: 0, exchange: domain }];
        } catch (aError) {
          result.message = 'Domain does not exist or has no mail servers';
          result.status = 'UNDELIVERABLE';
          return result;
        }
      }

      if (!mxRecords || mxRecords.length === 0) {
        result.message = 'No mail servers (MX/A records) found for domain';
        result.status = 'UNDELIVERABLE';
        return result;
      }

      // Step 2: Try each MX record until one works
      mxRecords.sort((a, b) => a.priority - b.priority);
      
      for (const mxRecord of mxRecords.slice(0, 3)) { // Try top 3 MX records
        try {
          const handshakeResult = await this.performSMTPHandshake(email, mxRecord.exchange);
          
          if (handshakeResult.success) {
            result.isValid = true;
            result.status = 'DELIVERABLE';
            result.message = handshakeResult.message || 'Email verified via SMTP handshake';
            result.response = {
              mxHost: mxRecord.exchange,
              mxPriority: mxRecord.priority,
              response: handshakeResult.response
            };
            return result;
          } else {
            // Continue to next MX record
            continue;
          }
        } catch (mxError) {
          // Continue to next MX record
          continue;
        }
      }

      // If all MX records failed
      result.isValid = false;
      result.status = 'UNDELIVERABLE';
      result.message = 'All mail servers rejected this email address';
      result.error = 'No mail servers accept this email';

      return result;

    } catch (error) {
      return {
        isValid: false,
        status: 'UNDELIVERABLE',
        error: error.message,
        message: 'SMTP verification error'
      };
    }
  }

  async performSMTPHandshake(email, mxHost) {
    const net = require('net');
    const timeout = 10000; // 10 seconds timeout
    
    return new Promise((resolve) => {
      const socket = new net.Socket();
      let responseBuffer = '';
      
      socket.setTimeout(timeout);
      
      socket.connect(25, mxHost, () => {
        // Connection established
      });
      
      socket.on('data', (data) => {
        responseBuffer += data.toString();
        
        // Handle SMTP conversation
        const response = responseBuffer.trim().split('\n').pop();
        const code = parseInt(response.split(' ')[0]);
        
        if (this.handleSMTPResponse(socket, response, email)) {
          // Continue conversation
        } else {
          // End conversation
          this.endSMTPHandshake(socket);
          
          // Determine result based on final response
          if (code >= 200 && code < 400) {
            resolve({
              success: true,
              response: responseBuffer,
              message: 'Email verified successfully'
            });
          } else {
            resolve({
              success: false,
              message: `SMTP server rejected: ${response}`,
              error: response
            });
          }
        }
      });
      
      socket.on('timeout', () => {
        socket.destroy();
        resolve({
          success: false,
          message: 'SMTP server timeout',
          error: 'Timeout after 10 seconds'
        });
      });
      
      socket.on('error', (err) => {
        socket.destroy();
        resolve({
          success: false,
          message: 'SMTP connection error',
          error: err.message
        });
      });
    });
  }
  
  handleSMTPResponse(socket, response, email) {
    const code = parseInt(response.split(' ')[0]);
    
    // Send appropriate SMTP commands based on response
    if (response.includes('220') && response.includes('ready')) {
      // Server ready, send HELO
      socket.write('HELO example.com\r\n');
      return true;
    } else if (response.includes('250') && response.includes('Hello')) {
      // HELO accepted, send MAIL FROM
      socket.write('MAIL FROM:<test@example.com>\r\n');
      return true;
    } else if (response.includes('250') && response.includes('sender ok')) {
      // MAIL FROM accepted, send RCPT TO
      socket.write(`RCPT TO:<${email}>\r\n`);
      return true;
    } else if (response.includes('250') && response.includes('recipient ok')) {
      // RCPT TO accepted, email exists
      return false; // End conversation
    } else if (response.includes('550') || response.includes('551') || response.includes('553')) {
      // Email rejected - doesn't exist or not allowed
      return false; // End conversation
    }
    
    // For any other response, end conversation
    return false;
  }
  
  endSMTPHandshake(socket) {
    try {
      socket.write('QUIT\r\n');
      setTimeout(() => socket.destroy(), 1000);
    } catch (error) {
      socket.destroy();
    }
  }

  checkSPF(txtRecords) {
    const spfRecord = txtRecords.find(record => 
      record.join('').toLowerCase().includes('v=spf1')
    );
    
    return {
      present: !!spfRecord,
      record: spfRecord ? spfRecord.join('') : null
    };
  }

  checkDMARC(txtRecords) {
    const dmarcRecord = txtRecords.find(record => 
      record.join('').toLowerCase().includes('v=dmarc')
    );
    
    return {
      present: !!dmarcRecord,
      record: dmarcRecord ? dmarcRecord.join('') : null
    };
  }
}

module.exports = new EmailVerifier();
