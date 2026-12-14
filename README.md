\# InvoiceIQ: Ronak Pandey



\## The problem, in my words



Accounts teams receive a large number of supplier invoices in different formats, including digital PDFs and scanned documents. Manually entering invoice information into records takes time and can lead to incorrect entries, missed discrepancies, and duplicate payments.



InvoiceIQ is an AI-powered invoice extraction and verification system designed to assist accounts teams with this process.



The application uses Google Gemini to extract important invoice information, including vendor details, invoice numbers, dates, currencies, line items, taxes, discounts, and totals.



It also performs financial calculation checks, identifies potential duplicate invoices, and provides a human review workflow.



The purpose is to reduce repetitive data entry and highlight invoices that require additional attention. The application does not independently authorize or execute payments.



\## Questions I asked (and the answers), and questions I'd still ask



During development, I considered the following questions:



1\. \*\*Should the application support scanned invoices?\*\*  

&#x20;  Yes. The application should process both digital PDFs and scanned invoice documents.



2\. \*\*Should the system automatically approve invoices after extraction?\*\*  

&#x20;  No. Extracted information must be reviewed by a human before further processing.



3\. \*\*How should duplicate invoices be handled?\*\*  

&#x20;  The application should identify potential duplicates using invoice information such as vendor name, invoice number, invoice date, and total amount.



4\. \*\*Should multiple currencies be supported?\*\*  

&#x20;  Yes. The application should identify currencies such as INR and USD without assuming that every invoice uses the same currency.



5\. \*\*What should happen when financial calculations do not match?\*\*  

&#x20;  The application should generate a warning so that the accounts team can investigate the discrepancy.



Questions that would still need clarification in a real council deployment:



\- Which accounting or financial management system should receive approved invoice information?

\- What are the organisation's official invoice approval and payment authorisation rules?

\- Which staff members should have permission to review and approve invoices?

\- What retention and data protection policies apply to supplier invoices?



\## Assumptions I made



\- Invoices are uploaded by an accounts team member.

\- PDF, PNG, JPG, and JPEG invoice files are supported.

\- The maximum upload size is 10 MB.

\- Google Gemini is used for AI-based information extraction.

\- Extracted information may contain errors and must be checked against the original invoice.

\- Financial validation checks are intended to identify calculation discrepancies, not establish invoice authenticity.

\- Duplicate detection identifies potential duplicates and requires human investigation.

\- A human reviewer must verify the invoice currency before accepting an invoice for processing.

\- Accepting an invoice for processing does not authorise or execute payment.

\- SQLite is used as the database for this prototype.

\- Reviewer identity is entered manually; production deployment would require proper authentication and access control.



\## What I built and how to run it



\### Main features



1\. \*\*Invoice Upload:\*\* Upload supported invoice documents through the web interface.

2\. \*\*AI-Based Extraction:\*\* Google Gemini extracts vendor information, invoice details, line items, currency, and financial values.

3\. \*\*Financial Validation:\*\* Checks invoice calculations and generates warnings when discrepancies are detected.

4\. \*\*Duplicate Detection:\*\* Identifies potential duplicate invoices using available invoice information.

5\. \*\*Currency Verification:\*\* Allows a human reviewer to confirm the invoice currency.

6\. \*\*Human Review:\*\* Supports accepting or rejecting invoices for further processing.

7\. \*\*Invoice History:\*\* Stores uploaded invoice records in SQLite and provides access to saved invoice information.

8\. \*\*Review Tracking:\*\* Stores reviewer information and review decisions.



\### Technology stack



| Component | Technology |

|---|---|

| Frontend | React, Vite, JavaScript |

| Backend | Python, FastAPI |

| AI extraction | Google Gemini |

| Database | SQLite |

| ORM | SQLAlchemy |

| Document processing | PyMuPDF, Pillow |

| API testing | FastAPI Swagger UI |

| Version control | Git and GitHub |



\### Project structure



