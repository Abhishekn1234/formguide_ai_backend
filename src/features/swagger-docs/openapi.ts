const schemaRef = (name: string) => ({ $ref: `#/components/schemas/${name}` });

const jsonResponse = (description: string, schema?: Record<string, unknown>) => ({
    description,
    ...(schema
        ? {
              content: {
                  "application/json": { schema },
              },
          }
        : {}),
});

const entity = { type: "object", additionalProperties: true };

const wrappedEntity = (property: string) => ({
    type: "object",
    properties: { [property]: entity },
    required: [property],
});

const wrappedArray = (property: string) => ({
    type: "object",
    properties: {
        [property]: { type: "array", items: entity },
    },
    required: [property],
});

const jsonBody = (schemaName: string) => ({
    required: true,
    content: {
        "application/json": { schema: schemaRef(schemaName) },
    },
});

const pathId = (name: string, description = `${name} identifier`) => ({
    name,
    in: "path",
    required: true,
    description,
    schema: { type: "integer", minimum: 1 },
});

const query = (
    name: string,
    schema: Record<string, unknown>,
    description: string,
) => ({
    name,
    in: "query",
    required: false,
    description,
    schema,
});

type OperationOptions = {
    description?: string;
    requestBody?: Record<string, unknown>;
    parameters?: Record<string, unknown>[];
    public?: boolean;
    successContentType?: string;
    errors?: Record<string, string>;
};

const operation = (
    operationId: string,
    tag: string,
    summary: string,
    successCode: number,
    successDescription: string,
    responseSchema?: Record<string, unknown>,
    options: OperationOptions = {},
) => {
    const errors = { ...(options.errors ?? {}) };
    if (!options.public) {
        errors["401"] ??= commonErrors["401"];
    }
    errors["500"] ??= commonErrors["500"];

    return {
        operationId,
        tags: [tag],
        summary,
        ...(options.description ? { description: options.description } : {}),
        ...(options.parameters ? { parameters: options.parameters } : {}),
        ...(options.requestBody ? { requestBody: options.requestBody } : {}),
        ...(options.public ? { security: [] } : {}),
        responses: {
            [successCode]: options.successContentType && responseSchema
                ? {
                      description: successDescription,
                      content: {
                          [options.successContentType]: { schema: responseSchema },
                      },
                  }
                : jsonResponse(successDescription, responseSchema),
            ...Object.fromEntries(
                Object.entries(errors).map(([code, description]) => [
                    code,
                    jsonResponse(description, schemaRef("ErrorResponse")),
                ]),
            ),
        },
    };
};

const pageParameters = [
    query("limit", { type: "integer", minimum: 1, maximum: 100, default: 20 }, "Page size."),
    query("offset", { type: "integer", minimum: 0, default: 0 }, "Number of records to skip."),
];

const commonErrors = {
    "400": "The request is invalid.",
    "401": "Authentication is required or the supplied credentials are invalid.",
    "403": "The authenticated user does not have permission to perform this operation.",
    "404": "The requested resource was not found.",
    "409": "The request conflicts with the current resource state.",
    "500": "An unexpected server error occurred.",
};

const arrayOfEntities = (property: string) => ({
    type: "object",
    properties: {
        [property]: { type: "array", items: entity },
    },
    required: [property],
});

const pageResult = (property: string) => ({
    type: "object",
    properties: {
        [property]: { type: "array", items: entity },
        total: { type: "integer", minimum: 0 },
        limit: { type: "integer", minimum: 1 },
        offset: { type: "integer", minimum: 0 },
    },
    required: [property, "total", "limit", "offset"],
});

const messageResponse = {
    type: "object",
    properties: {
        message: { type: "string" },
    },
    required: ["message"],
};

