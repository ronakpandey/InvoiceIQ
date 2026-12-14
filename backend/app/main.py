
import json
from datetime import datetime, timezone
from pydantic import BaseModel, Field

from fastapi import (
    FastAPI,
    UploadFile,
    File,
    HTTPException,
    Depends
)
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.database import Base, engine, get_db
from app.models.invoice import Invoice
from app.services.invoice_service import process_invoice_upload
from app.services.gemini_service import extract_invoice_data
from app.services.validation_service import validate_invoice_data
from app.services.duplicate_service import find_duplicate
from app.schemas.invoice_schema import InvoiceExtractionResponse


# Create database tables when the application starts.
Base.metadata.create_all(bind=engine)

class InvoiceReviewRequest(BaseModel):
    decision: str
    reviewed_by: str
    comment: str = ""

    class Config:
        str_strip_whitespace = True
class CurrencyVerificationRequest(BaseModel):
    currency: str
    verified_by: str

    class Config:
        str_strip_whitespace = True

app = FastAPI(
    title="AI Invoice Extraction API",
    description="API for extracting and verifying supplier invoices",
    version="1.0.0"
)



# Frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://invoice-iq-nine.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



@app.get("/")
def home():
    return {
        "message": "AI Invoice Extraction API is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "invoice-api"
    }


# Invoice upload, extraction, validation and duplicate detection
@app.post(
    "/api/invoices/upload",
    response_model=InvoiceExtractionResponse
)
async def upload_invoice(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):

    try:
        # STEP 1: Validate uploaded file
        upload_result = await process_invoice_upload(file)

        # STEP 2: Extract invoice information using Gemini
        extracted_data = await run_in_threadpool(
            extract_invoice_data,
            upload_result["file_bytes"],
            upload_result["mime_type"]
        )

        # STEP 3: Validate financial information
        warnings = validate_invoice_data(extracted_data)

        # STEP 4: Check whether this invoice already exists
        existing_invoice = find_duplicate(db, extracted_data)

        duplicate_detected = existing_invoice is not None

        duplicate_invoice_id = (
            existing_invoice.id
            if existing_invoice is not None
            else None
        )

        # STEP 5: Assign duplicate status
        duplicate_status = (
            "potential_duplicate"
            if duplicate_detected
            else "not_duplicate"
        )

        # STEP 6: Save the invoice in SQLite
        invoice_record = Invoice(
            vendor_name=extracted_data.vendor_name,
            vendor_tax_id=extracted_data.vendor_tax_id,
            invoice_number=extracted_data.invoice_number,
            invoice_date=extracted_data.invoice_date,
            total_amount=extracted_data.total_amount,
            currency=extracted_data.currency,
            extracted_data=json.dumps(
                extracted_data.model_dump()
            ),
            warnings=json.dumps(warnings),
            duplicate_status=duplicate_status
        )

        db.add(invoice_record)
        db.commit()
        db.refresh(invoice_record)

        # STEP 7: Return extraction and verification results
        return InvoiceExtractionResponse(
            success=True,
            filename=upload_result["filename"],
            extracted_data=extracted_data,
            warnings=warnings,
            errors=[],
            duplicate_detected=duplicate_detected,
            duplicate_invoice_id=duplicate_invoice_id
        )

    except HTTPException:
        db.rollback()
        raise

    except ValueError as error:
        db.rollback()
        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except RuntimeError as error:
        db.rollback()
        raise HTTPException(
            status_code=502,
            detail=str(error)
        )

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while processing the invoice."
        )

    finally:
        await file.close()


