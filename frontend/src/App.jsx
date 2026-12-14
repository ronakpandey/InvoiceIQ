
import { useEffect, useRef, useState } from "react";
import "./App.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const API_URL = `${API_BASE_URL}/api/invoices/upload`;

function App() {
  const fileInput = useRef(null);

  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const [processStatus, setProcessStatus] = useState("idle");
  const [activePage, setActivePage] = useState("dashboard");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  // Invoice details and human review
const [selectedInvoice, setSelectedInvoice] = useState(null);
const [detailLoading, setDetailLoading] = useState(false);
const [detailError, setDetailError] = useState("");

const [reviewerName, setReviewerName] = useState("");
const [reviewComment, setReviewComment] = useState("");
const [reviewLoading, setReviewLoading] = useState(false);
const [reviewMessage, setReviewMessage] = useState("");

const [currencyCode, setCurrencyCode] = useState("");
const [currencyVerificationLoading, setCurrencyVerificationLoading] = useState(false);
const [currencyVerificationMessage, setCurrencyVerificationMessage] = useState("");

  // Load saved invoice records from the backend database.
  const loadInvoiceHistory = async () => {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const response = await fetch(`${API_BASE_URL}/api/invoices`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.detail || "Unable to load invoice history.");
      }

      setInvoices(data.invoices || []);
    } catch (err) {
      setHistoryError(err.message || "Unable to load invoice history.");
    } finally {
      setHistoryLoading(false);
    }
  };
  // Fetch complete details of a selected invoice.
