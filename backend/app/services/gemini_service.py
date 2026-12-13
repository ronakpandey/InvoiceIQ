
import os
import json
import re

from dotenv import load_dotenv
from google import genai
from google.genai import types

from app.schemas.invoice_schema import InvoiceData


# Load environment variables from backend/.env
load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")
MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

if not API_KEY:
    raise ValueError(
        "GEMINI_API_KEY is missing. Check your backend/.env file."
    )

# Initialize Gemini client
client = genai.Client(api_key=API_KEY)


INVOICE_PROMPT = """
You are an invoice data extraction assistant.

Analyze the attached supplier invoice carefully.

Extract the following information:

1. Vendor name, address and tax ID.
2. Invoice number.
3. Invoice date and due date.
4. Customer name.
5. Currency.
6. Subtotal.
7. Tax amount.
8. Discount.
9. Total amount.
10. All individual line items:
    - Description
    - Quantity
    - Unit price
    - Tax rate
    - Line amount
11. Payment terms.
12. Additional notes.

IMPORTANT RULES:

- Extract only information visible in the invoice.
- Never invent missing information.
- Use null for missing or unreadable fields.
- Preserve invoice numbers exactly as printed.
- Return dates in YYYY-MM-DD format when unambiguous.
- Use numeric values for monetary amounts.
- Do not assume the currency if it is not identifiable.
- Include every readable line item.
- Do not calculate or guess missing amounts.
- If information is unclear, use null.

Return ONLY valid JSON.

Use this exact JSON structure:

{
    "vendor_name": null,
    "vendor_address": null,
    "vendor_tax_id": null,
    "invoice_number": null,
    "invoice_date": null,
    "due_date": null,
    "customer_name": null,
    "currency": null,
    "subtotal": null,
    "tax_amount": null,
    "discount": null,
    "total_amount": null,
    "line_items": [
        {
            "description": null,
            "quantity": null,
            "unit_price": null,
            "tax_rate": null,
            "amount": null
        }
    ],
    "payment_terms": null,
    "notes": null
}
"""


def extract_invoice_data(
    file_bytes: bytes,
    mime_type: str
) -> InvoiceData:
    """
    Send an invoice PDF or image to Gemini
    and return structured invoice information.
    """

    supported_types = {
        "application/pdf",
        "image/png",
        "image/jpeg"
    }

    if mime_type not in supported_types:
        raise ValueError("Unsupported invoice MIME type.")

    try:
        invoice_part = types.Part.from_bytes(
            data=file_bytes,
            mime_type=mime_type
        )

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=[
                INVOICE_PROMPT,
                invoice_part
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0
            )
        )

        response_text = response.text

        if not response_text:
            raise ValueError(
                "Gemini returned an empty response."
            )

        # Remove optional Markdown JSON formatting
        response_text = response_text.strip()

        response_text = re.sub(
            r"^```(?:json)?\s*",
            "",
            response_text
        )

        response_text = re.sub(
            r"\s*```$",
            "",
            response_text
        )

        extracted_json = json.loads(response_text)

        # Validate the extracted data using Pydantic
        invoice = InvoiceData.model_validate(extracted_json)

        return invoice

    except json.JSONDecodeError as error:
        raise ValueError(
            "Gemini returned invalid JSON."
        ) from error

    except Exception as error:
        raise RuntimeError(
            f"Invoice extraction failed: {error}"
        ) from error
