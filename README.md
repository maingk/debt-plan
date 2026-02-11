# Debt Paydown Planner

A web application to help you eliminate credit card and loan debt using optimal paydown strategies, with interactive visualizations, balance transfer optimization, and progress tracking.

## Quick Reference: Starting the App

After Docker Desktop is installed and running:

```bash
cd /Users/richard/Projects/debt-plan

# Start all services
docker-compose up -d

# Run database migrations (first time only)
docker-compose exec backend alembic upgrade head

# View logs if needed
docker-compose logs -f

# Stop all services
docker-compose down
```

**Access the app:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Project Structure

```
debt-plan/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI app entry point
│   │   ├── config.py               # Settings and environment variables
│   │   ├── database.py             # Database connection
│   │   ├── models/                 # SQLAlchemy models
│   │   │   ├── user.py
│   │   │   ├── account.py
│   │   │   ├── balance_segment.py
│   │   │   ├── transfer_offer.py
│   │   │   ├── payment.py
│   │   │   └── milestone.py
│   │   ├── schemas/                # Pydantic schemas
│   │   │   ├── user.py
│   │   │   ├── account.py
│   │   │   ├── payment.py
│   │   │   └── strategy.py
│   │   ├── routers/                # API endpoints
│   │   │   ├── auth.py
│   │   │   ├── accounts.py
│   │   │   ├── strategies.py
│   │   │   └── payments.py
│   │   └── services/               # Business logic
│   │       ├── auth_service.py
│   │       ├── excel_parser.py
│   │       ├── calculation_engine.py
│   │       └── strategies/
│   │           ├── base.py
│   │           ├── snowball.py
│   │           ├── avalanche.py
│   │           ├── hybrid.py
│   │           └── custom.py
│   ├── alembic/                    # Database migrations
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/                    # API client functions
│   │   ├── components/             # React components
│   │   ├── hooks/                  # Custom React hooks
│   │   ├── pages/                  # Page components
│   │   ├── utils/                  # Utility functions
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── Dockerfile
├── sample_data/
│   ├── sample_debts.csv            # Sample data for reference
│   └── create_sample_excel.py      # Script to generate Excel template
├── docker-compose.yml
└── .gitignore
```

## Technology Stack

### Backend
- **Framework**: FastAPI (Python)
- **Database**: PostgreSQL
- **ORM**: SQLAlchemy with Alembic migrations
- **Authentication**: JWT tokens with email/password
- **Excel Parsing**: openpyxl + pandas

### Frontend
- **Framework**: React with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **State Management**: React Query

### Infrastructure
- **Containerization**: Docker + Docker Compose
- **Task Queue**: Celery + Redis (for future email notifications)

## Paydown Strategies

| Strategy | Description |
|----------|-------------|
| **Snowball** | Pay off smallest balances first for psychological wins |
| **Avalanche** | Pay off highest interest rates first (mathematically optimal) |
| **Hybrid** | Clear small debts first, then switch to avalanche |
| **Custom** | User-defined priority ordering |

## Getting Started

### Prerequisites
- Docker and Docker Compose
- (Optional) Python 3.12+ and Node.js 20+ for local development

### Installing Docker on macOS

1. Go to https://www.docker.com/products/docker-desktop/
2. Download "Docker Desktop for Mac" (choose Apple Silicon or Intel based on your Mac)
3. Open the downloaded `.dmg` file and drag Docker to Applications
4. Launch Docker from Applications
5. **If prompted to install Rosetta**: Click Yes - this is Apple's official translation layer that lets Intel-based software run on Apple Silicon Macs (M1/M2/M3/M4). It's safe and commonly needed for development tools.
6. Wait for Docker to finish starting (whale icon in menu bar shows "Docker Desktop is running")

### Quick Start with Docker

1. **Clone and navigate to the project:**
   ```bash
   cd /Users/richard/Projects/debt-plan
   ```

2. **Create environment file:**
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

3. **Start all services:**
   ```bash
   docker-compose up -d
   ```

4. **Run database migrations:**
   ```bash
   docker-compose exec backend alembic upgrade head
   ```

5. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/docs

### Local Development (without Docker)

#### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Start PostgreSQL and Redis locally, then:
cp .env.example .env
# Edit .env with your database credentials

alembic upgrade head
uvicorn app.main:app --reload
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Excel Import Format

Create an Excel file (.xlsx) with the following columns:

| Column | Required | Description | Example |
|--------|----------|-------------|---------|
| account_name | Yes | Display name | "Chase Sapphire" |
| account_type | Yes | "credit_card" or "personal_loan" | "credit_card" |
| balance | Yes | Current total balance | 5000 |
| interest_rate | Yes | APR (decimal or percentage) | 0.2299 or 22.99 |
| credit_limit | No | For credit cards | 10000 |
| minimum_payment | No | Monthly minimum | 100 |
| fixed_payment | No | For loans with fixed payments | 350 |
| promo_balance | No | Portion at promotional rate | 3000 |
| promo_rate | No | Promotional APR | 0 |
| promo_expires | No | Date promo ends | 2025-07-15 |
| transfer_offer_rate | No | Available BT promotional rate | 0 |
| transfer_offer_months | No | BT promo duration | 18 |
| transfer_offer_fee | No | BT fee percentage | 0.03 |

See `sample_data/sample_debts.csv` for a complete example.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - Login and get JWT token
- `GET /api/auth/me` - Get current user info

### Accounts
- `GET /api/accounts/` - List all accounts
- `POST /api/accounts/` - Create account
- `GET /api/accounts/{id}` - Get account details
- `PATCH /api/accounts/{id}` - Update account
- `DELETE /api/accounts/{id}` - Delete account
- `POST /api/accounts/upload` - Upload Excel file

### Strategies
- `POST /api/strategies/calculate` - Calculate single strategy projection
- `POST /api/strategies/compare` - Compare all strategies
- `GET /api/strategies/types` - List available strategies

### Payments
- `GET /api/payments/plans` - List payment plans
- `POST /api/payments/plans` - Create payment plan
- `GET /api/payments/actual` - List actual payments
- `POST /api/payments/actual` - Record actual payment

## Future Enhancements (Phase 2+)

- [ ] Balance transfer optimization recommendations
- [ ] Email notifications (payment reminders, milestones)
- [ ] Plan vs. actual comparison visualizations
- [ ] Export plans to PDF/Excel
- [ ] Mobile-responsive design improvements
- [ ] Promo rate expiration warnings

## Environment Variables

### Backend (.env)
```
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/debtplan
DATABASE_URL_SYNC=postgresql://postgres:postgres@localhost:5432/debtplan
SECRET_KEY=your-secret-key-here
REDIS_URL=redis://localhost:6379/0
SENDGRID_API_KEY=your-sendgrid-key
FROM_EMAIL=noreply@debtplan.app
FRONTEND_URL=http://localhost:3000
DEBUG=true
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:8000
```

## License

Private project - All rights reserved.
