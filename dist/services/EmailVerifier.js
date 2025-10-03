"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailVerifier = void 0;
const util_1 = require("util");
const net = __importStar(require("net"));
const dns = __importStar(require("dns"));
const validator_1 = __importDefault(require("validator"));
const disposableDomains = require('disposable-email-domains');
const RoleDetector_js_1 = require("./RoleDetector.js");
const AcceptAllDetector_js_1 = require("./AcceptAllDetector.js");
const dnsResolve4 = (0, util_1.promisify)(dns.resolve4);
const dnsResolveMx = (0, util_1.promisify)(dns.resolveMx);
const dnsResolveTxt = (0, util_1.promisify)(dns.resolveTxt);
class EmailVerifier {
    constructor() {
        this.defaultOptions = {
            timeout: 10000,
            retryAttempts: 3,
            retryDelay: 1000
        };
        this.roleDetector = new RoleDetector_js_1.RoleDetector();
        this.acceptAllDetector = new AcceptAllDetector_js_1.AcceptAllDetector();
        console.log('✅ Professional EmailVerifier initialized');
    }
    async verify(email) {
        const startTime = Date.now();
        try {
            // Step 1: Format validation
            const formatValid = this.validateFormat(email);
            if (!formatValid) {
                return this.createResult(email, 'UNDELIVERABLE', {
                    format: { isValid: false, message: 'Invalid email format' },
                    dns: this.createEmptyDNSResult(),
                    smtp: this.createEmptySMTPResult(),
                    disposable: { isDisposable: false, domain: null },
                    role: { isRole: false, role: null }
                });
            }
            // Step 2: Extract domain
            const domain = email.split('@')[1]?.toLowerCase();
            if (!domain) {
                return this.createResult(email, 'UNDELIVERABLE', {
                    format: { isValid: false, message: 'Invalid email format' },
                    dns: this.createEmptyDNSResult(),
                    smtp: this.createEmptySMTPResult(),
                    disposable: { isDisposable: false, domain: null },
                    role: { isRole: false, role: null }
                });
            }
            // Step 3: Check if disposable
            const isDisposable = this.checkDisposable(email);
            if (isDisposable) {
                return this.createResult(email, 'DISPOSABLE', {
                    format: { isValid: true, message: 'Valid email format' },
                    dns: this.createEmptyDNSResult(),
                    smtp: this.createEmptySMTPResult(),
                    disposable: { isDisposable: true, domain },
                    role: { isRole: false, role: null }
                });
            }
            // Step 4: Check if role email
            const roleInfo = this.roleDetector.detectRole(email);
            if (roleInfo.isRole) {
                return this.createResult(email, 'ROLE', {
                    format: { isValid: true, message: 'Valid email format' },
                    dns: this.createEmptyDNSResult(),
                    smtp: this.createEmptySMTPResult(),
                    disposable: { isDisposable: false, domain: null },
                    role: { isRole: true, role: roleInfo.role }
                });
            }
            // Step 5: DNS validation
            const dnsResult = await this.validateDNS(email, domain);
            if (!dnsResult.isValid) {
                return this.createResult(email, 'UNDELIVERABLE', {
                    format: { isValid: true, message: 'Valid email format' },
                    dns: dnsResult,
                    smtp: this.createEmptySMTPResult(),
                    disposable: { isDisposable: false, domain: null },
                    role: { isRole: false, role: null }
                });
            }
            // Step 6: SMTP handshake verification
            const primaryMX = dnsResult.mxRecords[0]?.exchange;
            if (!primaryMX) {
                return this.createResult(email, 'UNDELIVERABLE', {
                    format: { isValid: true, message: 'Valid email format' },
                    dns: dnsResult,
                    smtp: this.createEmptySMTPResult(),
                    disposable: { isDisposable: false, domain: null },
                    role: { isRole: false, role: null }
                });
            }
            const smtpResult = await this.validateSMTP(email, primaryMX);
            // Classify the result
            const status = this.classifyResult(dnsResult, smtpResult);
            return this.createResult(email, status, {
                format: { isValid: true, message: 'Valid email format' },
                dns: dnsResult,
                smtp: smtpResult,
                disposable: { isDisposable: false, domain: null },
                role: { isRole: false, role: null }
            });
        }
        catch (error) {
            console.error(`Error verifying email ${email}:`, error);
            return this.createResult(email, 'UNKNOWN', {
                format: { isValid: false, message: 'Verification error' },
                dns: this.createEmptyDNSResult(),
                smtp: this.createEmptySMTPResult(),
                disposable: { isDisposable: false, domain: null },
                role: { isRole: false, role: null }
            });
        }
    }
    ;
    validateFormat(email) {
        return validator_1.default.isEmail(email);
    }
    checkDisposable(email) {
        const domain = email.split('@')[1]?.toLowerCase();
        if (!domain)
            return false;
        // Check against disposable email domains list
        return disposableDomains.includes(domain);
    }
    async validateDNS(email, domain) {
        const result = {
            isValid: false,
            domain,
            mxRecords: [],
            aRecords: [],
            txtRecords: [],
            spf: { present: false, record: null },
            dmarc: { present: false, record: null }
        };
        try {
            // Resolve MX records
            try {
                const mxRecords = await dnsResolveMx(domain);
                result.mxRecords = mxRecords.map(mx => ({
                    priority: mx.priority,
                    exchange: mx.exchange
                }));
            }
            catch (error) {
                console.log(`No MX records for ${domain}`);
            }
            // Resolve A records
            try {
                result.aRecords = await dnsResolve4(domain);
            }
            catch (error) {
                console.log(`No A records for ${domain}`);
            }
            // Resolve TXT records
            try {
                const txtRecords = await dnsResolveTxt(domain);
                result.txtRecords = txtRecords.map(txt => txt.join(''));
                // Check for SPF record
                const spfRecord = result.txtRecords.find(txt => txt.toLowerCase().includes('v=spf1'));
                if (spfRecord) {
                    result.spf = { present: true, record: spfRecord };
                }
                // Check for DMARC record
                const dmarcRecord = result.txtRecords.find(txt => txt.toLowerCase().includes('v=dmarc'));
                if (dmarcRecord) {
                    result.dmarc = { present: true, record: dmarcRecord };
                }
            }
            catch (error) {
                console.log(`No TXT records for ${domain}`);
            }
            // DNS is valid if we have either MX or A records
            result.isValid = result.mxRecords.length > 0 || result.aRecords.length > 0;
        }
        catch (error) {
            console.error(`DNS validation error for ${domain}:`, error);
        }
        return result;
    }
    async validateSMTP(email, mxHost) {
        const result = {
            isValid: false,
            status: 'ERROR',
            mxHost,
            smtpResponse: null,
            acceptAll: false,
            error: null
        };
        try {
            const handshakeResult = await this.performSMTPHandshake(email, mxHost, this.defaultOptions);
            if (handshakeResult.success) {
                result.isValid = true;
                result.status = 'CONNECTED';
                result.smtpResponse = handshakeResult.response;
                // Check if it's an accept-all server
                result.acceptAll = this.acceptAllDetector.isAcceptAllServer(handshakeResult.response);
            }
            else {
                result.status = handshakeResult.status;
                result.error = handshakeResult.error;
            }
        }
        catch (error) {
            result.status = 'ERROR';
            result.error = error instanceof Error ? error.message : 'Unknown error';
        }
        return result;
    }
    async performSMTPHandshake(email, mxHost, options) {
        const timeout = options.timeout || this.defaultOptions.timeout;
        const retryAttempts = options.retryAttempts || this.defaultOptions.retryAttempts;
        const retryDelay = options.retryDelay || this.defaultOptions.retryDelay;
        for (let attempt = 1; attempt <= retryAttempts; attempt++) {
            if (attempt > 1) {
                console.log(`SMTP handshake attempt ${attempt}/${retryAttempts} for ${email} at ${mxHost}`);
                await new Promise(resolve => setTimeout(resolve, retryDelay));
            }
            try {
                const result = await this.singleSMTPHandshake(email, mxHost, timeout);
                if (result.success) {
                    return result;
                }
                // If not successful and it's the last attempt, return the error
                if (attempt === retryAttempts) {
                    return result;
                }
                // If error is permanent (5xx), don't retry
                if (result.error?.includes('550') || result.error?.includes('553')) {
                    return result;
                }
            }
            catch (error) {
                if (attempt === retryAttempts) {
                    return {
                        success: false,
                        status: 'ERROR',
                        error: error instanceof Error ? error.message : 'Unknown error'
                    };
                }
            }
        }
        return {
            success: false,
            status: 'TIMEOUT',
            error: 'All retry attempts failed'
        };
    }
    singleSMTPHandshake(email, mxHost, timeout) {
        return new Promise((resolve) => {
            const socket = new net.Socket();
            let responseBuffer = '';
            let conversationStep = 0;
            let isConnected = false;
            socket.setTimeout(timeout);
            socket.connect(25, mxHost, () => {
                isConnected = true;
                console.log(`Connected to ${mxHost}:25`);
            });
            socket.on('data', (data) => {
                const chunk = data.toString();
                responseBuffer += chunk;
                const response = chunk.trim();
                const code = parseInt(response.split(' ')[0]);
                console.log(`${mxHost}: ${response}`);
                if (!isNaN(code)) {
                    conversationStep++;
                    try {
                        if (code === 220) {
                            // Server greeting - send HELO
                            socket.write(`HELO email-verifier.com\r\n`);
                        }
                        else if (code === 250 && conversationStep === 2) {
                            // HELO accepted - send MAIL FROM
                            socket.write(`MAIL FROM:<verify@email-verifier.com>\r\n`);
                        }
                        else if (code === 250 && conversationStep === 3) {
                            // MAIL FROM accepted - send RCPT TO
                            socket.write(`RCPT TO:<${email}>\r\n`);
                        }
                        else if (code === 250 && conversationStep === 4) {
                            // RCPT TO accepted - email exists
                            socket.write(`QUIT\r\n`);
                            setTimeout(() => socket.destroy(), 1000);
                            resolve({
                                success: true,
                                status: 'CONNECTED',
                                response: responseBuffer
                            });
                        }
                        else if ([450, 451, 452].includes(code) && conversationStep === 4) {
                            // Temporary rejection (greylisting)
                            socket.write(`QUIT\r\n`);
                            setTimeout(() => socket.destroy(), 1000);
                            resolve({
                                success: false,
                                status: 'TIMEOUT',
                                error: `Temporary rejection: ${code}`
                            });
                        }
                        else if ([550, 551, 553, 554].includes(code) && conversationStep === 4) {
                            // Permanent rejection
                            socket.write(`QUIT\r\n`);
                            setTimeout(() => socket.destroy(), 1000);
                            resolve({
                                success: false,
                                status: 'REJECTED',
                                error: `Permanent rejection: ${code} - ${response}`
                            });
                        }
                        else {
                            // Unexpected response
                            socket.write(`QUIT\r\n`);
                            setTimeout(() => socket.destroy(), 1000);
                            resolve({
                                success: false,
                                status: 'ERROR',
                                error: `Unexpected response: ${response}`
                            });
                        }
                    }
                    catch (error) {
                        socket.write(`QUIT\r\n`);
                        setTimeout(() => socket.destroy(), 1000);
                        resolve({
                            success: false,
                            status: 'ERROR',
                            error: 'SMTP protocol error'
                        });
                    }
                }
            });
            socket.on('timeout', () => {
                socket.destroy();
                resolve({
                    success: false,
                    status: 'TIMEOUT',
                    error: 'Connection timeout'
                });
            });
            socket.on('error', (error) => {
                socket.destroy();
                resolve({
                    success: false,
                    status: 'ERROR',
                    error: error.message
                });
            });
            socket.on('close', () => {
                // Connection closed
            });
        });
    }
    classifyResult(dnsResult, smtpResult) {
        if (!dnsResult.isValid) {
            return 'UNDELIVERABLE';
        }
        if (smtpResult.isValid) {
            if (smtpResult.acceptAll) {
                return 'ACCEPT-ALL';
            }
            return 'DELIVERABLE';
        }
        if (smtpResult.status === 'TIMEOUT' || smtpResult.error?.includes('451')) {
            return 'UNKNOWN'; // Greylisting or timeout
        }
        if (smtpResult.status === 'REJECTED') {
            return 'UNDELIVERABLE';
        }
        return 'UNKNOWN';
    }
    createResult(email, status, details) {
        return {
            email,
            status,
            details,
            timestamp: new Date().toISOString()
        };
    }
    createEmptyDNSResult() {
        return {
            isValid: false,
            domain: '',
            mxRecords: [],
            aRecords: [],
            txtRecords: [],
            spf: { present: false, record: null },
            dmarc: { present: false, record: null }
        };
    }
    createEmptySMTPResult() {
        return {
            isValid: false,
            status: 'ERROR',
            mxHost: null,
            smtpResponse: null,
            acceptAll: false,
            error: 'Not attempted'
        };
    }
    async verifyBatch(emails) {
        if (emails.length > 100) {
            throw new Error('Maximum 100 emails allowed per batch');
        }
        const promises = emails.map(email => this.verify(email));
        const settledResults = await Promise.allSettled(promises);
        return settledResults.map((result, index) => {
            if (result.status === 'fulfilled') {
                return result.value;
            }
            else {
                return {
                    email: emails[index] || 'unknown',
                    status: 'UNKNOWN',
                    details: {
                        format: { isValid: false, message: 'Verification failed' },
                        dns: this.createEmptyDNSResult(),
                        smtp: this.createEmptySMTPResult(),
                        disposable: { isDisposable: false, domain: null },
                        role: { isRole: false, role: null }
                    },
                    timestamp: new Date().toISOString()
                };
            }
        });
    }
}
exports.EmailVerifier = EmailVerifier;
//# sourceMappingURL=EmailVerifier.js.map