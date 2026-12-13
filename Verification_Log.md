# InvoiceIQ – Verification and Testing Log

**Project:** InvoiceIQ – AI-Powered Invoice Extraction and Verification System  
**Purpose:** To evaluate invoice extraction accuracy, financial validation, duplicate detection, currency identification, scanned document processing, and human review.

---

## 1. Test Environment

- **Application:** InvoiceIQ
- **Backend:** FastAPI and Python
- **Frontend:** React and Vite
- **Database:** SQLite
- **AI Extraction:** Google Gemini
- **Test File Formats:** Clean digital PDF and scanned PDF
- **Testing Environment:** Local development environment

## 2. Test Cases and Results

### Test Case 1: Clean INR Invoice Extraction

**Invoice:** BLUE PEBBLE OFFICE SUPPLIES  
**Invoice Number:** BPOS-2026-041  
**Invoice Record ID:** 6  
**Input:** Clean digital PDF  
**Evidence:** `test-evidence/01-clean-inr.png`

| Field | Expected Result | Actual Result |
|---|---:|---:|
| Currency | INR | INR |
| Subtotal | 10,000.00 | 10,000.00 |
| GST | 1,800.00 | 1,800.00 |
| Discount | 0.00 | 0.00 |
| Grand Total | 11,800.00 | 11,800.00 |

**Verification:** Extracted values, currency, and both line items were compared with the original invoice PDF.

**Result:** PASSED – The application successfully extracted the invoice information and financial values.

### Test Case 2: USD Invoice Extraction

**Invoice:** NORTHSTAR CLOUD SERVICES  
**Invoice Number:** NCS-USD-8821  
**Invoice Record ID:** 7  
**Input:** Clean digital PDF  
**Evidence:** `test-evidence/02-clean-usd.png`

| Field | Expected Result | Actual Result |
|---|---:|---:|
| Currency | USD | USD |
| Subtotal | 255.00 | 255.00 |
| Sales Tax | 20.40 | 20.40 |
| Discount | 10.40 | 10.40 |
| Grand Total | 265.00 | 265.00 |

**Verification:** Compared the extracted currency, three line items, quantities, unit prices, and financial totals with the original invoice PDF.

**Result:** PASSED – The application successfully identified USD and extracted the invoice information.

### Test Case 3: Scanned INR Invoice Extraction

**Invoice:** RIVERBEND MAINTENANCE WORKS  
**Invoice Number:** RBM/26-119  
**Invoice Record ID:** 8  
**Input:** Scanned PDF  
**Evidence:** `test-evidence/03-scanned-inr.png`

| Field | Expected Result | Actual Result |
|---|---:|---:|
| Currency | INR | INR |
| Subtotal | 7,600.00 | 7,600.00 |
| GST | 1,368.00 | 1,368.00 |
| Grand Total | 8,968.00 | 8,968.00 |

**Verification:** Compared the extracted information with the visible contents of the scanned invoice, including the vendor details, invoice number, currency, financial values, and all three line items.

**Result:** PASSED – The scanned invoice was processed successfully, and the expected information was extracted.

### Test Case 4: Duplicate Invoice Detection

**Vendor:** MATA RANI ENTERPRISES  
**Invoice Number:** H 180  
**Invoice Record IDs:** 1, 2 and 4  
**Input:** Repeated uploads of the same invoice  
**Evidence:**
- `test-evidence/04A-duplicate-detection.png`
- `test-evidence/04B-duplicate-detection.png`

**Test Scenario:** The same invoice details were uploaded multiple times to evaluate whether InvoiceIQ could identify potential duplicate records.

**Expected Result:** Repeated invoice records should be flagged for human review instead of being treated as independent new invoices.

**Actual Result:**

| Invoice Record ID | Duplicate Status | Observation |
|---|---|---|
| 1 | not_duplicate | Original invoice record |
| 2 | potential_duplicate | Potential duplicate identified |
| 4 | potential_duplicate | Potential duplicate identified |

**Verification:** Compared the vendor name, invoice number, invoice date, and total amount across the saved invoice records.

**Result:** PASSED – The application successfully identified the repeated invoice records and flagged them for further review.

### Test Case 5: Financial Calculation Validation

**Vendor:** MATA RANI ENTERPRISES  
**Invoice Number:** H 180  
**Invoice Record ID:** 1  
**Input:** Clean digital PDF containing a small financial discrepancy  
**Evidence:**
- `test-evidence/05A-calculation-warning.png`
- `test-evidence/05B-calculation-warning.png`

**Test Scenario:** Evaluate whether InvoiceIQ identifies a mismatch between the calculated financial amount and the grand total printed on the invoice.

| Field | Amount |
|---|---:|
| Subtotal | 64,720.80 |
| Tax | 11,649.76 |
| Discount | 0.00 |
| Calculated Total | 76,370.56 |
| Invoice Grand Total | 76,371.00 |
| Difference | 0.44 |

**Expected Result:** The application should generate a financial validation warning when the calculated total does not match the invoice grand total.

**Actual Result:** InvoiceIQ generated a financial calculation warning showing a difference of 0.44.

**Verification:** Independently recalculated subtotal + tax − discount and compared the result with the extracted invoice grand total.

**Result:** PASSED – The application successfully detected and displayed the financial discrepancy.

---

## 3. Overall Test Summary

| Test | Scenario | Result |
|---|---|---|
| 1 | Clean INR PDF extraction | Passed |
| 2 | USD invoice extraction | Passed |
| 3 | Scanned INR PDF extraction | Passed |
| 4 | Duplicate invoice detection | Passed |
| 5 | Financial discrepancy detection | Passed |

**Total Test Cases:** 5  
**Passed:** 5  
**Failed:** 0

## 4. Observations

1. InvoiceIQ successfully extracted key invoice information from clean digital PDF documents.
2. The application identified currencies in both INR and USD test invoices.
3. The scanned INR invoice was processed successfully.
4. Duplicate invoice records were identified and flagged for human review.
5. Financial validation detected a discrepancy of 0.44 between the calculated total and the invoice grand total.
6. The application supports human currency verification before an invoice can be accepted for further processing.
7. The human review workflow records the reviewer's decision and relevant review information.
8. Accepting an invoice for processing does not authorize or execute payment.

## 5. Limitations and Future Improvements

- More scanned invoices with different image qualities and layouts should be tested.
- Additional currency formats and international invoice layouts should be evaluated.
- Duplicate detection should be tested with similar but genuinely different invoices to evaluate false-positive cases.
- Production deployment should include authenticated reviewer identities and stronger access controls.
- Further testing should evaluate extraction accuracy across a larger and more diverse invoice dataset.
- Additional testing should evaluate the system under higher upload volumes and concurrent usage.

## 6. Conclusion

The five test cases demonstrate the core capabilities of InvoiceIQ, including invoice data extraction, multi-currency identification, scanned document processing, duplicate detection, and financial validation.

The testing results indicate that the application can assist an accounts team in reducing manual data entry and identifying invoices that require additional attention.

The application also incorporates human currency verification and invoice review controls to support safer invoice processing. However, successful data extraction, duplicate checks, and financial calculations do not establish invoice authenticity or authorize payment.

Final verification and payment authorization must remain with an authorized human reviewer.