```text

invoice-ai-tool/

│

├── backend/

│   ├── app/

│   │   ├── models/

│   │   ├── schemas/

│   │   ├── services/

│   │   ├── database.py

│   │   └── main.py

│   ├── migrate\_currency\_fields.py

│   ├── migrate\_review\_fields.py

│   └── .env

│

├── frontend/

│   ├── public/

│   ├── src/

│   ├── package.json

│   └── vite.config.js

│

├── test-evidence/

│   ├── 01-clean-inr.png

│   ├── 02-clean-usd.png

│   ├── 03-scanned-inr.png

│   ├── 04A-duplicate-detection.png

│   ├── 04B-duplicate-detection.png

│   ├── 05A-calculation-warning.png

│   └── 05B-calculation-warning.png

│

├── Verification\_Log.md

├── .gitignore

└── README.md

```



\### Prerequisites



\- Python installed

\- Node.js and npm installed

\- Git installed

\- Google Gemini API key



\### Backend setup



Open a terminal in the project root.



```powershell

cd backend



python -m venv .venv



.\\.venv\\Scripts\\Activate.ps1

```



Install the backend dependencies:



```powershell

python -m pip install fastapi "uvicorn\[standard]" google-genai python-multipart python-dotenv pydantic pymupdf pillow sqlalchemy

```



Create a `.env` file inside the `backend` folder and configure your Gemini credentials:



```env

GEMINI\_API\_KEY=your\_gemini\_api\_key

GEMINI\_MODEL=your\_configured\_gemini\_model

```



Replace the placeholder values with your own configuration. Never commit the actual API key to GitHub.



Start the backend:



```powershell

python -m uvicorn app.main:app --reload --port 8000

```



Backend URL:



`http://localhost:8000`



API documentation:



`http://localhost:8000/docs`



\### Frontend setup



Open a second terminal:



```powershell

cd frontend



npm install



npm run dev

```



Frontend URL:



`http://localhost:5173`



Keep both backend and frontend servers running while using the application.



\## How I checked it works



I tested the application using five invoice scenarios:



1\. Clean INR invoice extraction.

2\. USD invoice extraction.

3\. Scanned INR invoice extraction.

4\. Duplicate invoice detection.

5\. Financial calculation discrepancy detection.



The extracted information was compared with the original invoice documents. Duplicate records were checked against saved invoice information, and financial calculations were independently verified.



The testing results and supporting screenshots are available in:



\- `Verification\_Log.md`

\- `test-evidence/`



The application also includes human currency verification and invoice review controls. An invoice cannot be newly accepted for processing through the review endpoint until its currency has been human-verified.



These tests demonstrate the implemented functionality but do not establish invoice authenticity or payment authorisation.



\## How I used AI tools



Google Gemini was used within the application to extract structured information from invoice documents.



ChatGPT and other AI-assisted development tools were used during development for:



\- Understanding project requirements and planning the application architecture.

\- Guidance on backend and frontend implementation.

\- Debugging errors and understanding API behaviour.

\- Improving invoice extraction and validation workflows.

\- Preparing documentation and test scenarios.



AI-generated extraction results were checked against the original invoice documents. AI assistance was not treated as a replacement for human verification.



\## What I'd do next with more time



\- Add secure authentication and role-based access control.

\- Integrate with an accounting or financial management system.

\- Improve extraction accuracy for low-quality scanned documents.

\- Expand duplicate detection to reduce false positives.

\- Add more comprehensive automated backend and frontend tests.

\- Improve audit logging and reviewer activity tracking.

\- Deploy the application using a production-ready hosting environment.

\- Evaluate performance with a larger and more diverse invoice dataset.



## Demo: InvoiceIQ Project Demonstration

Watch the 4–5 minute project demonstration:

[**Watch InvoiceIQ Demo Video**](https://drive.google.com/file/d/1rsxtq0TuxQ5X049WcNgxYorKO3ETagmO/view?usp=drive_link)

The demonstration covers invoice upload, AI-powered data extraction, financial validation, duplicate detection, human currency verification, and invoice review.



GitHub Repository: https://github.com/ronakpandey/InvoiceIQ



