"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoleDetector = void 0;
class RoleDetector {
    constructor() {
        this.rolePatterns = [
            { role: 'admin', regex: /^admin@/i },
            { role: 'administrator', regex: /^administrator@/i },
            { role: 'postmaster', regex: /^postmaster@/i },
            { role: 'hostmaster', regex: /^hostmaster@/i },
            { role: 'webmaster', regex: /^webmaster@/i },
            { role: 'info', regex: /^info@/i },
            { role: 'support', regex: /^support@/i },
            { role: 'help', regex: /^help@/i },
            { role: 'contact', regex: /^contact@/i },
            { role: 'sales', regex: /^sales@/i },
            { role: 'marketing', regex: /^marketing@/i },
            { role: 'no-reply', regex: /^no[.-]?reply@/i },
            { role: 'noreply', regex: /^noreply@/i },
            { role: 'donotreply', regex: /^donotreply@/i },
            { role: 'mailer-daemon', regex: /^mailer-daemon@/i },
            { role: 'mailerdaemon', regex: /^mailerdaemon@/i },
            { role: 'bounce', regex: /^bounce@/i },
            { role: 'spam', regex: /^spam@/i },
            { role: 'abuse', regex: /^abuse@/i },
            { role: 'security', regex: /^security@/i },
            { role: 'legal', regex: /^legal@/i },
            { role: 'compliance', regex: /^compliance@/i },
            { role: 'privacy', regex: /^privacy@/i },
            { role: 'hr', regex: /^hr@/i },
            { role: 'it', regex: /^it@/i },
            { role: 'careers', regex: /^careers@/i },
            { role: 'jobs', regex: /^jobs@/i },
            { role: 'hello', regex: /^hello@/i },
            { role: 'service', regex: /^service@/i },
            { role: 'billing', regex: /^billing@/i },
            { role: 'accounts', regex: /^accounts@/i },
            { role: 'finance', regex: /^finance@/i },
            { role: 'newsletter', regex: /^newsletter@/i },
            { role: 'news', regex: /^news@/i },
            { role: 'press', regex: /^press@/i },
            { role: 'media', regex: /^media@/i },
            { role: 'team', regex: /^team@/i },
            { role: 'office', regex: /^office@/i }
        ];
    }
    detectRole(email) {
        const localPart = email.split('@')[0];
        if (!localPart) {
            return { isRole: false, role: null };
        }
        for (const pattern of this.rolePatterns) {
            if (pattern.regex.test(email)) {
                return { isRole: true, role: pattern.role };
            }
        }
        // Check for generic role patterns
        const genericPatterns = [
            /^[a-z]+[0-9]+@/i, // user123@example.com
            /^test@/i,
            /^temp@/i,
            /^temporary@/i,
            /^demo@/i
        ];
        for (const pattern of genericPatterns) {
            if (pattern.test(email)) {
                return { isRole: true, role: 'generic' };
            }
        }
        return { isRole: false, role: null };
    }
}
exports.RoleDetector = RoleDetector;
//# sourceMappingURL=RoleDetector.js.map