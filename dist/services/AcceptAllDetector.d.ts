export declare class AcceptAllDetector {
    private readonly acceptAllServers;
    private readonly testEmails;
    constructor();
    isAcceptAllServer(socketResponse: string): boolean;
    isKnownAcceptAllDomain(email: string): boolean;
    getAcceptAllPatterns(): Array<{
        domain: string;
        pattern: string;
        probability: number;
    }>;
}
//# sourceMappingURL=AcceptAllDetector.d.ts.map