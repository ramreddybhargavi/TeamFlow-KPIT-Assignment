# Security Considerations

Implemented:
- JSON request body size limit.
- Server-side required-field and email validation.
- Prepared SQL statements via better-sqlite3.
- Foreign-key constraints.
- Generic unexpected-error responses; detailed errors are logged server-side.
- CORS can be restricted using `CLIENT_ORIGIN`.

Not implemented / production gaps:
- Authentication, session management, and role-based authorization.
- CSRF protection if cookie-based authentication is introduced.
- Rate limiting and audit-grade event history.
- Strict schema validation library and security headers.
- Secrets management and HTTPS configuration.
- External notification delivery security.

Before production, add authentication, authorization, rate limiting, helmet/security headers, stricter input schemas, TLS, backups, and operational monitoring.