# Retrieve all saved invoices from the database
@app.get("/api/invoices")
def get_invoices(db: Session = Depends(get_db)):

    try:
        invoices = (
            db.query(Invoice)
            .order_by(Invoice.created_at.desc())
            .all()
        )

        invoice_history = []

        for invoice in invoices:
            invoice_history.append({
                "id": invoice.id,
                "vendor_name": invoice.vendor_name,
                "vendor_tax_id": invoice.vendor_tax_id,
                "invoice_number": invoice.invoice_number,
                "invoice_date": invoice.invoice_date,
                "total_amount": (
                    float(invoice.total_amount)
                    if invoice.total_amount is not None
                    else None
                ),
                "currency": invoice.currency,
                "confirmed_currency": invoice.confirmed_currency,
"currency_verification_status": invoice.currency_verification_status,
"currency_verified_by": invoice.currency_verified_by,
"currency_verified_at": (
    invoice.currency_verified_at.isoformat()
    if invoice.currency_verified_at
    else None
),
                "duplicate_status": invoice.duplicate_status,
                "warnings": json.loads(invoice.warnings or "[]"),

                # Human review information
                "review_status": invoice.review_status,
                "review_decision": invoice.review_decision,
                "review_comment": invoice.review_comment,
                "reviewed_by": invoice.reviewed_by,
                "reviewed_at": (
                    invoice.reviewed_at.isoformat()
                    if invoice.reviewed_at
                    else None
                ),

                "created_at": (
                    invoice.created_at.isoformat()
                    if invoice.created_at
                    else None
                )
            })

        return {
            "success": True,
            "total_invoices": len(invoice_history),
            "invoices": invoice_history
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve invoice history."
        )




# Retrieve complete details of one invoice
@app.get("/api/invoices/{invoice_id}")
def get_invoice_details(
    invoice_id: int,
    db: Session = Depends(get_db)
):
    invoice = db.query(Invoice).filter(
        Invoice.id == invoice_id
    ).first()

    if invoice is None:
        raise HTTPException(
            status_code=404,
            detail="Invoice not found."
        )

    return {
        "success": True,
        "invoice": {
            "id": invoice.id,
            "vendor_name": invoice.vendor_name,
            "vendor_tax_id": invoice.vendor_tax_id,
            "invoice_number": invoice.invoice_number,
            "invoice_date": invoice.invoice_date,
            "total_amount": (
                float(invoice.total_amount)
                if invoice.total_amount is not None
                else None
            ),
            "currency": invoice.currency,
            "confirmed_currency": invoice.confirmed_currency,
"currency_verification_status": invoice.currency_verification_status,
"currency_verified_by": invoice.currency_verified_by,
"currency_verified_at": (
    invoice.currency_verified_at.isoformat()
    if invoice.currency_verified_at
    else None
),
            "extracted_data": json.loads(
                invoice.extracted_data or "{}"
            ),
            "warnings": json.loads(invoice.warnings or "[]"),
            "duplicate_status": invoice.duplicate_status,
            "review_status": invoice.review_status,
            "currency": invoice.currency,
"confirmed_currency": invoice.confirmed_currency,
"currency_verification_status": invoice.currency_verification_status,
"currency_verified_by": invoice.currency_verified_by,
"currency_verified_at": (
    invoice.currency_verified_at.isoformat()
    if invoice.currency_verified_at
    else None
),
            "review_decision": invoice.review_decision,
            "review_comment": invoice.review_comment,
            "reviewed_by": invoice.reviewed_by,
            "reviewed_at": (
                invoice.reviewed_at.isoformat()
                if invoice.reviewed_at
                else None
            ),
            "created_at": (
                invoice.created_at.isoformat()
                if invoice.created_at
                else None
            )
        }
    }