const openInvoiceDetails = async (invoiceId) => {
  setDetailLoading(true);
  setDetailError("");
  setSelectedInvoice(null);
  setReviewMessage("");
  setReviewerName("");
  setReviewComment("");
  setCurrencyCode("");
setCurrencyVerificationMessage("");

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/invoices/${invoiceId}`
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.detail || "Unable to load invoice details.");
    }

    // Also retrieve the saved review information.
    const reviewResponse = await fetch(
      `${API_BASE_URL}/api/invoices/${invoiceId}/review`
    );

    const reviewData = await reviewResponse.json();

    if (!reviewResponse.ok || !reviewData.success) {
      throw new Error(
        reviewData.detail || "Unable to load review history."
      );
    }

    setSelectedInvoice({
      ...data.invoice,
      ...reviewData,
    });
  } catch (err) {
    setDetailError(err.message);
  } finally {
    setDetailLoading(false);
  }
};
// Submit an accept or reject decision.
const submitInvoiceReview = async (decision) => {
  if (!selectedInvoice || reviewLoading) return;

  if (!reviewerName.trim()) {
    setReviewMessage("Please enter the reviewer's name.");
    return;
  }

  setReviewLoading(true);
  setReviewMessage("");

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/invoices/${selectedInvoice.id}/review`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          decision,
          reviewed_by: reviewerName.trim(),
          comment: reviewComment.trim(),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.detail || "Unable to save review.");
    }

    setReviewMessage(
      decision === "accepted"
        ? "Invoice accepted for processing."
        : "Invoice rejected successfully."
    );

    await loadInvoiceHistory();

    // Refresh the invoice details and review history.
    const detailResponse = await fetch(
      `${API_BASE_URL}/api/invoices/${selectedInvoice.id}`
    );

    const detailData = await detailResponse.json();

    const reviewResponse = await fetch(
      `${API_BASE_URL}/api/invoices/${selectedInvoice.id}/review`
    );

    const reviewData = await reviewResponse.json();

    if (detailResponse.ok && reviewResponse.ok) {
      setSelectedInvoice({
        ...detailData.invoice,
        ...reviewData,
      });
    }
  } catch (err) {
    setReviewMessage(err.message);
  } finally {
    setReviewLoading(false);
  }
};
// Submit human currency verification.
const verifyInvoiceCurrency = async () => {
  if (!selectedInvoice || currencyVerificationLoading) return;

  if (!reviewerName.trim()) {
    setCurrencyVerificationMessage("Please enter the reviewer's name first.");
    return;
  }

  const normalizedCurrency = currencyCode.trim().toUpperCase();

  if (!/^[A-Z]{3}$/.test(normalizedCurrency)) {
    setCurrencyVerificationMessage(
      "Enter a valid three-letter currency code, such as INR or USD."
    );
    return;
  }

  setCurrencyVerificationLoading(true);
  setCurrencyVerificationMessage("");

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/invoices/${selectedInvoice.id}/currency-verification`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currency: normalizedCurrency,
          verified_by: reviewerName.trim(),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.detail || "Unable to verify invoice currency."
      );
    }

    setSelectedInvoice((previousInvoice) => ({
      ...previousInvoice,
      confirmed_currency: data.confirmed_currency,
      currency_verification_status: data.currency_verification_status,
      currency_verified_by: data.currency_verified_by,
      currency_verified_at: data.currency_verified_at,
    }));

    setCurrencyCode(normalizedCurrency);
    setCurrencyVerificationMessage("Currency verified successfully.");

    await loadInvoiceHistory();
  } catch (err) {
    setCurrencyVerificationMessage(
      err.message || "Unable to verify invoice currency."
    );
  } finally {
    setCurrencyVerificationLoading(false);
  }
};
  useEffect(() => {
    loadInvoiceHistory();
  }, []);

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      setError("Please upload a PDF, PNG or JPG invoice.");
      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected file is empty.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("File size must be less than 10 MB.");
      return;
    }

    setFile(selectedFile);
    setResult(null);
    setError("");
    setProcessStatus("idle");
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    handleFile(event.dataTransfer.files[0]);
  };

  const handleUpload = async () => {
    if (!file || loading) return;

    setLoading(true);
    setError("");
    setResult(null);
    setProcessStatus("uploading");

    try {
      const formData = new FormData();

      formData.append("file", file);

      const response = await fetch(API_URL, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        const message =
          typeof data.detail === "string"
            ? data.detail
            : "Invoice processing failed.";

        throw new Error(message);
      }

      if (!data.success || !data.extracted_data) {
        throw new Error("No invoice data was returned.");
      }

      setResult(data);
      setProcessStatus("success");

      // Refresh the persistent invoice list after saving the upload.
      await loadInvoiceHistory();

    } catch (err) {
      setError(
        err.message || "Unable to connect to the invoice server."
      );
      setProcessStatus("error");

    } finally {
      setLoading(false);
    }
  };

  const removeFile = () => {
    setFile(null);
    setResult(null);
    setError("");
    setProcessStatus("idle");

    if (fileInput.current) {
      fileInput.current.value = "";
    }
  };

  const formatSize = (size) => {
    return (size / (1024 * 1024)).toFixed(2) + " MB";
  };

  const formatAmount = (value) => {
    if (value === null || value === undefined || value === "") {
      return "Not available";
    }

    return Number(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };
  const getInvoiceStatusLabel = (item) => {
  if (item.review_status === "accepted_for_processing") {
    return "Accepted for Processing";
  }

  if (item.review_status === "rejected") {
    return "Rejected";
  }

  if (item.review_status === "pending_review") {
    if (item.duplicate_status === "potential_duplicate") {
      return "Pending Review - Duplicate";
    }

    if ((item.warnings || []).length > 0) {
      return "Pending Review - Warning";
    }

    return "Pending Review";
  }

  return "Status Unavailable";
};

const getInvoiceStatusClass = (item) => {
  if (item.review_status === "accepted_for_processing") {
    return "verified";
  }

  return "review";
};

  const getProcessLabel = (step) => {
    if (processStatus === "error") {
      return step === 1 ? "Failed" : "Waiting";
    }

    if (processStatus === "success") {
      if (step === 1 || step === 2) return "Completed";
      if (step === 3) return "Ready";
      return "Awaiting Review";
    }

    if (processStatus === "uploading") {
      if (step === 1) return "Processing";
      if (step === 2) return "In Progress";
    }

    return "Waiting";
  };

  const invoice = result?.extracted_data;
  const validationWarnings = result?.warnings ?? [];
  const validationPassed = Boolean(result) && validationWarnings.length === 0;
  const validationStatus = validationPassed
    ? "Calculation Checks Passed"
    : "Needs Review";

  const pendingReviewCount = invoices.filter(
  (item) => item.review_status === "pending_review"
).length;

  const duplicateCount = invoices.filter(
    (item) => item.duplicate_status === "potential_duplicate"
  ).length;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">I</div>
          <div>
            <h2>InvoiceIQ</h2>
            <span>Smart Invoice Processing</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          <button type="button" className={`nav-item ${activePage === "dashboard" ? "active" : ""}`} onClick={() => setActivePage("dashboard")}>
            <span>▦</span> Dashboard
          </button>
          <button type="button" className={`nav-item ${activePage === "all" ? "active" : ""}`} onClick={() => setActivePage("all")}>
            <span>▤</span> All Invoices
          </button>
          <button type="button" className={`nav-item ${activePage === "pending" ? "active" : ""}`} onClick={() => setActivePage("pending")}>
            <span>◷</span> Pending Review
          </button>
          <button type="button" className={`nav-item ${activePage === "duplicates" ? "active" : ""}`} onClick={() => setActivePage("duplicates")}>
            <span>⚠</span> Duplicates
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="nav-item">
            <span>⚙</span> Settings
          </div>

          <div className="user-profile">
            <div className="avatar">AP</div>
            <div>
              <strong>Accounts Team</strong>
              <span>Administrator</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace / {activePage === "dashboard" ? "Dashboard" : activePage === "all" ? "All Invoices" : activePage === "pending" ? "Pending Review" : "Duplicates"}</span>
            <h1>{activePage === "dashboard" ? "Invoice Dashboard" : activePage === "all" ? "All Invoices" : activePage === "pending" ? "Pending Human Review" : "Potential Duplicates"}</h1>
            <p>{activePage === "dashboard" ? "Manage, extract and verify supplier invoices." : activePage === "all" ? "Browse and search all invoices saved in your database." : activePage === "pending" ? "Invoices that need a human check before further processing." : "Invoices matching an existing supplier invoice record."}</p>
          </div>

          <div className="top-actions">
            <span className="system-status">
              <span className="status-dot"></span>
              System Online
            </span>
            <div className="avatar">AP</div>
          </div>
        </header>

        {activePage === "dashboard" ? (
          <>
        <section className="stats">
          <div className="stat-card">
            <span>Total Invoices Stored</span>
            <h2>{invoices.length}</h2>
            <small>Saved in the database</small>
          </div>

          <div className="stat-card">
            <span>Pending Human Review</span>
            <h2>{pendingReviewCount}</h2>
            <small className="warning-text">Warnings or duplicates flagged</small>
          </div>

          <div className="stat-card">
            <span>Successful Extractions</span>
            <h2>{invoices.length}</h2>
            <small className="success-text">Saved extraction records</small>
          </div>

          <div className="stat-card">
            <span>Duplicates Checked</span>
            <h2>{duplicateCount}</h2>
            <small className="danger-text">Potential duplicates detected</small>
          </div>
        </section>

        <section className="content-grid">
          <div className="panel upload-panel">
            <div className="section-heading">
              <div>
                <h2>Upload Invoice</h2>
                <p>Upload a supplier invoice for AI-powered extraction.</p>
              </div>
              <span className="step-tag">STEP 01</span>
            </div>

            <div
              className={`dropzone ${dragging ? "dragging" : ""} ${
                loading ? "disabled-dropzone" : ""
              }`}
              onDragOver={(event) => {
                event.preventDefault();
                if (!loading) setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => {
                if (!loading) fileInput.current?.click();
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (
                  !loading &&
                  (event.key === "Enter" || event.key === " ")
                ) {
                  event.preventDefault();
                  fileInput.current?.click();
                }
              }}
            >
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                hidden
                disabled={loading}
                onChange={(event) => {
                  handleFile(event.target.files[0]);
                  event.target.value = "";
                }}
              />

              <div className="upload-icon">↑</div>

              <h3>Drag and drop your invoice here</h3>
              <p>or click to browse files</p>

              <button
                type="button"
                className="browse-btn"
                disabled={loading}
                onClick={(event) => {
                  event.stopPropagation();
                  fileInput.current?.click();
                }}
              >
                Browse Files
              </button>

              <span className="file-info">
                PDF, PNG, JPG or JPEG · Maximum 10 MB
              </span>
            </div>

            {file && (
              <div className="selected-file">
                <div className="file-icon">
                  {file.type === "application/pdf" ? "PDF" : "IMG"}
                </div>

                <div className="file-details">
                  <strong>{file.name}</strong>
                  <span>{formatSize(file.size)}</span>
                </div>

                <button
                  className="remove-btn"
                  disabled={loading}
                  onClick={removeFile}
                >
                  Remove
                </button>
              </div>
            )}

            {file && !result && (
              <button
                className="extract-btn"
                onClick={handleUpload}
                disabled={loading}
              >
                {loading
                  ? "Processing invoice with Gemini..."
                  : "Extract Invoice Data"}
              </button>
            )}

            {loading && (
              <div className="loading-message">
                <span className="spinner"></span>
                Gemini is analyzing your invoice. Please wait...
              </div>
            )}

            {error && (
              <div className="error-message" role="alert">
                <strong>Processing failed</strong>
                <p>{error}</p>
              </div>
            )}

            {result && (
              <div className="success-message">
                <strong>Invoice extracted successfully!</strong>
                <p>Your invoice is ready for human verification.</p>
                <button className="remove-btn" onClick={removeFile}>
                  Upload another invoice
                </button>
              </div>
            )}

            <div className="upload-note">
              <span>ⓘ</span>
              Uploaded invoices are extracted, checked for calculation discrepancies,
              screened for potential duplicates and saved in the database.
            </div>
          </div>

          <div className="panel process-panel">
            <div className="section-heading">
              <div>
                <h2>Processing Overview</h2>
                <p>How your invoice will be reviewed.</p>
              </div>
            </div>

            {[
              {
                number: 1,
                title: "Document Upload",
                description: "Receive PDF or image invoices.",
              },
              {
                number: 2,
                title: "AI Data Extraction",
                description: "Extract vendor, dates and line items.",
              },
              {
                number: 3,
                title: "Data Validation",
                description: "Validate extracted invoice fields.",
              },
              {
                number: 4,
                title: "Human Verification",
                description: "Review extracted information.",
              },
            ].map((step) => (
              <div className="process-step" key={step.number}>
                <div className="process-number">{step.number}</div>

                <div>
                  <strong>{step.title}</strong>
                  <p>{step.description}</p>
                </div>

                <span
                  className={
                    processStatus === "success" &&
                    step.number <= 2
                      ? "step-completed"
                      : "step-pending"
                  }
                >
                  {getProcessLabel(step.number)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {invoice && (
          <section className="panel result-panel">
            <div className="section-heading">
              <div>
                <h2>Extracted Invoice Information</h2>
                <p>Review the information extracted by Google Gemini.</p>
              </div>

              <div className="result-status-badges">
                <span className={`badge ${validationPassed ? "verified" : "review"}`}>
                  {validationStatus}
                </span>
                {result.duplicate_detected && (
                  <span className="badge review">Potential Duplicate</span>
                )}
              </div>
            </div>

            <div className="result-warning">
              AI-extracted information has not been independently verified.
              Check the original invoice before approving any payment.
            </div>

            <h3 className="result-subheading">Vendor Information</h3>

            <div className="details-grid">
              <div className="detail-item">
                <span>Vendor Name</span>
                <strong>{invoice.vendor_name || "Not available"}</strong>
              </div>

              <div className="detail-item">
                <span>Vendor Tax ID</span>
                <strong>{invoice.vendor_tax_id || "Not available"}</strong>
              </div>

              <div className="detail-item">
                <span>Vendor Address</span>
                <strong>{invoice.vendor_address || "Not available"}</strong>
              </div>

              <div className="detail-item">
                <span>Customer Name</span>
                <strong>{invoice.customer_name || "Not available"}</strong>
              </div>
            </div>

            <h3 className="result-subheading">Invoice Information</h3>

            <div className="details-grid">
              <div className="detail-item">
                <span>Invoice Number</span>
                <strong>{invoice.invoice_number || "Not available"}</strong>
              </div>

              <div className="detail-item">
                <span>Invoice Date</span>
                <strong>{invoice.invoice_date || "Not available"}</strong>
              </div>

              <div className="detail-item">
                <span>Due Date</span>
                <strong>{invoice.due_date || "Not available"}</strong>
              </div>

              <div className="detail-item">
                <span>Currency</span>
                <strong>{invoice.currency || "Not identified"}</strong>
              </div>
            </div>

            <h3 className="result-subheading">Financial Information</h3>

            <div className="details-grid">
              <div className="detail-item">
                <span>Subtotal</span>
                <strong>{formatAmount(invoice.subtotal)}</strong>
              </div>

              <div className="detail-item">
                <span>Tax Amount</span>
                <strong>{formatAmount(invoice.tax_amount)}</strong>
              </div>

              <div className="detail-item">
                <span>Discount</span>
                <strong>{formatAmount(invoice.discount)}</strong>
              </div>

              <div className="detail-item">
                <span>Total Amount</span>
                <strong className="total-amount">
                  {formatAmount(invoice.total_amount)}
                </strong>
              </div>
            </div>

            <h3 className="result-subheading">Line Items</h3>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>Tax Rate</th>
                    <th>Amount</th>
                  </tr>
                </thead>

                <tbody>
                  {invoice.line_items?.length > 0 ? (
                    invoice.line_items.map((item, index) => (
                      <tr key={index}>
                        <td>{item.description || "Not available"}</td>
                        <td>{item.quantity ?? "—"}</td>
                        <td>{formatAmount(item.unit_price)}</td>
                        <td>
                          {item.tax_rate == null
                            ? "—"
                            : `${item.tax_rate}%`}
                        </td>
                        <td>{formatAmount(item.amount)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5">No line items were extracted.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <h3 className="result-subheading">Additional Information</h3>

            <div className="details-grid">
              <div className="detail-item">
                <span>Payment Terms</span>
                <strong>{invoice.payment_terms || "Not available"}</strong>
              </div>

              <div className="detail-item">
                <span>Notes</span>
                <strong>{invoice.notes || "Not available"}</strong>
              </div>
            </div>

            <div className={`validation-panel ${validationPassed ? "validation-passed" : "validation-warning"}`}>
  <div className="validation-heading">
    <strong>
      {validationPassed
        ? "Calculation Checks Passed"
        : "Invoice Requires Human Review"}
    </strong>

    <span>
      {validationPassed
        ? "No calculation warnings detected"
        : `${validationWarnings.length} ${validationWarnings.length === 1 ? "warning" : "warnings"} detected`}
    </span>
  </div>

  {validationPassed ? (
    <p>
      No financial calculation discrepancies were detected.
      This does not confirm invoice authenticity or payment approval.
    </p>
  ) : (
    <ul>
      {validationWarnings.map((warning, index) => (
        <li key={index}>{warning}</li>
      ))}
    </ul>
  )}

  {result.duplicate_detected && (
    <p className="human-review-note">
      Potential duplicate: this invoice matches an existing database record
      (ID {result.duplicate_invoice_id}). Check the earlier record before proceeding.
    </p>
  )}

  <p className="human-review-note">
    Final verification and payment authorization must be performed
    by an authorized human reviewer.
  </p>
</div>
          </section>
        )}

        <section className="panel recent-panel">
          <div className="section-heading">
            <div>
              <h2>Recent Invoices</h2>
              <p>Invoices retrieved from your persistent database.</p>
            </div>

            <button className="remove-btn" onClick={loadInvoiceHistory} disabled={historyLoading}>
              {historyLoading ? "Refreshing..." : "Refresh History"}
            </button>
          </div>

          {historyError && (
            <div className="error-message" role="alert">
              <strong>Could not load invoice history</strong>
              <p>{historyError}</p>
            </div>
          )}

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Vendor</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {historyLoading ? (
                  <tr>
                    <td colSpan="5">Loading saved invoices...</td>
                  </tr>
                ) : invoices.length > 0 ? (
                  invoices.map((item) => {
  const statusLabel = getInvoiceStatusLabel(item);

                    return (
                      <tr
  key={item.id}
  className="clickable-invoice-row"
  onClick={() => openInvoiceDetails(item.id)}
>
                        <td>{item.invoice_number || `Invoice #${item.id}`}</td>
                        <td>{item.vendor_name || "Not available"}</td>
                        <td>{item.invoice_date || "Not available"}</td>
                        <td>{formatAmount(item.total_amount)}</td>
                        <td>
                          <span className={`badge ${getInvoiceStatusClass(item)}`}>
  {statusLabel}
</span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="5">No invoices have been saved yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
          </>
        ) : (
          <section className="panel invoice-list-page">
            <div className="invoice-list-toolbar">
              <div>
                <h2>{activePage === "all" ? "All Saved Invoices" : activePage === "pending" ? "Invoices Requiring Review" : "Potential Duplicate Invoices"}</h2>
                <p>{activePage === "all" ? `${invoices.length} invoice record(s) found` : activePage === "pending" ? `${pendingReviewCount} invoice(s) require review` : `${duplicateCount} potential duplicate record(s) found`}</p>
              </div>
              <button className="remove-btn" type="button" onClick={loadInvoiceHistory} disabled={historyLoading}>
                {historyLoading ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            <input
              className="invoice-search"
              type="search"
              placeholder="Search by vendor, invoice number or tax ID..."
              value={invoiceSearch}
              onChange={(event) => setInvoiceSearch(event.target.value)}
            />

            {historyError && (
              <div className="error-message" role="alert">
                <strong>Could not load invoice history</strong>
                <p>{historyError}</p>
              </div>
            )}

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Invoice</th>
                    <th>Vendor</th>
                    <th>Vendor Tax ID</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {historyLoading ? (
                    <tr><td colSpan="7">Loading saved invoices...</td></tr>
                  ) : (() => {
                    const filteredInvoices = invoices.filter((item) => {
  const isPending = item.review_status === "pending_review";
  const isDuplicate = item.duplicate_status === "potential_duplicate";

  const matchesPage =
    activePage === "all" ||
    (activePage === "pending" && isPending) ||
    (activePage === "duplicates" && isDuplicate);

  const query = invoiceSearch.trim().toLowerCase();

  const matchesSearch =
    !query ||
    [item.vendor_name, item.invoice_number, item.vendor_tax_id].some(
      (value) => String(value || "").toLowerCase().includes(query)
    );

  return matchesPage && matchesSearch;
});
                    return filteredInvoices.length ? filteredInvoices.map((item) => {
                      const statusLabel = getInvoiceStatusLabel(item);
                      return (
                        <tr
  key={item.id}
  className="clickable-invoice-row"
  onClick={() => openInvoiceDetails(item.id)}
>
                          <td>{item.id}</td>
                          <td>{item.invoice_number || `Invoice #${item.id}`}</td>
                          <td>{item.vendor_name || "Not available"}</td>
                          <td>{item.vendor_tax_id || "Not available"}</td>
                          <td>{item.invoice_date || "Not available"}</td>
                          <td>{formatAmount(item.total_amount)}</td>
                          <td>
  <span className={`badge ${getInvoiceStatusClass(item)}`}>
    {statusLabel}
  </span>
</td>
                        </tr>
                      );
                    }) : (
                      <tr><td colSpan="7">{activePage === "duplicates" ? "No potential duplicates found." : "No matching invoices found."}</td></tr>
                    );
                  })()}
                </tbody>
              </table>
            </div>
          </section>
        )}
{/* Invoice Details and Review Modal */}
{(detailLoading || detailError || selectedInvoice) && (
  <div
    className="invoice-modal"
    onClick={() => {
      setSelectedInvoice(null);
      setDetailError("");
    }}
  >
    <div
      className="invoice-modal-content"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="invoice-modal-header">
        <div>
          <h2>Invoice Details</h2>
          {selectedInvoice && (
            <p>
              {selectedInvoice.vendor_name || "Unknown Vendor"} ·{" "}
              {selectedInvoice.invoice_number || "No Invoice Number"}
            </p>
          )}
        </div>

        <button
          type="button"
          className="invoice-modal-close"
          onClick={() => {
            setSelectedInvoice(null);
            setDetailError("");
          }}
        >
          ×
        </button>
      </div>

      {detailLoading && <p>Loading invoice details...</p>}

      {detailError && (
        <p className="review-message">{detailError}</p>
      )}

      {selectedInvoice && !detailLoading && (
        <>
          <div className="invoice-detail-section">
            <h3>Vendor Information</h3>
            <div className="invoice-detail-grid">
              <div className="invoice-detail-item">
                <strong>Vendor Name</strong>
                <span>{selectedInvoice.vendor_name || "N/A"}</span>
              </div>

              <div className="invoice-detail-item">
                <strong>Tax ID</strong>
                <span>{selectedInvoice.vendor_tax_id || "N/A"}</span>
              </div>
            </div>
          </div>

          <div className="invoice-detail-section">
            <h3>Invoice Information</h3>
            <div className="invoice-detail-grid">
              <div className="invoice-detail-item">
                <strong>Invoice Number</strong>
                <span>{selectedInvoice.invoice_number || "N/A"}</span>
              </div>

              <div className="invoice-detail-item">
                <strong>Invoice Date</strong>
                <span>{selectedInvoice.invoice_date || "N/A"}</span>
              </div>

              <div className="invoice-detail-item">
                <strong>Currency</strong>
                <span>{selectedInvoice.currency || "N/A"}</span>
              </div>

              <div className="invoice-detail-item">
                <strong>Total Amount</strong>
                <span>
                  {selectedInvoice.currency ||
  selectedInvoice.extracted_data?.currency ||
  "Currency not identified"}{" "}
                  {Number(selectedInvoice.total_amount || 0).toLocaleString(
                    "en-IN",
                    { minimumFractionDigits: 2 }
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="invoice-detail-section">
            <h3>Line Items</h3>

            {selectedInvoice.extracted_data?.line_items?.length > 0 ? (
              <div style={{ overflowX: "auto" }}>
                <table className="invoice-modal-table">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Quantity</th>
                      <th>Unit Price</th>
                      <th>Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {selectedInvoice.extracted_data.line_items.map(
                      (item, index) => (
                        <tr key={index}>
                          <td>{item.description || "N/A"}</td>
                          <td>{item.quantity ?? "N/A"}</td>
                          <td>{item.unit_price ?? "N/A"}</td>
                          <td>{item.amount ?? "N/A"}</td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>No line items available.</p>
            )}
          </div>

          <div className="invoice-detail-section">
            <h3>Validation and Duplicate Checks</h3>

            {selectedInvoice.warnings?.length > 0 ? (
              <div className="invoice-modal-warning">
                {selectedInvoice.warnings.map((warning, index) => (
                  <p key={index}>
                    <strong>Warning {index + 1}:</strong>{" "}
                    {typeof warning === "string"
                      ? warning
                      : warning.message || JSON.stringify(warning)}
                  </p>
                ))}
              </div>
            ) : (
              <p>No validation warnings reported.</p>
            )}

            <p>
              <strong>Duplicate Status:</strong>{" "}
              {selectedInvoice.duplicate_status || "Not available"}
            </p>
          </div>

          <div className="invoice-detail-section">
            <h3>Review Status</h3>

            <p>
              <strong>Status:</strong>{" "}
              {selectedInvoice.review_status || "pending_review"}
            </p>

            {selectedInvoice.review_decision && (
              <p>
                <strong>Decision:</strong>{" "}
                {selectedInvoice.review_decision}
              </p>
            )}

            {selectedInvoice.reviewed_by && (
              <p>
                <strong>Reviewed By:</strong>{" "}
                {selectedInvoice.reviewed_by}
              </p>
            )}

            {selectedInvoice.review_comment && (
              <p>
                <strong>Review Comment:</strong>{" "}
                {selectedInvoice.review_comment}
              </p>
            )}

            {selectedInvoice.reviewed_at && (
              <p>
                <strong>Reviewed At:</strong>{" "}
                {new Date(selectedInvoice.reviewed_at).toLocaleString()}
              </p>
            )}
          </div>

          {selectedInvoice.review_status === "pending_review" && (
            <div className="invoice-detail-section review-form">
  <h3>Human Review</h3>

  {/* Currency Verification */}
  <div className="currency-verification">
    <h4>Currency Verification</h4>

    <p>
      <strong>AI-Extracted Currency:</strong>{" "}
      {selectedInvoice.currency || "Not identified"}
    </p>

    <p>
      <strong>Human-Verified Currency:</strong>{" "}
      {selectedInvoice.confirmed_currency || "Not verified"}
    </p>

    {selectedInvoice.currency_verification_status === "human_verified" ? (
      <p>
        Currency verified by {selectedInvoice.currency_verified_by}.
      </p>
    ) : (
      <>
        <label htmlFor="currencyCode">
          Confirm Currency (3-letter code)
        </label>

        <input
          id="currencyCode"
          type="text"
          maxLength={3}
          value={currencyCode}
          onChange={(event) => setCurrencyCode(event.target.value.toUpperCase())}
          placeholder="Enter currency, e.g. INR"
        />

        <button
          type="button"
          disabled={currencyVerificationLoading}
          onClick={verifyInvoiceCurrency}
        >
          {currencyVerificationLoading
            ? "Verifying..."
            : "Verify Currency"}
        </button>
      </>
    )}

    {currencyVerificationMessage && (
      <p className="review-message">
        {currencyVerificationMessage}
      </p>
    )}
  </div>

  <label htmlFor="reviewerName">Reviewer Name</label>
              <input
                id="reviewerName"
                type="text"
                value={reviewerName}
                onChange={(event) => setReviewerName(event.target.value)}
                placeholder="Enter reviewer name"
              />

              <label htmlFor="reviewComment">Review Comment</label>
              <textarea
                id="reviewComment"
                value={reviewComment}
                onChange={(event) => setReviewComment(event.target.value)}
                placeholder="Enter your review comments"
                rows={3}
              />

              <div className="review-actions">
                <button
                  type="button"
                  className="review-accept"
                  disabled={
  reviewLoading ||
  selectedInvoice.currency_verification_status !== "human_verified"
}
                  onClick={() => submitInvoiceReview("accepted")}
                >
                  {reviewLoading ? "Processing..." : "Accept for Processing"}
                </button>

                <button
                  type="button"
                  className="review-reject"
                  disabled={reviewLoading}
                  onClick={() => submitInvoiceReview("rejected")}
                >
                  {reviewLoading ? "Processing..." : "Reject Invoice"}
                </button>
              </div>

              {reviewMessage && (
                <p className="review-message">{reviewMessage}</p>
              )}
            </div>
          )}

          {selectedInvoice.review_history?.length > 0 && (
            <div className="invoice-detail-section review-history">
              <h3>Review History</h3>

              {selectedInvoice.review_history.map((review, index) => (
                <div key={index}>
                  <p>
                    <strong>{review.review_status || review.decision}</strong>
                  </p>
                  {review.reviewed_by && <p>Reviewer: {review.reviewed_by}</p>}
                  {review.comment && <p>Comment: {review.comment}</p>}
                  {review.reviewed_at && (
                    <p>
                      Date: {new Date(review.reviewed_at).toLocaleString()}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          <p className="review-message">
            Note: Accepting an invoice means accepting it for processing. It
            does not authorize or execute payment.
          </p>
        </>
      )}
    </div>
  </div>
)}
        <footer>
          InvoiceIQ · AI-powered invoice extraction and verification
        </footer>
      </main>
    </div>
  );
}

export default App;
