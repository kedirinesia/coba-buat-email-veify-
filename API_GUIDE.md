# 🚀 Professional Email Verification API

API verifikasi email yang akurat seperti Verifalia dengan TypeScript support, SMTP handshake, disposable detection, role detection, dan classification yang tepat.

## 📋 Status Klasifikasi Email

| Status | Deskripsi | Contoh |
|--------|-----------|--------|
| `DELIVERABLE` | Email valid dan dapat menerima pesan | `user@gmail.com` |
| `UNDELIVERABLE` | Email tidak valid/false/domain mati | `test@fake-domain.com` |
| `ACCEPT-ALL` | Server menerima semua email (Gmail, Yahoo) | `anything@gmail.com` |
| `DISPOSABLE` | Domain disposable email | `test@10minutemail.com` |
| `ROLE` | Email berbasis role/fungsi | `admin@example.com` |
| `UNKNOWN` | Timeout/greylisting/tidak merespons | Server unavailable |

## 🔧 Fitur Lengkap

✅ **Format Validation** - RFC compliant email format  
✅ **DNS Validation** - MX, A, TXT records (SPF, DMARC)  
✅ **Disposable Detection** - 1000+ disposable domains  
✅ **Role Detection** - 30+ role patterns  
✅ **SMTP Handshake** - Raw socket connection dengan retry  
✅ **Accept-All Detection** - Deteksi servers yang accept semua  
✅ **Batch Processing** - Hingga  }