# Save a human-confirmed invoice currency
@app.post("/api/invoices/{invoice_id}/currency-verification")
def verify_invoice_currency(
    invoice_id: int,
    verification: CurrencyVerificationRequest,
    db: Session = Depends(get_db)
):
    invoice = db.query(Invoice).filter(
        Invoice.id == invoice_id
    ).first()

    if invoice is None:
        raise HTTPException(
            status_code=404,
            detail="Invoice not found."
        )

    currency = verification.currency.strip().upper()
    reviewer = verification.verified_by.strip()

    if len(currency) != 3 or not currency.isascii() or not currency.isalpha():
        raise HTTPException(
            status_code=422,
            detail="Currency must be a three-letter currency code, such as INR or USD."
        )

    if not reviewer:
        raise HTTPException(
            status_code=422,
            detail="Reviewer name is required."
        )

    
    if invoice.review_status != "pending_review":
        raise HTTPException(
            status_code=409,
            detail="Currency can only be verified while the invoice is pending review."
        )

    invoice.confirmed_currency = currency
    invoice.currency_verification_status = "human_verified"
    invoice.currency_verified_by = reviewer
    invoice.currency_verified_at = datetime.now(timezone.utc)


    try:
        db.commit()
        db.refresh(invoice)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save currency verification."
        )

    return {
        "success": True,
        "message": "Currency verified successfully.",
        "invoice_id": invoice.id,
        "confirmed_currency": invoice.confirmed_currency,
        "currency_verification_status": invoice.currency_verification_status,
        "currency_verified_by": invoice.currency_verified_by,
        "currency_verified_at": (
            invoice.currency_verified_at.isoformat()
            if invoice.currency_verified_at
            else None
        )
    }


# Submit a human review decision
@app.post("/api/invoices/{invoice_id}/review")
def review_invoice(
    invoice_id: int,
    review: InvoiceReviewRequest,
    db: Session = Depends(get_db)
):
    invoice = db.query(Invoice).filter(
        Invoice.id == invoice_id
    ).first()

    if invoice is None:
        raise HTTPException(
            status_code=404,
            detail="Invoice not found."
        )

    decision = review.decision.strip().lower()
    reviewer = review.reviewed_by.strip()

    if decision not in ["accepted", "rejected"]:
        raise HTTPException(
            status_code=422,
            detail="Decision must be accepted or rejected."
        )

    if not reviewer:
        raise HTTPException(
            status_code=422,
            detail="Reviewer name is required."
        )

    if invoice.review_status != "pending_review":
        raise HTTPException(
            status_code=409,
            detail="This invoice has already been reviewed."
        )

    if (
        decision == "accepted"
        and invoice.currency_verification_status != "human_verified"
    ):
        raise HTTPException(
            status_code=409,
            detail="Please verify the invoice currency before accepting it for processing."
        )


    # Require human currency verification before acceptance
    if (
        decision == "accepted"
        and invoice.currency_verification_status != "human_verified"
    ):
        raise HTTPException(
            status_code=409,
            detail="Please verify the invoice currency before accepting it for processing."
        )

    invoice.review_decision = decision
    invoice.review_status = (
        "accepted_for_processing"
        if decision == "accepted"
        else "rejected"
    )

    invoice.reviewed_by = reviewer
    invoice.review_comment = review.comment.strip()
    invoice.reviewed_at = datetime.now(timezone.utc)

    try:
        db.commit()
        db.refresh(invoice)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save the invoice review."
        )

    return {
        "success": True,
        "message": "Invoice review saved successfully.",
        "invoice_id": invoice.id,
        "review_status": invoice.review_status,
        "review_decision": invoice.review_decision,
        "reviewed_by": invoice.reviewed_by,
        "reviewed_at": (
            invoice.reviewed_at.isoformat()
            if invoice.reviewed_at
            else None
        )
    }


# Retrieve review history

@app.get("/api/invoices/{invoice_id}/review")
def get_invoice_review_history(
    invoice_id: int,
    db: Session = Depends(get_db)
):
    invoice = db.query(Invoice).filter(
        Invoice.id == invoice_id
    ).first()

    if invoice is None:
        raise HTTPException(
            status_code=404,
            detail="Invoice not found."
        )

    return {
        "success": True,
        "invoice_id": invoice.id,
        "review_status": invoice.review_status,
        "review_decision": invoice.review_decision,
        "review_comment": invoice.review_comment,
        "reviewed_by": invoice.reviewed_by,
        "reviewed_at": (
            invoice.reviewed_at.isoformat()
            if invoice.reviewed_at
            else None
        ),

        # Currency verification audit details
        "confirmed_currency": invoice.confirmed_currency,
        "currency_verification_status": invoice.currency_verification_status,
        "currency_verified_by": invoice.currency_verified_by,
        "currency_verified_at": (
            invoice.currency_verified_at.isoformat()
            if invoice.currency_verified_at
            else None
        )
    }


