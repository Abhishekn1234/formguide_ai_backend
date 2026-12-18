# FormGuard AI — Backend

Express + TypeScript + PostgreSQL (Sequelize) API for an application document
checking system. Applicants create applications and upload supporting
documents; the server extracts text, validates it against configurable rules,
compares values across documents, explains problems in plain language and routes
the application through a reviewer workflow.

## Run it

```bash
cd backend
npm install
cp .env.example .env          # then fill in the database credentials
npm run seed                  # demo admin / reviewer / applicant accounts + a sample application type
npm run dev                   # http://localhost:3000  (tsx watch)
```

Other scripts:

| Script | Purpose |
| --- | --- |
| `npm run dev` | Watch mode via tsx |
| `npm run build` | Emit to `dist/` |
| `npm start` | Run the compiled server (`dist/features/main/server.js`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run seed` | Idempotent demo data (accounts, application type, rules) |

Demo accounts created by the seed all use the password `Str0ng!Pass123`:
`admin@formguard.test`, `reviewer@formguard.test`, `applicant@formguard.test`.

## Folder layout

Each feature is a self-contained vertical slice:

```
src/features/<feature>/
  schemas/     Sequelize model classes + declared associations (type level)
  models/      init() calls, plus index.ts registering associations
  dto/         request/attribute types
  validation/  hand written parse* guards (no external validator dependency)
  services/    business logic, transactions, rule evaluation
  controllers/ HTTP mapping only
  routes/      express.Router
```

Shared code:

```
src/features/common/        enums, AppError, shared validation helpers
src/features/config/        db connection, env accessors
src/features/main/          app.ts, server.ts, routes.ts, models.ts, middleware/
src/integrations/storage/   local disk file storage
src/integrations/ocr/       text extraction, field harvesting, classification
src/integrations/ai/        pluggable AI provider client
src/scripts/seed.ts         demo data
```

`src/features/main/models.ts` is the single place that registers every model and
association. It is imported by `server.ts` and `scripts/seed.ts` before
`connectDatabase()` runs. `connectDatabase()` creates tables in foreign-key
dependency order, then adds the unique index on `users.email` if it is missing.

## Data model

| Table | Purpose |
| --- | --- |
| `users`, `refresh_tokens` | Accounts, roles, revocable single-use refresh tokens |
| `applicant_profiles` | Applicant details, one per applicant |
| `application_types`, `checklist_items` | Application catalogue and its checklist |
| `document_categories`, `document_requirements` | What must be uploaded, accepted types and size |
| `document_rules` | Admin configured validation rules (per type or per requirement) |
| `field_mappings` | Maps a business field to a requirement and an optional regex extractor |
| `applications`, `application_status_history` | Application payload, current state and full transition log |
| `documents`, `document_extractions`, `extracted_fields` | Uploads, extraction output and per-field values with confidence |
| `validation_issues`, `ai_explanations` | Detected problems and their plain-language explanation |
| `reviews`, `review_comments` | Reviewer decisions and comments (applicant-visible or internal) |
| `audit_logs`, `notifications` | Immutable action trail and user notifications |

## Processing pipeline

1. **Upload** `POST /api/documents` (multipart: `file`, `applicationId`,
   `documentRequirementId`). MIME type and size are checked against the
   requirement, a SHA-256 checksum and the file are stored, then extraction runs
   in the background.
2. **Extract** — PDF text via `pdf-parse` locally; images go through the
   configured OCR endpoint. Harvested fields carry a confidence score and are
   always flagged `needsManualReview` until a person confirms them
   (`PUT /api/documents/:documentId/fields/:fieldId/confirm`).
3. **Classify** — AI provider when configured, otherwise keyword scoring. The
   AI receives only configured category labels and fixed document-type clues,
   not OCR text or extracted personal values.
4. **Validate** `POST /api/validation/applications/:applicationId/check` —
   required documents, unreadable files, unconfirmed values, configured rules.
5. **Cross-check** — the same field compared across documents and against the
   values declared in `application.data`.
6. **Explain** `POST /api/ai/issues/:issueId/explain` — AI text when a provider
   is configured, otherwise a deterministic template (flagged `generated: false`).
   AI explanation prompts contain issue types, not the underlying personal values.
7. **Review** `POST /api/reviews/applications/:applicationId/decision` —
   approve, reject or request changes; each move writes status history, an audit
   entry and a notification.

Status transitions are centralised in `application/services/statusservice.ts`:
`draft → submitted → processing → under_review → approved | rejected | needs_correction`,
with `needs_correction → submitted` for resubmission.

## Endpoints

The complete interactive API reference is available at
`http://localhost:3000/api-docs` while the backend is running. The OpenAPI 3.1
document is also available as JSON at `http://localhost:3000/api-docs/openapi.json`.
Protected operations use a bearer access token; use the refresh endpoint when it
expires. The reference documents request fields, response shapes, validation
errors, and role requirements for all registered API routes.

Auth and account
```
POST   /api/user/register            POST /api/user/login
POST   /api/user/refresh             POST /api/user/logout
GET    /api/user/me
GET    /api/user/admin/users         PATCH /api/user/admin/users/:userId/role   (admin)
GET    /api/applicant-profile/me     PUT   /api/applicant-profile/me            (applicant, partial update)
```

Catalogue and configuration
```
GET    /api/application-types                    GET /api/application-types/:typeId
POST   /api/application-types                    PUT /api/application-types/:typeId        (admin)
POST   /api/application-types/:typeId/checklist  PUT/DELETE .../checklist/:itemId          (admin)
GET    /api/document-config/categories           POST/PUT .../categories[/:categoryId]     (admin)
GET    /api/document-config/application-types/:applicationTypeId/requirements
POST   /api/document-config/application-types/:applicationTypeId/requirements               (admin)
PUT/DELETE /api/document-config/requirements/:requirementId                                 (admin)
GET    /api/document-config/rules                POST /api/document-config/rules            (admin)
PUT/DELETE /api/document-config/rules/:ruleId                                               (admin)
GET    /api/field-mappings/requirements/:documentRequirementId                              (staff)
POST   /api/field-mappings/requirements/:documentRequirementId                              (admin)
PUT/DELETE /api/field-mappings/:mappingId                                                   (admin)
```

Applications and documents
```
GET    /api/applications                    POST /api/applications               (applicant)
GET    /api/applications/:applicationId     PUT  /api/applications/:applicationId (applicant, draft/correction only)
POST   /api/applications/:applicationId/submit
GET    /api/applications/:applicationId/history
POST   /api/documents                       GET /api/documents/application/:applicationId
GET    /api/documents/:documentId           GET /api/documents/:documentId/file
DELETE /api/documents/:documentId           POST /api/documents/:documentId/extract
GET    /api/documents/:documentId/fields
POST   /api/documents/:documentId/fields    PUT /api/documents/:documentId/fields/:fieldId/confirm
POST   /api/documents/:documentId/check
```

Checking, review and reporting
```
POST   /api/validation/applications/:applicationId/check
GET    /api/validation/applications/:applicationId/issues
PATCH  /api/validation/issues/:issueId
GET    /api/ai/status
POST   /api/ai/issues/:issueId/explain
POST   /api/ai/applications/:applicationId/explain
GET    /api/ai/applications/:applicationId/explanations
GET    /api/reviews/queue                          (staff)
GET    /api/reviews/applications/:applicationId/comments
POST   /api/reviews/applications/:applicationId/comments                    (staff)
PATCH  /api/reviews/applications/:applicationId/comments/:commentId/resolve (staff)
POST   /api/reviews/applications/:applicationId/decision                    (staff)
GET    /api/reviews/applications/:applicationId/history
GET    /api/notifications                  PATCH /api/notifications/:notificationId/read
POST   /api/notifications/read-all
GET    /api/audit                          (admin)
GET    /api/audit/applications/:applicationId                                (staff)
GET    /api/reports/summary?from=&to=                                        (staff)
GET    /health
```

Validation errors returned directly by a controller use
`{ "message": "..." }`. Shared middleware errors use
`{ "error": { "code": "...", "message": "...", "details": ... } }`.

## AI configuration

`AI_PROVIDER` accepts `none` (default), `openai`, `gemini` or `anthropic`.
Configure the matching `OPENAI_API_KEY`, `GEMINI_API_KEY` or
`ANTHROPIC_API_KEY`, and optionally set `AI_MODEL` to override that provider's
default model. OpenAI defaults to `gpt-4o-mini`, Gemini to `gemini-2.5-flash`,
and Anthropic to `claude-3-5-haiku-latest`. For example, to use Gemini, set
`AI_PROVIDER=gemini` and provide `GEMINI_API_KEY` in your local `.env` file.
Never commit API keys. If the selected provider key is missing,
`GET /api/ai/status` reports `mode: "template"`. Individual provider request
failures fall back to deterministic explanations. Extraction, validation and
consistency checks never depend on AI: they are rule based and reproducible.

Image OCR needs `OCR_API_URL` (any service accepting
`{ fileName, mimeType, contentBase64 }` and returning `{ text }`). PDFs are read
locally. Without an OCR endpoint, scanned images are marked
`manual_entry_required` and their fields must be entered by hand.

## Notes

- `DB_SYNC_ALTER=true` lets Sequelize alter existing tables. Use it only in
  development; production needs real migrations.
- Uploaded files are stored under `UPLOAD_DIR` (default `uploads/`, git
  ignored) and served only through the authenticated download endpoint.
- Every extracted value must be confirmed by a person before it can be treated
  as verified; `needsManualReview` and the per-field `confidence` encode that.
