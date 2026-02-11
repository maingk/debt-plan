from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.routers import auth, accounts, strategies, payments

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="A debt paydown planning application with multiple strategies",
    version="1.0.0",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        settings.frontend_url,
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(accounts.router, prefix="/api/accounts", tags=["Accounts"])
app.include_router(strategies.router, prefix="/api/strategies", tags=["Strategies"])
app.include_router(payments.router, prefix="/api/payments", tags=["Payments"])


@app.get("/")
async def root():
    return {"message": "Debt Paydown Planner API", "version": "1.0.0"}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}
