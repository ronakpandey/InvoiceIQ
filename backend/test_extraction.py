
from pathlib import Path

from app.services.gemini_service import extract_invoice_data

invoice_path = Path("test_invoices/sample_invoice.pdf")

if not invoice_path.exists():
    raise FileNotFoundError(
        f"Invoice not found: {invoice_path}"
    )

with open(invoice_path, "rb") as file:
    file_bytes = file.read()

print("Sending invoice to Gemini...")

result = extract_invoice_data(
    file_bytes=file_bytes,
    mime_type="application/pdf"
)

print("\nExtracted Invoice Data:\n")
print(result.model_dump_json(indent=4))
