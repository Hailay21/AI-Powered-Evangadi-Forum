# AI-Powered-Evangadi-Forum

## RAG Documents: Upload (T-22), Get Metadata / File (T-24) and Delete (T-24)

Users can upload a PDF, and the backend turns it into searchable data:

```
PDF upload -> save file on disk -> extract text (pdf-parse) -> split into overlapping chunks
           -> Gemini embedding for each chunk -> save chunks + vectors in MySQL -> status "ready"
```

Deleting a document removes the PDF file from disk and, through database cascade rules, all of its chunks and vectors.

| Task | Endpoint | Auth | What it does |
| ---- | -------- | ---- | ------------ |
| T-22 | `POST /api/rag/documents` | Bearer token | Upload a PDF (form field `file`), extract, chunk, embed and store it |
| T-24 | `GET /api/rag/documents` | Bearer token | List all PDFs uploaded by the logged-in user |
| T-24 | `GET /api/rag/documents/:documentId` | Bearer token | Get processing status and metadata for one of your documents |
| T-24 | `GET /api/rag/documents/:documentId/file` | Bearer token | Stream the PDF file (`Content-Type: application/pdf`) |
| T-24 | `DELETE /api/rag/documents/:documentId` | Bearer token | Delete your PDF from disk and cascade-delete its chunks and vectors |

### Where the code lives (`backend/src/api/rag/`)

| File | Role |
| ---- | ---- |
| `routes/rag.routes.js` | Defines the two routes and their middleware order |
| `config/rag.upload.config.js` | Multer setup: PDF only, size limit, safe file names, upload errors |
| `validations/rag.validation.js` | Checks that `:documentId` is a positive integer |
| `controller/rag.controller.js` | Reads the request and sends the JSON response |
| `service/rag.service.js` | The real work: PDF parsing, chunking, embeddings, database, file deletion |

### One-time setup

1. **Install dependencies** (inside `backend/`):
   ```bash
   cd backend
   npm install
   ```
2. **Create the database tables.** Import `backend/db/schema.sql` into MySQL (for example in phpMyAdmin: select your database, then *Import*). It creates `documents`, `document_chunks` and `document_chunk_vectors`.
3. **Create `backend/.env`** by copying `backend/.env.example`, then fill in your own values. Never commit this file.
   - Database: `DB_HOST`, `DB_USER`, `DB_PASS`, `DB_NAME` (and `DB_PORT` if MySQL is not on 3306)
   - `JWT_SECRET`: any long random string
   - `GEMINI_API_KEY`: your Gemini key (needed to create embeddings)
   - RAG settings are optional (defaults in brackets):

     | Variable | Meaning |
     | -------- | ------- |
     | `RAG_UPLOAD_DIR` | Folder for PDFs, relative to `backend/` [`uploads/rag`] |
     | `RAG_MAX_UPLOAD_MB` | Maximum PDF size [10] |
     | `RAG_CHUNK_CHARS` / `RAG_CHUNK_OVERLAP` | Chunk size and overlap in characters [900 / 120] |
     | `RAG_MAX_CHUNKS_PER_DOC` | Largest PDF we will index [1000 chunks] |
     | `RAG_MAX_PDFS_PER_USER` | Documents allowed per user [20] |
     | `RAG_MIN_TEXT_CHARS` | Minimum readable text, otherwise the document is marked failed [50] |

4. **Start the API:**
   ```bash
   npm run dev
   ```
   You should see `Database connection established successfully.` and `Server running on port http://localhost:3777`.

### Try it step by step (Windows PowerShell)

Use `curl.exe` (with the `.exe`), not `curl`, because plain `curl` is an alias in PowerShell. Use a PDF that contains real text; scanned or image-only PDFs are not supported.

**Step 1: Create a user** (skip if you already have one)
```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3777/api/auth/register `
  -ContentType 'application/json' `
  -Body '{"firstName":"Demo","lastName":"User","email":"demo@example.com","password":"secret123"}'
```

**Step 2: Log in and keep the token**
```powershell
$login = Invoke-RestMethod -Method Post -Uri http://localhost:3777/api/auth/login `
  -ContentType 'application/json' `
  -Body '{"email":"demo@example.com","password":"secret123"}'
$token = $login.token
```

**Step 3 (T-22): Upload a PDF**
```powershell
curl.exe -X POST http://localhost:3777/api/rag/documents `
  -H "Authorization: Bearer $token" `
  -F "file=@C:\path\to\your-file.pdf;type=application/pdf"
```
Success returns `201`:
```json
{
  "success": true,
  "message": "Document uploaded and processed.",
  "data": {
    "document_id": 1,
    "title": "your-file.pdf",
    "mime_type": "application/pdf",
    "byte_size": 4000,
    "status": "ready",
    "error_message": null,
    "created_at": "...",
    "updated_at": "...",
    "user_id": 1,
    "storage_path": "1/1717000000000-ab12cd34.pdf"
  }
}
```
Copy the `document_id`. Processing can take a few seconds because every chunk is embedded by Gemini.

