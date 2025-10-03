# Email Verification API

API untuk verifikasi email menggunakan Node.js dengan teknologi:
- **nodemailer** - untuk SMTP verification
- **dns/promises** - untuk pengecekan MX, TXT, A records
- **validator.js** - untuk validasi format email

## Fitur

✅ **Format Validation** - Menggunakan validator.js untuk memastikan format email valid
✅ **DNS Validation** - Mengecek MX, A, dan TXT records dari domain email
✅ **SMTP Validation** - Menguji koneksi SMTP dan keberadaan email (opsional)
✅ **Bulk Verification** - Mendukung verifikasi multiple email sekaligus
✅ **Security Records** - Mengecek SPF dan DMARC records untuk keamanan email

## Instalasi

1. Clone atau download project
2. Install dependencies:
```bash
npm install
```

3. Copy file environment dan sesuaikan konfigurasinya:
```bash
cp env.example .env
```

4. Edit file `.env` dengan SMTP credentials Anda:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
PORT=3000
```

5. Jalankan server:
```bash
npm start
# atau untuk development dengan auto-reload:
npm run dev
```

## API Endpoints

### 1. Health Check
```http
GET /health
```

### 2. Verify Single Email
```http
POST /verify-email
Content-Type: application/json

{
  "email": "test@example.com"
}
```

### 3. Verify Multiple Emails
```http
POST /verify-emails
Content-Type: application/json

{
  "emails": [
    "test1@example.com",
    "test2@example.com",
    "invalid-email"
  ]
}
```

## Response Format

### Success Response (Single Email)
```json
{
  "success": true,
  "email": "test@example.com",
  "verification": {
    "format": true,
    "smtp": true,
    "dns": true,
    "details": {
      "format": {
        "isValid": true,
        "message": "Valid email format"
      },
      "dns": {
        "isValid": true,
        "domain": "example.com",
        "mx": {
          "found": true,
          "records": [
            {
              "priority": 10,
              "exchange": "mail.example.com"
            }
          ]
        },
        "a": {
          "found": true,
          "records": ["192.168.1.1"]
        },
        "txt": {
          "found": true,
          "records": ["v=spf1 include:_spf.example.com ~all"],
          "spf": {
            "present": true,
            "record": "v=spf1 include:_spf.example.com ~all"
          },
          "dmarc": {
            "present": false,
            "record": null
          }
        },
        "message": "Domain has valid DNS records"
      },
      "smtp": {
        "isValid": true,
        "message": "SMTP server accepts emails to this address",
        "response": "message-id-123"
      }
    }
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Success Response (Multiple Emails)
```json
{
  "success": true,
  "results": [
    {
      "email": "valid@example.com",
      "verification": [
        // Same format as single email verification
      ]
    }
  ],
  "summary": {
    "total": 3,
    "valid": 2,
    "invalid": 1
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Testing API

### Menggunakan curl
```bash
# Test single email
curl -X POST http://localhost:3000/verify-email \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}'

# Test multiple emails
curl -X POST http://localhost:3000/verify-emails \
  -H "Content-Type: application/json" \
  -d '{"emails": ["test1@example.com", "test2@gmail.com"]}'
```

### Menggunakan Postman atau tool serupa
1. URL: `http://localhost:3000/verify-email`
2. Method: `POST`
3. Headers: `Content-Type: application/json`
4. Body (raw JSON):
```json
{
  "email": "test@example.com"
}
```

## Konfigurasi SMTP (Opsional)

Untuk menggunakan SMTP verification, Anda perlu mengkonfigurasi SMTP credentials:

### Gmail
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password  # Gunakan App Password, bukan password biasa
```

### Outlook/Hotmail
```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_USER=your-email@outlook.com
SMTP_PASS=your-password
```

**Catatan**: Jika tidak mengkonfigurasi SMTP, API akan tetap berfungsi untuk format validation dan DNS validation.

## Troubleshooting

### Error "EAUTH"
- Pastikan menggunakan App Password untuk Gmail
- Pastikan 2FA sudah diaktifkan untuk Gmail
- Cek username dan password sudah benar

### Error "SMTP verification failed"
- Periksa koneksi internet
- Cek apakah SMTP host dan port sudah benar
- Mungkin server SMTP memblokir koneksi dari IP Anda

### DNS Resolution Error
- Periksa koneksi internet
- Domain mungkin memang tidak memiliki MX/A records

## Limitation

- Bulk email verification maksimal 100 email per request
- SMTP verification bisa gagal jika server tujuan memblokir koneksi
- Beberapa email provider (seperti Gmail) memiliki proteksi anti-spam yang ketat
