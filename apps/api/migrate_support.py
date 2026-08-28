import asyncio
from sqlalchemy import text
from app.database import engine, Base
import app.domain.models  # load all models

async def main():
    async with engine.begin() as conn:
        print("Creating new tables...")
        await conn.run_sync(Base.metadata.create_all)
        print("Altering tenants columns...")
        await conn.execute(text("ALTER TABLE tenants ADD COLUMN IF NOT EXISTS subscription_tier VARCHAR(50) DEFAULT 'pro'"))
        await conn.execute(text("ALTER TABLE tenants ADD COLUMN IF NOT EXISTS subscription_status VARCHAR(50) DEFAULT 'active'"))
        await conn.execute(text("ALTER TABLE tenants ADD COLUMN IF NOT EXISTS monthly_spend DOUBLE PRECISION DEFAULT 0.0"))
        print("Schema updated successfully!")

if __name__ == "__main__":
    asyncio.run(main())
