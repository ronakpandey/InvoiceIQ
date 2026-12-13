
from pathlib import Path
from fastapi import UploadFile, HTTPException

# Supported invoice formats
ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg"}

# Maximum upload size: 10 MB
MAX_FILE_SIZE = 10 * 1024 * 1024

MIME_TYPES = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
}


async def process_invoice_upload(file: UploadFile):
    """
    Validate and read an uploaded invoice.

    Returns:
        filename, file_bytes, mime_type
    """

    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="No filename provided."
        )

    extension = Path(file.filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Upload PDF, PNG or JPG."
        )

    file_bytes = await file.read(MAX_FILE_SIZE + 1)

    if not file_bytes:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty."
        )

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File exceeds the 10 MB upload limit."
        )

    # Verify file signatures instead of trusting the extension.
    if extension == ".pdf":
        valid = file_bytes.startswith(b"%PDF-")
    elif extension == ".png":
        valid = file_bytes.startswith(b"\x89PNG\r\n\x1a\n")
    else:
        valid = file_bytes.startswith(b"\xff\xd8\xff")

    if not valid:
        raise HTTPException(
            status_code=400,
            detail="File content does not match its extension."
        )

    mime_type = MIME_TYPES[extension]

    return {
        "filename": Path(file.filename).name,
        "file_bytes": file_bytes,
        "mime_type": mime_type,
        "file_size": len(file_bytes)
    }
