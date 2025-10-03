"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AcceptAllDetector = void 0;
class AcceptAllDetector {
    constructor() {
        this.acceptAllServers = [
            'gmail.com',
            'googlemail.com',
            'yahoo.com',
            'yahoo.co.uk',
            'yahoo.co.in',
            'outlook.com',
            'hotmail.com',
            'hotmail.co.uk',
            'live.com',
            'icloud.com',
            'me.com',
            'mac.com',
            'aol.com',
            'mail.com',
            'protonmail.com',
            'proton.me',
            'zoho.com',
            'fastmail.com',
            'gmx.com',
            'web.de',
            'arcor.de',
            't-online.de',
            'orange.fr',
            'free.fr',
            'laposte.net',
            'wanadoo.fr',
            'club-internet.fr',
            'alice.it',
            'libero.it',
            'fastwebnet.it',
            'tiscali.it',
            'virgilio.it',
            'tin.it',
            'register.it',
            'register.com',
            'gmx.net',
            'web.de'
        ];
        // Common test email patterns that might indicate accept-all
        this.testEmails = [
            'test123456789@',
            'idonotexist@',
            'thisemaildoesnotexist@',
            'never@',
            'invalid@',
            'fake@'
        ];
    }
    isAcceptAllServer(socketResponse) {
        if (!socketResponse)
            return false;
        const responseLower = socketResponse.toLowerCase();
        // Check for common accept-all indicators in SMTP responses
        const acceptAllIndicators = [
            'mailbox can be created',
            'mailbox will be created',
            'catch-all',
            'mailbox full',
            '550 user unknown but accepted anyway',
            '451 temporary failure',
            'accept all',
            'all messages accepted'
        ];
        for (const indicator of acceptAllIndicators) {
            if (responseLower.includes(indicator)) {
                return true;
            }
        }
        return false;
    }
    isKnownAcceptAllDomain(email) {
        const domain = email.split('@')[1]?.toLowerCase();
        if (!domain)
            return false;
        // Check if domain is in our known accept-all list
        return this.acceptAllServers.includes(domain);
    }
    getAcceptAllPatterns() {
        return this.acceptAllServers.map(domain => ({
            domain,
            pattern: `MX/A records point to accept-all mailserver`,
            probability: domain.endsWith('googlemail.com') || domain.endsWith('gmail.com') ? 0.95 : 0.8
        }));
    }
}
exports.AcceptAllDetector = AcceptAllDetector;
//# sourceMappingURL=AcceptAllDetector.js.map