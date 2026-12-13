
from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, Numeric, Text, DateTime

from app.database import Base


class Invoice(Base):

    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)

    # Vendor information
    vendor_name = Column(String(255), nullable=True)
    vendor_tax_id = Column(String(100), nullable=True)

    # Invoice identification
    invoice_number = Column(String(100), nullable=True)
    invoice_date = Column(String(50), nullable=True)

    # Financial information
    total_amount = Column(Numeric(12, 2), nullable=True)

    # Original currency extracted by Gemini
    currency = Column(String(10), nullable=True)

    # Human currency verification
    confirmed_currency = Column(String(10), nullable=True)

    currency_verification_status = Column(
        String(30),
        nullable=False,
        default="pending_verification"
    )

    currency_verified_by = Column(String(255), nullable=True)

    currency_verified_at = Column(DateTime(timezone=True), nullable=True)

    # Complete extracted invoice data
    extracted_data = Column(Text, nullable=False)

    # Validation warnings
    warnings = Column(Text, nullable=False, default="[]")

    # Duplicate detection status
    duplicate_status = Column(
        String(30),
        nullable=False,
        default="not_checked"
    )

    # Human verification fields
    review_status = Column(
        String(30),
        nullable=False,
        default="pending_review"
    )

    review_decision = Column(String(30), nullable=True)
    review_comment = Column(Text, nullable=True)
    reviewed_by = Column(String(255), nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)

    # Record creation time
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )
