
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.invoice import Invoice


def normalize(value):
    """Normalize text for duplicate comparisons."""

    if not value:
        return ""

    return re.sub(r"[^A-Z0-9]", "", value.upper())


def find_duplicate(db: Session, invoice_data):
    """
    Check whether an invoice with the same vendor identity
    and invoice number already exists.

    Returns the matching database record or None.
    """

    current_invoice_number = normalize(
        invoice_data.invoice_number
    )

    current_tax_id = normalize(
        invoice_data.vendor_tax_id
    )

    current_vendor_name = normalize(
        invoice_data.vendor_name
    )

    # Cannot reliably check duplicates without an invoice number
    if not current_invoice_number:
        return None

    # Cannot reliably identify the vendor without either identifier
    if not current_tax_id and not current_vendor_name:
        return None

    # Retrieve existing invoices with an invoice number
    statement = select(Invoice).where(
        Invoice.invoice_number.is_not(None)
    )

    existing_invoices = db.scalars(statement).all()

    for existing in existing_invoices:

        existing_invoice_number = normalize(
            existing.invoice_number
        )

        if existing_invoice_number != current_invoice_number:
            continue

        existing_tax_id = normalize(
            existing.vendor_tax_id
        )

        existing_vendor_name = normalize(
            existing.vendor_name
        )

        # Prefer tax ID when both records have one.
        if current_tax_id and existing_tax_id:
            if current_tax_id == existing_tax_id:
                return existing

        # If either tax ID is missing, compare vendor names.
        elif (
            current_vendor_name
            and existing_vendor_name
            and current_vendor_name == existing_vendor_name
        ):
            return existing

    return None
