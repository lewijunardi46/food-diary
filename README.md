# Food Diary

Aplikasi food diary dengan frontend di GitHub Pages dan backend Node.js di Render/Railway, database DynamoDB AWS.

## Struktur Project

```
food-diary/
├── frontend/               ← Deploy ke GitHub Pages
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── config.js       ← ⚠️ Isi API_BASE dengan URL backend
│       ├── api.js
│       └── app.js
├── backend/                ← Deploy ke Render / Railway
│   ├── server.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── diary.js
│   │   └── targets.js
│   ├── middleware/auth.js
│   └── lib/dynamo.js
├── setup-dynamo.js         ← Jalankan sekali untuk buat tabel
├── package.json
└── .env.example
```

---

## Setup Pertama Kali

### 1. Clone & install

```bash
git clone https://github.com/username/food-diary.git
cd food-diary
npm install
```

### 2. Buat tabel DynamoDB

Salin `.env.example` ke `.env` lalu isi credential AWS:

```bash
cp .env.example .env
# Edit .env dengan AWS key kamu
node setup-dynamo.js
```

Tabel yang dibuat:
- `food_diary_users`
- `food_diary_targets`
- `food_diary_entries`

### 3. Deploy backend ke Render

1. Buka [render.com](https://render.com) → New Web Service → Connect repo ini
2. **Build Command:** `npm install`
3. **Start Command:** `node backend/server.js`
4. Tambahkan Environment Variables:

| Key | Value |
|-----|-------|
| `AWS_REGION` | `ap-southeast-1` |
| `AWS_ACCESS_KEY_ID` | *(dari AWS IAM)* |
| `AWS_SECRET_ACCESS_KEY` | *(dari AWS IAM)* |
| `JWT_SECRET` | *(string random panjang)* |
| `FRONTEND_ORIGIN` | `https://username.github.io` |

5. Setelah deploy, copy URL backend (cth: `https://food-diary-api.onrender.com`)

### 4. Set URL backend di frontend

Edit `frontend/js/config.js`:

```js
const CONFIG = {
  API_BASE: "https://food-diary-api.onrender.com", // ← URL Render kamu
};
```

### 5. Deploy frontend ke GitHub Pages

1. Push ke branch `main`
2. GitHub Actions otomatis deploy `frontend/` ke GitHub Pages
3. Aktifkan di: Settings → Pages → Source: **GitHub Actions**

---

## API Endpoints

| Method | Path | Auth | Deskripsi |
|--------|------|------|-----------|
| POST | `/api/auth/register` | ❌ | Daftar akun baru |
| POST | `/api/auth/login` | ❌ | Login, dapat JWT |
| GET | `/api/me` | ✅ | Profil user |
| GET | `/api/diary?date=YYYY-MM-DD` | ✅ | Ambil diary 1 hari |
| GET | `/api/diary` | ✅ | List 30 diary terakhir |
| POST | `/api/diary` | ✅ | Simpan/update diary |
| DELETE | `/api/diary?date=YYYY-MM-DD` | ✅ | Hapus diary 1 hari |
| GET | `/api/targets` | ✅ | Semua target nutrisi |
| POST | `/api/targets` | ✅ | Tambah target baru |
| GET | `/api/health` | ❌ | Health check |

---

## AWS IAM Policy (minimal)

Buat IAM user khusus dengan policy berikut:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": [
      "dynamodb:PutItem",
      "dynamodb:GetItem",
      "dynamodb:Query",
      "dynamodb:DeleteItem",
      "dynamodb:CreateTable",
      "dynamodb:ListTables"
    ],
    "Resource": "arn:aws:dynamodb:ap-southeast-1:*:table/food_diary_*"
  }]
}
```

---

## Local Development

```bash
# Backend
cp .env.example .env   # isi credential
npm run dev            # berjalan di http://localhost:3000

# Frontend
# Buka frontend/index.html langsung di browser
# atau pakai live server VS Code
```
