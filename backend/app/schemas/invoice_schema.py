
from typing import Optional
from pydantic import BaseModel, Field, field_validator



class InvoiceLineItem(BaseModel):
    description: Optional[str] = None
    quantity: Optional[float] = None
    unit_price: Optional[float] = None
    tax_rate: Optional[float] = None
    amount: Optional[float] = None

    @field_validator("tax_rate", mode="before")
    @classmethod
    def normalize_tax_rate(cls, value):
        if value is None or value == "":
            return None

        if isinstance(value, str):
            value = value.strip().replace("%", "").replace(",", "")

        return float(value)



class InvoiceData(BaseModel):
    # Vendor information
    vendor_name: Optional[str] = None
    vendor_address: Optional[str] = None
    vendor_tax_id: Optional[str] = None

    # Invoice identification
    invoice_number: Optional[str] = None
    invoice_date: Optional[str] = None
    due_date: Optional[str] = None

    # Customer information
    customer_name: Optional[str] = None

    # Financial information
    currency: Optional[str] = None
    subtotal: Optional[float] = None
    tax_amount: Optional[float] = None
    discount: Optional[float] = None
    total_amount: Optional[float] = None

    # Individual products or services
    line_items: list[InvoiceLineItem] = Field(
        default_factory=list
    )

    # Additional information
    payment_terms: Optional[str] = None
    notes: Optional[str] = None



class InvoiceExtractionResponse(BaseModel):
    success: bool
    filename: str
    extracted_data: Optional[InvoiceData] = None
    warnings: list[str] = Field(default_factory=list)
    errors: list[str] = Field(default_factory=list)

    # Duplicate detection information
    duplicate_detected: bool = False
    duplicate_invoice_id: Optional[int] = None
