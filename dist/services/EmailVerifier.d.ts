import { VerificationResult } from '../types/verification.js';
export declare class EmailVerifier {
    private roleDetector;
    private acceptAllDetector;
    private readonly defaultOptions;
    constructor();
    verify(email: string): Promise<VerificationResult>;
    private validateFormat;
    private checkDisposable;
    private validateDNS;
    private validateSMTP;
    private performSMTPHandshake;
    private singleSMTPHandshake;
    private classifyResult;
    private createResult;
    private createEmptyDNSResult;
    private createEmptySMTPResult;
    verifyBatch(emails: string[]): Promise<VerificationResult[]>;
}
//# sourceMappingURL=EmailVerifier.d.ts.map