**Step 4: Check the database (optional)**
```sql
SELECT document_id, title, status FROM documents;
SELECT chunk_index, page_start, page_end FROM document_chunks WHERE document_id = 1;
SELECT COUNT(*) FROM document_chunk_vectors;
```
The PDF is also saved at `backend/uploads/rag/<userId>/...`.

**Step 5 (T-24): List your documents**
```powershell
curl.exe http://localhost:3777/api/rag/documents `
  -H "Authorization: Bearer $token"
```
Success returns `200` with `"message":"Documents fetched successfully."` and an array in `data` (newest first).

**Step 6 (T-24): Get metadata**
```powershell
curl.exe http://localhost:3777/api/rag/documents/1 `
  -H "Authorization: Bearer $token"
```
Success returns `200` with `"message":"Document fetched successfully."` and the document fields in `data` (including `status`).

**Step 7 (T-24): Stream the PDF file**
```powershell
curl.exe -OJ http://localhost:3777/api/rag/documents/1/file `
  -H "Authorization: Bearer $token"
```
Success returns `200` with `Content-Type: application/pdf` and the raw PDF bytes. In Postman, use **GET** `http://localhost:3777/api/rag/documents/1/file` with Bearer `{{token}}`, then open the response as a PDF.

**Step 8 (T-24): Delete the document**
```powershell
curl.exe -X DELETE http://localhost:3777/api/rag/documents/1 `
  -H "Authorization: Bearer $token"
```
Success returns `200`:
```json
{ "success": true, "message": "Document deleted successfully.", "data": { "id": 1 } }
```
Run the SQL from Step 4 again: the document, its chunks and its vectors are gone, and the PDF file is removed from `backend/uploads/rag/`.

### Responses to expect

**T-22 upload (`POST /api/rag/documents`)**

| Status | When |
| ------ | ---- |
| `201` | PDF saved. Check `data.status`: `ready` means searchable, `failed` means the file was saved but indexing failed (the reason is in `data.error_message`) |
| `400` | No file, not a PDF, wrong form field name (must be `file`), file too large, fake PDF, or document limit reached |
| `401` | Missing or invalid token |

**T-24 list documents (`GET /api/rag/documents`)**

| Status | When |
| ------ | ---- |
| `200` | Array of the user's documents (may be empty) |
| `401` | Missing or invalid token |

**T-24 get metadata (`GET /api/rag/documents/:documentId`)**

| Status | When |
| ------ | ---- |
| `200` | Document found; check `data.status` and `data.error_message` |
| `400` | `documentId` is not a positive integer |
| `401` | Missing or invalid token |
| `404` | Document does not exist or belongs to another user |

**T-24 stream file (`GET /api/rag/documents/:documentId/file`)**

| Status | When |
| ------ | ---- |
| `200` | PDF bytes streamed (`Content-Type: application/pdf`) |
| `400` | `documentId` is not a positive integer |
| `401` | Missing or invalid token |
| `404` | Document / file does not exist, or belongs to another user |

**T-24 delete (`DELETE /api/rag/documents/:documentId`)**

| Status | When |
| ------ | ---- |
| `200` | Deleted |
| `400` | `documentId` is not a positive integer |
| `401` | Missing or invalid token |
| `404` | Document does not exist or belongs to another user |

### How it works (for beginners)

- **Chunking:** a PDF is too long to search as one block, so the text is cut into pieces of about 900 characters. Each piece repeats the last 120 characters of the previous one so sentences cut at the border are not lost. Every chunk remembers its page numbers.
- **Embedding:** Gemini turns each chunk into a list of 768 numbers that represents its meaning. These are stored as JSON in `document_chunk_vectors` and later used for semantic search.
- **Status:** a document starts as `processing`, then becomes `ready` or `failed`.
- **Ownership:** every query includes the logged-in user's id, so nobody can delete someone else's document. Another user's document looks like a normal 404.
- **Cascade delete:** `document_chunks` and `document_chunk_vectors` use `ON DELETE CASCADE`, so deleting the `documents` row removes everything below it automatically.
- **Safe deletion:** the PDF path is checked to stay inside the upload folder before it is deleted. If the file is already missing, the database cleanup still happens. If the file cannot be deleted for another reason, the request fails and the record is kept so you can retry.

### Troubleshooting

| Problem | Fix |
| ------- | --- |
| `GEMINI_API_KEY environment variable is required` when the server starts | Add `GEMINI_API_KEY` to `backend/.env` |
| `Access denied for user` or `ECONNREFUSED` | Check `DB_*` values and that MySQL is running on the port in `DB_PORT` |
| `Table 'documents' doesn't exist` | Import `backend/db/schema.sql` (setup step 2) |
| Upload returns `201` but `status` is `failed` | Read `data.error_message`. Common causes: scanned PDF with no text, or a Gemini quota or key problem |
| `400 Only PDF files are allowed` | Add `;type=application/pdf` to the `-F` value and use a `.pdf` file |
| `401 Authentication invalid` | Log in again and use the new `$token` |
