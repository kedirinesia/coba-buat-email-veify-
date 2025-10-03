export type VerificationStatus = 'DELIVERABLE' | 'UNDELIVERABLE' | 'ACCEPT-ALL' | 'DISPOSABLE' | 'ROLE' | 'UNKNOWN';
export interface DNSResult {
    isValid: boolean;
    domain: string;
    mxRecords: Array<{
        priority: number;
        exchange: string;
    }>;
    aRecords: string[];
    txtRecords: string[];
    spf: {
        present: boolean;
        record: string | null;
    };
    dmarc: {
        present: boolean;
        record: string | null;
    };
}
export interface SMTPResult {
    isValid: boolean;
    status: 'CONNECTED' | 'REJECTED' | 'TIMEOUT' | 'ERROR';
    mxHost: string | null;
    smtpResponse: string | null;
    acceptAll: boolean;
    error: string | null;
}
export interface VerificationDetails {
    format: {
        isValid: boolean;
        message: string;
    };
    dns: DNSResult;
    smtp: SMTPResult;
    disposable: {
        isDisposable: boolean;
        domain: string | null;
    };
    role: {
        isRole: boolean;
        role: string | null;
    };
}
export interface VerificationResult {
    email: string;
    status: VerificationStatus;
    details: VerificationDetails;
    timestamp: string;
}
export interface BatchVerificationResult {
    results: VerificationResult[];
    summary: {
        total: number;
        deliverable: number;
        undeliverable: number;
        acceptAll: number;
        disposable: number;
        role: number;
        unknown: number;
    };
}
export interface SMTPHandshakeOptions {
    timeout?: number;
    retryAttempts?: number;
    retryDelay?: number;
}
//# sourceMappingURL=verification.d.ts.map