export const openApiDocument = {
    openapi: "3.1.0",
    info: {
        title: "FormGuardAI API",
        version: "1.0.0",
        description:
            "API for applicant onboarding, document extraction, configurable validation, cross-document consistency checks, review, and AI-assisted explanations. AI explanations are advisory; extracted values must be confirmed by a human before they are treated as verified.",
    },
    servers: [{ url: "/", description: "Current server" }],
    tags: [
        { name: "Health", description: "Service health." },
        { name: "Authentication", description: "Registration, sign-in, and session management." },
        { name: "Applicant profile", description: "Applicant-owned profile data." },
        { name: "Application types", description: "Application templates and checklists." },
        { name: "Applications", description: "Applicant applications and submission workflow." },
        { name: "Document configuration", description: "Document categories, requirements, and validation rules." },
        { name: "Documents", description: "Document upload, extraction, and extracted-field confirmation." },
        { name: "Field mappings", description: "Document extraction field mappings." },
        { name: "Validation", description: "Validation issues and manual resolution." },
        { name: "AI explanations", description: "AI provider status and applicant-friendly explanations." },
        { name: "Reviews", description: "Staff review queue, decisions, and comments." },
        { name: "Notifications", description: "User notifications." },
        { name: "Audit", description: "Audit history." },
        { name: "Reports", description: "Staff reporting." },
    ],
    security: [{ BearerAuth: [] }],
    paths: {
        "/health": {
            get: operation(
                "getHealth",
                "Health",
                "Get service health",
                200,
                "The service is running.",
                {
                    type: "object",
                    properties: {
                        status: { type: "string", enum: ["ok"] },
                        uptime: { type: "number", description: "Process uptime in seconds." },
                    },
                    required: ["status", "uptime"],
                },
                { public: true },
            ),
        },
        "/api/user/login": {
            post: operation(
                "login",
                "Authentication",
                "Sign in",
                200,
                "Authenticated user and issued access and refresh tokens.",
                schemaRef("AuthSession"),
                {
                    public: true,
                    requestBody: jsonBody("LoginRequest"),
                    errors: { "400": "Email and password are required.", "401": "Invalid email or password." },
                },
            ),
        },
        "/api/user/refresh": {
            post: operation(
                "refreshSession",
                "Authentication",
                "Rotate refresh token",
                200,
                "New access and refresh tokens.",
                schemaRef("AuthSession"),
                {
                    public: true,
                    requestBody: jsonBody("RefreshRequest"),
                    errors: { "400": "A refresh token is required.", "401": "The refresh token is invalid, expired, or already used." },
                },
            ),
        },
        "/api/user/register": {
            post: operation(
                "register",
                "Authentication",
                "Register an applicant",
                201,
                "Created account and issued tokens.",
                schemaRef("AuthSession"),
                {
                    public: true,
                    requestBody: jsonBody("RegisterRequest"),
                    errors: { "400": "The registration details are invalid.", "409": "An account with this email already exists." },
                },
            ),
        },
        "/api/user/logout": {
            post: operation(
                "logout",
                "Authentication",
                "Sign out",
                200,
                "The current session was signed out.",
                {
                    type: "object",
                    properties: {
                        message: { type: "string" },
                        refreshTokenRevoked: { type: "boolean" },
                    },
                    required: ["message", "refreshTokenRevoked"],
                },
                {
                    requestBody: jsonBody("LogoutRequest"),
                    errors: { "401": commonErrors["401"] },
                },
            ),
        },
        "/api/user/me": {
            get: operation(
                "getCurrentUser",
                "Authentication",
                "Get the current user and applicant profile",
                200,
                "The authenticated user and profile, which can be null when no profile exists.",
                {
                    type: "object",
                    properties: { user: schemaRef("User"), profile: { oneOf: [schemaRef("ApplicantProfile"), { type: "null" }] } },
                    required: ["user", "profile"],
                },
                { errors: { "401": commonErrors["401"] } },
            ),
        },
        "/api/user/admin/users": {
            get: operation(
                "listUsers",
                "Authentication",
                "List users",
                200,
                "A paginated user list.",
                pageResult("users"),
                {
                    parameters: [
                        ...pageParameters,
                        query("role", schemaRef("UserRole"), "Filter by user role."),
                    ],
                    errors: { "401": commonErrors["401"], "403": "Administrator role is required." },
                },
            ),
        },
        "/api/user/admin/users/{userId}/role": {
            patch: operation(
                "changeUserRole",
                "Authentication",
                "Change a user's role",
                200,
                "The updated user.",
                wrappedEntity("user"),
                {
                    parameters: [pathId("userId")],
                    requestBody: jsonBody("RoleUpdateRequest"),
                    errors: { "400": "A valid user id and role are required.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": commonErrors["404"] },
                },
            ),
        },
        "/api/applicant-profile/me": {
            get: operation(
                "getApplicantProfile",
                "Applicant profile",
                "Get the current applicant profile",
                200,
                "The applicant profile.",
                wrappedEntity("profile"),
                { errors: { "401": commonErrors["401"], "403": "Applicant role is required.", "404": "Applicant profile not found." } },
            ),
            put: operation(
                "saveApplicantProfile",
                "Applicant profile",
                "Create or update applicant profile fields",
                200,
                "The saved profile.",
                wrappedEntity("profile"),
                {
                    requestBody: jsonBody("ApplicantProfilePatch"),
                    errors: { "400": "At least one valid profile field is required.", "401": commonErrors["401"], "403": "Applicant role is required." },
                },
            ),
        },
        "/api/application-types": {
            get: operation("listApplicationTypes", "Application types", "List active application types", 200, "Application types.", arrayOfEntities("applicationTypes"), { errors: { "401": commonErrors["401"] } }),
            post: operation("createApplicationType", "Application types", "Create an application type", 201, "The created application type.", wrappedEntity("applicationType"), {
                requestBody: jsonBody("ApplicationTypeCreate"),
                errors: { "400": "The application type is invalid.", "401": commonErrors["401"], "403": "Administrator role is required.", "409": "The application type name or slug already exists." },
            }),
        },
        "/api/application-types/{typeId}": {
            get: operation("getApplicationType", "Application types", "Get an application type", 200, "The application type.", wrappedEntity("applicationType"), { parameters: [pathId("typeId")], errors: { "400": "Invalid application type id.", "401": commonErrors["401"], "404": "Application type not found." } }),
            put: operation("updateApplicationType", "Application types", "Update an application type", 200, "The updated application type.", wrappedEntity("applicationType"), {
                parameters: [pathId("typeId")],
                requestBody: jsonBody("ApplicationTypeUpdate"),
                errors: { "400": "The application type id or update body is invalid.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": "Application type not found.", "409": "The application type name or slug already exists." },
            }),
        },
        "/api/application-types/{typeId}/checklist": {
            post: operation("addChecklistItem", "Application types", "Add a checklist item", 201, "The created checklist item.", wrappedEntity("checklistItem"), {
                parameters: [pathId("typeId")],
                requestBody: jsonBody("ChecklistItemCreate"),
                errors: { "400": "The checklist item is invalid.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": "Application type not found." },
            }),
        },
        "/api/application-types/{typeId}/checklist/{itemId}": {
            put: operation("updateChecklistItem", "Application types", "Update a checklist item", 200, "The updated checklist item.", wrappedEntity("checklistItem"), {
                parameters: [pathId("typeId"), pathId("itemId")],
                requestBody: jsonBody("ChecklistItemUpdate"),
                errors: { "400": "The checklist item id or update body is invalid.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": "Checklist item not found." },
            }),
            delete: operation("deleteChecklistItem", "Application types", "Delete a checklist item", 204, "The checklist item was deleted.", undefined, { parameters: [pathId("typeId"), pathId("itemId")], errors: { "400": "Invalid application type or checklist item id.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": "Checklist item not found." } }),
        },
        "/api/applications": {
            get: operation("listMyApplications", "Applications", "List the current applicant's applications", 200, "Applications belonging to the authenticated applicant.", arrayOfEntities("applications"), { errors: { "401": commonErrors["401"], "403": "Applicant role is required." } }),
            post: operation("createApplication", "Applications", "Create an application", 201, "The created application.", wrappedEntity("application"), {
                requestBody: jsonBody("ApplicationCreate"),
                errors: { "400": "A positive applicationTypeId and optional data object are required.", "401": commonErrors["401"], "403": "Applicant role is required.", "404": "Active application type not found." },
            }),
        },
        "/api/applications/{applicationId}": {
            get: operation("getApplication", "Applications", "Get an application", 200, "The application and its accessible details.", wrappedEntity("application"), { parameters: [pathId("applicationId")], errors: { "400": "Invalid application id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Application not found." } }),
            put: operation("updateApplication", "Applications", "Update a draft application", 200, "The updated application.", wrappedEntity("application"), {
                parameters: [pathId("applicationId")],
                requestBody: jsonBody("ApplicationUpdate"),
                errors: { "400": "A valid application id and data object are required.", "401": commonErrors["401"], "403": "Applicant role is required.", "404": "Application not found.", "409": "Only draft or correction-requested applications can be edited." },
            }),
        },
        "/api/applications/{applicationId}/submit": {
            post: operation("submitApplication", "Applications", "Submit an application", 200, "The submitted application.", wrappedEntity("application"), {
                parameters: [pathId("applicationId")],
                errors: { "400": "Invalid application id.", "401": commonErrors["401"], "403": "Applicant role is required.", "404": "Application not found.", "409": "The application is not editable, the applicant profile is incomplete, or no documents have been uploaded." },
            }),
        },
        "/api/applications/{applicationId}/history": {
            get: operation("getApplicationHistory", "Applications", "Get application status history", 200, "Application status history.", arrayOfEntities("history"), { parameters: [pathId("applicationId")], errors: { "400": "Invalid application id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Application not found." } }),
        },
        "/api/document-config/categories": {
            get: operation("listDocumentCategories", "Document configuration", "List document categories", 200, "Document categories; administrators can also see inactive categories.", arrayOfEntities("categories"), { errors: { "401": commonErrors["401"] } }),
            post: operation("createDocumentCategory", "Document configuration", "Create a document category", 201, "The created category.", wrappedEntity("category"), {
                requestBody: jsonBody("DocumentCategoryCreate"),
                errors: { "400": "The category is invalid.", "401": commonErrors["401"], "403": "Administrator role is required.", "409": "The category name or slug already exists." },
            }),
        },
        "/api/document-config/categories/{categoryId}": {
            put: operation("updateDocumentCategory", "Document configuration", "Update a document category", 200, "The updated category.", wrappedEntity("category"), {
                parameters: [pathId("categoryId")],
                requestBody: jsonBody("DocumentCategoryUpdate"),
                errors: { "400": "The category id or update body is invalid.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": "Document category not found.", "409": "The category name or slug already exists." },
            }),
        },
        "/api/document-config/application-types/{applicationTypeId}/requirements": {
            get: operation("listDocumentRequirements", "Document configuration", "List requirements for an application type", 200, "Document requirements.", arrayOfEntities("requirements"), { parameters: [pathId("applicationTypeId")], errors: { "400": "Invalid application type id.", "401": commonErrors["401"] } }),
            post: operation("createDocumentRequirement", "Document configuration", "Create a document requirement", 201, "The created requirement.", wrappedEntity("requirement"), {
                parameters: [pathId("applicationTypeId")],
                requestBody: jsonBody("DocumentRequirementCreate"),
                errors: { "400": "The application type id or requirement body is invalid.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": "The active application type or document category was not found." },
            }),
        },
        "/api/document-config/requirements/{requirementId}": {
            put: operation("updateDocumentRequirement", "Document configuration", "Update a document requirement", 200, "The updated requirement.", wrappedEntity("requirement"), {
                parameters: [pathId("requirementId")],
                requestBody: jsonBody("DocumentRequirementUpdate"),
                errors: { "400": "The requirement id or update body is invalid.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": "The requirement or active category was not found." },
            }),
            delete: operation("deleteDocumentRequirement", "Document configuration", "Delete a document requirement", 204, "The requirement was deleted.", undefined, { parameters: [pathId("requirementId")], errors: { "400": "Invalid document requirement id.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": "Document requirement not found." } }),
        },
        "/api/document-config/rules": {
            get: operation("listDocumentRules", "Document configuration", "List validation rules", 200, "Validation rules.", arrayOfEntities("rules"), {
                parameters: [
                    query("applicationTypeId", { type: "integer", minimum: 1 }, "Filter by application type."),
                    query("documentRequirementId", { type: "integer", minimum: 1 }, "Filter by document requirement."),
                ],
                errors: { "401": commonErrors["401"], "403": "Staff role is required." },
            }),
            post: operation("createDocumentRule", "Document configuration", "Create a validation rule", 201, "The created rule.", wrappedEntity("rule"), {
                requestBody: jsonBody("DocumentRuleCreate"),
                errors: { "400": "The rule scope, field key, or rule configuration is invalid.", "401": commonErrors["401"], "403": "Administrator role is required." },
            }),
        },
        "/api/document-config/rules/{ruleId}": {
            put: operation("updateDocumentRule", "Document configuration", "Update a validation rule", 200, "The updated rule.", wrappedEntity("rule"), {
                parameters: [pathId("ruleId")],
                requestBody: jsonBody("DocumentRuleUpdate"),
                errors: { "400": "The rule id or update body is invalid.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": commonErrors["404"] },
            }),
            delete: operation("deleteDocumentRule", "Document configuration", "Delete a validation rule", 204, "The rule was deleted.", undefined, { parameters: [pathId("ruleId")], errors: { "400": "Invalid rule id.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": commonErrors["404"] } }),
        },
        "/api/documents": {
            post: operation("uploadDocument", "Documents", "Upload a document", 201, "The uploaded document. Extraction runs asynchronously.", wrappedEntity("document"), {
                requestBody: {
                    required: true,
                    content: {
                        "multipart/form-data": {
                            schema: {
                                type: "object",
                                properties: {
                                    applicationId: { type: "integer", minimum: 1 },
                                    documentRequirementId: { type: "integer", minimum: 1 },
                                    file: { type: "string", format: "binary" },
                                },
                                required: ["applicationId", "documentRequirementId", "file"],
                            },
                        },
                    },
                },
                errors: { "400": "The form fields or file are invalid; only one file can be uploaded.", "401": commonErrors["401"], "403": commonErrors["403"], "404": commonErrors["404"], "409": commonErrors["409"] },
            }),
        },
        "/api/documents/application/{applicationId}": {
            get: operation("listApplicationDocuments", "Documents", "List documents for an application", 200, "Documents for the application.", arrayOfEntities("documents"), { parameters: [pathId("applicationId")], errors: { "400": "Invalid application id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Application not found." } }),
        },
        "/api/documents/{documentId}": {
            get: operation("getDocument", "Documents", "Get document details", 200, "The document and extraction details.", wrappedEntity("document"), { parameters: [pathId("documentId")], errors: { "400": "Invalid document id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Document not found." } }),
            delete: operation("deleteDocument", "Documents", "Delete a document", 204, "The document was deleted.", undefined, { parameters: [pathId("documentId")], errors: { "400": "Invalid document id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Document not found." } }),
        },
        "/api/documents/{documentId}/file": {
            get: operation("downloadDocument", "Documents", "Download a document", 200, "The original document bytes.", { type: "string", format: "binary" }, {
                parameters: [pathId("documentId")],
                errors: { "400": "Invalid document id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Document not found." },
                description: "Returns the file using the original media type and an inline content disposition.",
                successContentType: "application/octet-stream",
            }),
        },
        "/api/documents/{documentId}/extract": {
            post: operation("rerunDocumentExtraction", "Documents", "Run document extraction again", 200, "The extraction result.", wrappedEntity("extraction"), { parameters: [pathId("documentId")], errors: { "400": "Invalid document id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Document not found." } }),
        },
        "/api/documents/{documentId}/fields": {
            get: operation("listExtractedFields", "Documents", "List extracted fields", 200, "Extracted fields requiring human confirmation when not yet verified.", arrayOfEntities("fields"), { parameters: [pathId("documentId")], errors: { "400": "Invalid document id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Document not found." } }),
            post: operation("addManualField", "Documents", "Add a field manually", 201, "The manually entered field.", wrappedEntity("field"), {
                parameters: [pathId("documentId")],
                requestBody: jsonBody("ManualFieldCreate"),
                errors: { "400": "fieldKey, fieldLabel, and value are required.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Document not found." },
            }),
        },
        "/api/documents/{documentId}/fields/{fieldId}/confirm": {
            put: operation("confirmExtractedField", "Documents", "Confirm an extracted field", 200, "The confirmed extracted field.", wrappedEntity("field"), {
                parameters: [pathId("documentId"), pathId("fieldId")],
                requestBody: jsonBody("ConfirmFieldRequest"),
                errors: { "400": "The document or field id is invalid, or value is not a string.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Document or field not found." },
            }),
        },
        "/api/documents/{documentId}/check": {
            post: operation("runDocumentChecks", "Documents", "Run validation checks for a document's application", 200, "Validation summary.", schemaRef("ValidationSummary"), { parameters: [pathId("documentId")], errors: { "400": "Invalid document id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Document not found." } }),
        },
        "/api/field-mappings/requirements/{documentRequirementId}": {
            get: operation("listFieldMappings", "Field mappings", "List field mappings for a requirement", 200, "Field mappings.", arrayOfEntities("mappings"), { parameters: [pathId("documentRequirementId")], errors: { "400": "Invalid document requirement id.", "401": commonErrors["401"], "403": "Staff role is required." } }),
            post: operation("createFieldMapping", "Field mappings", "Create a field mapping", 201, "The created field mapping.", wrappedEntity("mapping"), {
                parameters: [pathId("documentRequirementId")],
                requestBody: jsonBody("FieldMappingCreate"),
                errors: { "400": "The field mapping is invalid.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": commonErrors["404"] },
            }),
        },
        "/api/field-mappings/{mappingId}": {
            put: operation("updateFieldMapping", "Field mappings", "Update a field mapping", 200, "The updated field mapping.", wrappedEntity("mapping"), {
                parameters: [pathId("mappingId")],
                requestBody: jsonBody("FieldMappingUpdate"),
                errors: { "400": "The mapping id or update body is invalid.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": commonErrors["404"] },
            }),
            delete: operation("deleteFieldMapping", "Field mappings", "Delete a field mapping", 204, "The field mapping was deleted.", undefined, { parameters: [pathId("mappingId")], errors: { "400": "Invalid field mapping id.", "401": commonErrors["401"], "403": "Administrator role is required.", "404": commonErrors["404"] } }),
        },
        "/api/validation/applications/{applicationId}/check": {
            post: operation("runApplicationValidation", "Validation", "Run application validation", 200, "Validation summary. AI explanations may be generated asynchronously.", schemaRef("ValidationSummary"), { parameters: [pathId("applicationId")], errors: { "400": "Invalid application id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Application not found." } }),
        },
        "/api/validation/applications/{applicationId}/issues": {
            get: operation("listApplicationIssues", "Validation", "List application issues", 200, "Validation issues.", arrayOfEntities("issues"), {
                parameters: [
                    pathId("applicationId"),
                    query("status", schemaRef("IssueStatus"), "Filter by issue status."),
                    query("includeResolved", { type: "boolean", default: false }, "Include resolved or waived issues."),
                ],
                errors: { "400": "Invalid application id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Application not found." },
            }),
        },
        "/api/validation/issues/{issueId}": {
            patch: operation("resolveIssue", "Validation", "Resolve or waive an issue", 200, "The updated issue.", wrappedEntity("issue"), {
                parameters: [pathId("issueId")],
                requestBody: jsonBody("ResolveIssueRequest"),
                errors: { "400": "Issue id or resolution status is invalid.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Issue not found." },
            }),
        },
        "/api/ai/status": {
            get: operation("getAiStatus", "AI explanations", "Get AI provider availability", 200, "Configured provider, model, and whether responses use an external AI provider or template fallback.", {
                type: "object",
                properties: {
                    provider: { type: "string", enum: ["none", "openai", "gemini", "anthropic"] },
                    model: { type: ["string", "null"] },
                    available: { type: "boolean" },
                    mode: { type: "string", enum: ["ai", "template"] },
                },
                required: ["provider", "model", "available", "mode"],
            }, { public: true }),
        },
        "/api/ai/issues/{issueId}/explain": {
            post: operation("explainIssue", "AI explanations", "Explain a validation issue", 200, "Plain-language explanation and suggested action.", wrappedEntity("explanation"), {
                parameters: [pathId("issueId")],
                requestBody: jsonBody("ExplainIssueRequest"),
                errors: { "400": "Invalid issue id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Issue not found." },
            }),
        },
        "/api/ai/applications/{applicationId}/explain": {
            post: operation("explainApplicationIssues", "AI explanations", "Generate explanations for application issues", 200, "Issue explanations. The requested limit is clamped to 1 through 20.", arrayOfEntities("explanations"), {
                parameters: [pathId("applicationId")],
                requestBody: jsonBody("ExplainApplicationRequest"),
                errors: { "400": "Invalid application id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Application not found." },
            }),
        },
        "/api/ai/applications/{applicationId}/explanations": {
            get: operation("listApplicationExplanations", "AI explanations", "List saved application explanations", 200, "Saved AI or template explanations.", arrayOfEntities("explanations"), { parameters: [pathId("applicationId")], errors: { "400": "Invalid application id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Application not found." } }),
        },
        "/api/reviews/queue": {
            get: operation("getReviewQueue", "Reviews", "List the staff review queue", 200, "A paginated list of applications awaiting review.", pageResult("applications"), {
                parameters: [
                    ...pageParameters,
                    query("status", schemaRef("ApplicationStatus"), "Filter by application status."),
                    query("applicationTypeId", { type: "integer", minimum: 1 }, "Filter by application type."),
                ],
                errors: { "401": commonErrors["401"], "403": "Staff role is required." },
            }),
        },
        "/api/reviews/applications/{applicationId}/comments": {
            get: operation("listReviewComments", "Reviews", "List comments for an application", 200, "Review comments visible to the authenticated user.", arrayOfEntities("comments"), { parameters: [pathId("applicationId")], errors: { "400": "Invalid application id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Application not found." } }),
            post: operation("addReviewComment", "Reviews", "Add a review comment", 201, "The created comment.", wrappedEntity("comment"), {
                parameters: [pathId("applicationId")],
                requestBody: jsonBody("ReviewCommentCreate"),
                errors: { "400": "Application id or comment body is invalid.", "401": commonErrors["401"], "403": "Staff role is required.", "404": "Application not found." },
            }),
        },
        "/api/reviews/applications/{applicationId}/comments/{commentId}/resolve": {
            patch: operation("resolveReviewComment", "Reviews", "Resolve a review comment", 200, "The resolved comment.", wrappedEntity("comment"), { parameters: [pathId("applicationId"), pathId("commentId")], errors: { "400": "Invalid application or comment id.", "401": commonErrors["401"], "403": "Staff role is required.", "404": "Comment not found." } }),
        },
        "/api/reviews/applications/{applicationId}/history": {
            get: operation("getReviewHistory", "Reviews", "Get application review history", 200, "Review history.", arrayOfEntities("reviews"), { parameters: [pathId("applicationId")], errors: { "400": "Invalid application id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Application not found." } }),
        },
        "/api/reviews/applications/{applicationId}/decision": {
            post: operation("recordReviewDecision", "Reviews", "Record a review decision", 200, "The updated application status and recorded review.", {
                type: "object",
                properties: {
                    application: {
                        type: "object",
                        properties: {
                            id: { type: "integer" },
                            status: schemaRef("ApplicationStatus"),
                        },
                        required: ["id", "status"],
                    },
                    review: entity,
                },
                required: ["application", "review"],
            }, {
                parameters: [pathId("applicationId")],
                requestBody: jsonBody("ReviewDecisionRequest"),
                errors: { "400": "Application id or decision is invalid.", "401": commonErrors["401"], "403": "Staff role is required.", "404": "Application not found.", "409": "The application cannot be reviewed in its current state." },
            }),
        },
        "/api/notifications": {
            get: operation("listNotifications", "Notifications", "List the current user's notifications", 200, "A paginated notification list with unread count.", {
                type: "object",
                properties: {
                    notifications: { type: "array", items: entity },
                    total: { type: "integer", minimum: 0 },
                    unread: { type: "integer", minimum: 0 },
                    limit: { type: "integer", minimum: 1, maximum: 50 },
                    offset: { type: "integer", minimum: 0 },
                },
                required: ["notifications", "total", "unread", "limit", "offset"],
            }, {
                parameters: [
                    query("unreadOnly", { type: "boolean", default: false }, "Return only unread notifications."),
                    query("limit", { type: "integer", minimum: 1, maximum: 50, default: 20 }, "Page size."),
                    query("offset", { type: "integer", minimum: 0, default: 0 }, "Number of records to skip."),
                ],
                errors: { "401": commonErrors["401"] },
            }),
        },
        "/api/notifications/read-all": {
            post: operation("markAllNotificationsRead", "Notifications", "Mark all notifications as read", 200, "The number of updated notifications.", {
                type: "object",
                properties: { updated: { type: "integer", minimum: 0 } },
                required: ["updated"],
            }, { errors: { "401": commonErrors["401"] } }),
        },
        "/api/notifications/{notificationId}/read": {
            patch: operation("markNotificationRead", "Notifications", "Mark a notification as read", 200, "The updated notification.", wrappedEntity("notification"), { parameters: [pathId("notificationId")], errors: { "400": "Invalid notification id.", "401": commonErrors["401"], "404": "Notification not found." } }),
        },
        "/api/audit": {
            get: operation("listAuditEntries", "Audit", "List audit entries", 200, "A paginated audit log.", pageResult("entries"), {
                parameters: [
                    ...pageParameters.map((parameter) =>
                        parameter.name === "limit"
                            ? { ...parameter, schema: { type: "integer", minimum: 1, maximum: 200, default: 20 } }
                            : parameter,
                    ),
                    query("entityType", { type: "string" }, "Filter by entity type."),
                    query("entityId", { type: "string" }, "Filter by entity id."),
                    query("actorId", { type: "integer", minimum: 1 }, "Filter by actor id."),
                    query("action", { type: "string" }, "Filter by audit action."),
                ],
                errors: { "401": commonErrors["401"], "403": "Administrator role is required." },
            }),
        },
        "/api/audit/applications/{applicationId}": {
            get: operation("getApplicationAuditHistory", "Audit", "Get audit history for an application", 200, "Audit entries for the application.", arrayOfEntities("entries"), { parameters: [pathId("applicationId")], errors: { "400": "Invalid application id.", "401": commonErrors["401"], "403": commonErrors["403"], "404": "Application not found." } }),
        },
        "/api/reports/summary": {
            get: operation("getReportSummary", "Reports", "Get a summary report", 200, "Summary report for the requested period.", wrappedEntity("summary"), {
                parameters: [
                    query("from", { type: "string", format: "date-time" }, "Period start. Defaults to 30 days before to."),
                    query("to", { type: "string", format: "date-time" }, "Period end. Defaults to the current time."),
                ],
                errors: { "400": "from must be earlier than to.", "401": commonErrors["401"], "403": "Staff role is required." },
            }),
        },
    },
    components: {
        securitySchemes: {
            BearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description: "Use the accessToken returned by sign-in, registration, or token refresh. Access tokens expire after 15 minutes; refresh them through POST /api/user/refresh.",
            },
        },
        schemas: {
            ErrorResponse: {
                oneOf: [
                    {
                        type: "object",
                        properties: {
                            message: { type: "string" },
                        },
                        required: ["message"],
                    },
                    {
                        type: "object",
                        properties: {
                            error: {
                                type: "object",
                                properties: {
                                    code: { type: "string" },
                                    message: { type: "string" },
                                    details: {},
                                },
                                required: ["code", "message"],
                            },
                        },
                        required: ["error"],
                    },
                ],
            },
            UserRole: { type: "string", enum: ["applicant", "reviewer", "admin"] },
            ApplicationStatus: { type: "string", enum: ["draft", "submitted", "processing", "under_review", "needs_correction", "approved", "rejected"] },
            IssueStatus: { type: "string", enum: ["open", "resolved", "waived"] },
            IssueSeverity: { type: "string", enum: ["low", "medium", "high", "critical"] },
            IssueType: { type: "string", enum: ["missing_field", "invalid_format", "name_mismatch", "date_mismatch", "identifier_mismatch", "unreadable_document", "unconfirmed_extraction"] },
            ReviewDecision: { type: "string", enum: ["approved", "rejected", "changes_requested"] },
            CommentVisibility: { type: "string", enum: ["applicant", "internal"] },
            DocumentRuleType: { type: "string", enum: ["required", "min_length", "max_length", "pattern", "date_format", "one_of", "range", "identifier_format"] },
            IssueSeveritySchema: { type: "string", enum: ["low", "medium", "high", "critical"] },
            FieldDataType: { type: "string", enum: ["text", "date", "number", "identifier"] },
            User: {
                type: "object",
                properties: {
                    id: { type: "integer", minimum: 1 },
                    email: { type: "string", format: "email" },
                    username: { type: "string" },
                    role: schemaRef("UserRole"),
                },
                required: ["id", "email", "username", "role"],
            },
            TokenPair: {
                type: "object",
                properties: {
                    accessToken: { type: "string" },
                    refreshToken: { type: "string" },
                    tokenType: { type: "string", enum: ["Bearer"] },
                    expiresIn: { type: "integer", example: 900 },
                    refreshExpiresIn: { type: "integer", example: 604800 },
                    refreshJti: { type: "string" },
                    refreshExpiresAt: { type: "string", format: "date-time" },
                },
                required: ["accessToken", "refreshToken", "tokenType", "expiresIn", "refreshExpiresIn", "refreshJti", "refreshExpiresAt"],
            },
            AuthSession: {
                type: "object",
                properties: {
                    user: schemaRef("User"),
                    tokens: schemaRef("TokenPair"),
                },
                required: ["user", "tokens"],
            },
            ApplicantProfile: {
                type: "object",
                properties: {
                    id: { type: "integer" },
                    userId: { type: "integer" },
                    firstName: { type: ["string", "null"] },
                    lastName: { type: ["string", "null"] },
                    dateOfBirth: { type: ["string", "null"], format: "date" },
                    phoneNumber: { type: ["string", "null"] },
                    addressLine1: { type: ["string", "null"] },
                    addressLine2: { type: ["string", "null"] },
                    city: { type: ["string", "null"] },
                    state: { type: ["string", "null"] },
                    postalCode: { type: ["string", "null"] },
                    country: { type: ["string", "null"] },
                },
                required: ["id", "userId"],
            },
            Application: {
                type: "object",
                properties: {
                    id: { type: "integer" },
                    userId: { type: "integer" },
                    applicationTypeId: { type: "integer" },
                    status: schemaRef("ApplicationStatus"),
                    data: { type: "object", additionalProperties: true },
                    submittedAt: { type: ["string", "null"], format: "date-time" },
                },
                required: ["id", "userId", "applicationTypeId", "status", "data"],
                additionalProperties: true,
            },
            ValidationSummary: {
                type: "object",
                properties: {
                    applicationId: { type: "integer" },
                    created: { type: "integer" },
                    openIssues: { type: "integer" },
                    critical: { type: "integer" },
                    high: { type: "integer" },
                    medium: { type: "integer" },
                    low: { type: "integer" },
                    manualReviewCount: { type: "integer" },
                },
                required: ["applicationId", "created", "openIssues", "critical", "high", "medium", "low", "manualReviewCount"],
            },
            LoginRequest: {
                type: "object",
                properties: {
                    email: { type: "string", format: "email" },
                    password: { type: "string", format: "password" },
                },
                required: ["email", "password"],
                additionalProperties: false,
            },
            RefreshRequest: {
                type: "object",
                properties: { refreshToken: { type: "string" } },
                required: ["refreshToken"],
            },
            RegisterRequest: {
                type: "object",
                properties: {
                    username: { type: "string", maxLength: 100 },
                    email: { type: "string", format: "email" },
                    password: { type: "string", format: "password" },
                    confirmpassword: { type: "string", format: "password" },
                    firstName: { type: "string", maxLength: 100 },
                    lastName: { type: "string", maxLength: 100 },
                },
                required: ["username", "email", "password", "confirmpassword"],
                additionalProperties: false,
            },
            LogoutRequest: {
                type: "object",
                properties: { refreshToken: { type: "string" } },
                additionalProperties: false,
            },
            RoleUpdateRequest: {
                type: "object",
                properties: { role: schemaRef("UserRole") },
                required: ["role"],
                additionalProperties: false,
            },
            ApplicantProfilePatch: {
                type: "object",
                minProperties: 1,
                properties: {
                    firstName: { type: "string", minLength: 1, maxLength: 100 },
                    lastName: { type: "string", minLength: 1, maxLength: 100 },
                    dateOfBirth: { type: ["string", "null"], description: "YYYY-MM-DD or DD-MM-YYYY; cannot be a future date." },
                    phoneNumber: { type: ["string", "null"], maxLength: 30 },
                    addressLine1: { type: ["string", "null"], maxLength: 255 },
                    addressLine2: { type: ["string", "null"], maxLength: 255 },
                    city: { type: ["string", "null"], maxLength: 100 },
                    state: { type: ["string", "null"], maxLength: 100 },
                    postalCode: { type: ["string", "null"], maxLength: 30 },
                    country: { type: ["string", "null"], maxLength: 100 },
                },
                additionalProperties: false,
            },
            ApplicationTypeCreate: {
                type: "object",
                properties: {
                    name: { type: "string", minLength: 1, maxLength: 150 },
                    slug: { type: "string", maxLength: 150, pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
                    description: { type: ["string", "null"], maxLength: 2000 },
                },
                required: ["name"],
                additionalProperties: false,
            },
            ApplicationTypeUpdate: {
                type: "object",
                minProperties: 1,
                properties: {
                    name: { type: "string", minLength: 1, maxLength: 150 },
                    slug: { type: "string", maxLength: 150, pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
                    description: { type: ["string", "null"], maxLength: 2000 },
                    isActive: { type: "boolean" },
                },
                additionalProperties: false,
            },
            ChecklistItemCreate: {
                type: "object",
                properties: {
                    label: { type: "string", minLength: 1, maxLength: 200 },
                    description: { type: ["string", "null"], maxLength: 2000 },
                    isRequired: { type: "boolean", default: true },
                    sortOrder: { type: "integer", minimum: 0, default: 0 },
                },
                required: ["label"],
                additionalProperties: false,
            },
            ChecklistItemUpdate: {
                type: "object",
                minProperties: 1,
                properties: {
                    label: { type: "string", minLength: 1, maxLength: 200 },
                    description: { type: ["string", "null"], maxLength: 2000 },
                    isRequired: { type: "boolean" },
                    sortOrder: { type: "integer", minimum: 0 },
                },
                additionalProperties: false,
            },
            ApplicationCreate: {
                type: "object",
                properties: {
                    applicationTypeId: { type: "integer", minimum: 1 },
                    data: { type: "object", additionalProperties: true, default: {} },
                },
                required: ["applicationTypeId"],
                additionalProperties: false,
            },
            ApplicationUpdate: {
                type: "object",
                properties: { data: { type: "object", additionalProperties: true } },
                required: ["data"],
                additionalProperties: false,
            },
            DocumentCategoryCreate: {
                type: "object",
                properties: {
                    name: { type: "string", minLength: 1, maxLength: 150 },
                    slug: { type: "string", maxLength: 150, pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
                    description: { type: ["string", "null"], maxLength: 2000 },
                },
                required: ["name"],
                additionalProperties: false,
            },
            DocumentCategoryUpdate: {
                type: "object",
                minProperties: 1,
                properties: {
                    name: { type: "string", minLength: 1, maxLength: 150 },
                    slug: { type: "string", maxLength: 150, pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
                    description: { type: ["string", "null"], maxLength: 2000 },
                    isActive: { type: "boolean" },
                },
                additionalProperties: false,
            },
            DocumentRequirementCreate: {
                type: "object",
                properties: {
                    documentCategoryId: { type: "integer", minimum: 1 },
                    title: { type: "string", minLength: 1, maxLength: 200 },
                    instructions: { type: ["string", "null"], maxLength: 4000 },
                    isRequired: { type: "boolean", default: true },
                    acceptedMimeTypes: {
                        type: "array",
                        minItems: 1,
                        maxItems: 10,
                        items: { type: "string", pattern: "^[a-z0-9.+-]+/[a-z0-9.+-]+$" },
                        default: ["application/pdf", "image/jpeg", "image/png"],
                    },
                    maxFileSizeMb: { type: "integer", minimum: 1, maximum: 100, default: 10 },
                    sortOrder: { type: "integer", minimum: 0, default: 0 },
                },
                required: ["documentCategoryId", "title"],
                additionalProperties: false,
            },
            DocumentRequirementUpdate: {
                type: "object",
                minProperties: 1,
                properties: {
                    documentCategoryId: { type: "integer", minimum: 1 },
                    title: { type: "string", minLength: 1, maxLength: 200 },
                    instructions: { type: ["string", "null"], maxLength: 4000 },
                    isRequired: { type: "boolean" },
                    acceptedMimeTypes: { type: "array", minItems: 1, maxItems: 10, items: { type: "string", pattern: "^[a-z0-9.+-]+/[a-z0-9.+-]+$" } },
                    maxFileSizeMb: { type: "integer", minimum: 1, maximum: 100 },
                    sortOrder: { type: "integer", minimum: 0 },
                },
                additionalProperties: false,
            },
            DocumentRuleCreate: {
                type: "object",
                properties: {
                    applicationTypeId: { type: ["integer", "null"], minimum: 1 },
                    documentRequirementId: { type: ["integer", "null"], minimum: 1 },
                    fieldKey: { type: "string", pattern: "^[a-z][a-z0-9_]{1,79}$" },
                    label: { type: "string", minLength: 1, maxLength: 120 },
                    ruleType: schemaRef("DocumentRuleType"),
                    pattern: { type: ["string", "null"], maxLength: 300 },
                    config: { type: ["object", "null"], additionalProperties: true },
                    severity: schemaRef("IssueSeveritySchema"),
                    message: { type: ["string", "null"], maxLength: 500 },
                    isActive: { type: "boolean", default: true },
                    sortOrder: { type: "integer", minimum: 0, default: 0 },
                },
                required: ["fieldKey", "label", "ruleType"],
                additionalProperties: false,
                description: "Set applicationTypeId and/or documentRequirementId to choose the rule scope.",
            },
            DocumentRuleUpdate: {
                type: "object",
                minProperties: 1,
                properties: {
                    applicationTypeId: { type: ["integer", "null"], minimum: 1 },
                    documentRequirementId: { type: ["integer", "null"], minimum: 1 },
                    fieldKey: { type: "string", pattern: "^[a-z][a-z0-9_]{1,79}$" },
                    label: { type: "string", minLength: 1, maxLength: 120 },
                    ruleType: schemaRef("DocumentRuleType"),
                    pattern: { type: ["string", "null"], maxLength: 300 },
                    config: { type: ["object", "null"], additionalProperties: true },
                    severity: schemaRef("IssueSeveritySchema"),
                    message: { type: ["string", "null"], maxLength: 500 },
                    isActive: { type: "boolean" },
                    sortOrder: { type: "integer", minimum: 0 },
                },
                additionalProperties: false,
            },
            FieldMappingCreate: {
                type: "object",
                properties: {
                    targetKey: { type: "string", pattern: "^[a-z][a-z0-9_]{1,79}$" },
                    fieldKey: { type: "string", pattern: "^[a-z][a-z0-9_]{1,79}$" },
                    label: { type: "string", minLength: 1, maxLength: 120 },
                    dataType: schemaRef("FieldDataType"),
                    extractorPattern: { type: ["string", "null"], maxLength: 500 },
                    isRequired: { type: "boolean", default: true },
                    isActive: { type: "boolean", default: true },
                    sortOrder: { type: "integer", minimum: 0, default: 0 },
                },
                required: ["targetKey", "label"],
                additionalProperties: false,
            },
            FieldMappingUpdate: {
                type: "object",
                minProperties: 1,
                properties: {
                    targetKey: { type: "string", pattern: "^[a-z][a-z0-9_]{1,79}$" },
                    fieldKey: { type: "string", pattern: "^[a-z][a-z0-9_]{1,79}$" },
                    label: { type: "string", minLength: 1, maxLength: 120 },
                    dataType: schemaRef("FieldDataType"),
                    extractorPattern: { type: ["string", "null"], maxLength: 500 },
                    isRequired: { type: "boolean" },
                    isActive: { type: "boolean" },
                    sortOrder: { type: "integer", minimum: 0 },
                },
                additionalProperties: false,
            },
            ManualFieldCreate: {
                type: "object",
                properties: {
                    fieldKey: { type: "string", minLength: 1, maxLength: 80 },
                    fieldLabel: { type: "string", minLength: 1, maxLength: 120 },
                    value: { type: "string", minLength: 1, maxLength: 500 },
                },
                required: ["fieldKey", "fieldLabel", "value"],
                additionalProperties: false,
            },
            ConfirmFieldRequest: {
                type: "object",
                properties: { value: { type: "string", maxLength: 500 } },
                additionalProperties: false,
            },
            ResolveIssueRequest: {
                type: "object",
                properties: {
                    status: { type: "string", enum: ["resolved", "waived"] },
                    note: { type: "string" },
                },
                required: ["status"],
                additionalProperties: false,
            },
            ExplainIssueRequest: {
                type: "object",
                properties: { regenerate: { type: "boolean", default: false } },
                additionalProperties: false,
            },
            ExplainApplicationRequest: {
                type: "object",
                properties: { limit: { type: "integer", minimum: 1, maximum: 20, default: 5 } },
                additionalProperties: false,
            },
            ReviewCommentCreate: {
                type: "object",
                properties: {
                    body: { type: "string", minLength: 1, maxLength: 4000 },
                    visibility: { type: "string", enum: ["applicant", "internal"], default: "applicant" },
                    issueId: { type: ["integer", "null"], minimum: 1 },
                },
                required: ["body"],
                additionalProperties: false,
            },
            ReviewDecisionRequest: {
                type: "object",
                properties: {
                    decision: schemaRef("ReviewDecision"),
                    summary: { type: "string" },
                    comment: { type: "string" },
                    commentVisibility: { type: "string", enum: ["applicant", "internal"], default: "applicant" },
                },
                required: ["decision"],
                additionalProperties: false,
            },
        },
    },
};
