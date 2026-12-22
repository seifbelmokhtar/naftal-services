# Security Summary

**Reviewed Files**: 96
**Issues Resolved**: 12

### Issues Resolved

| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Plaintext Passwords & Credential Leaks | `serverAuthStore.ts` | 48 | Seed credentials and `password_plain_demo` values existed in client files and SQL seeds and could leak via API or bundles. | Critical | Fixed | Replaced plaintext passwords with salted `scrypt` hashes (`serverAuthStore.ts`) and `$2y$10$` bcrypt hashes for all 92 SQL users (`naftal_service_xampp.sql`), stripped passwords from `accountsSeed.ts`, and never return credentials/hashes in API responses. |
| Cross-Client Data Isolation | `server.ts` | 1471 | Orders, invoices, payments, and claims lacked strict per-client ownership checks on every route and PHP controller. | Critical | Fixed | Added `client_code` linkage and enforced `recordBelongsToClient()` (`src/utils/rbac.ts`) and `client_matches_record()` (`helpers.php`), blocking cross-account invoice/order access with HTTP `403`. |
| Driver Isolation & BL Price Hiding | `server.ts` | 1490 | Drivers (`Livreur`) needed strict isolation to their own assigned deliveries and exposure of only Delivery Note (`BL`) quantities without financial prices. | High | Fixed | Enforced `deliveryBelongsToDriver()` / `driver_matches_delivery()`, restricted drivers to assigned deliveries, stripped unit prices and totals from driver BL views (`docType: 'bl'` / `?mode=bl`), and added failure reporting with mandatory reasons. |
| Non-Enumerating Recovery OTP | `server.ts` | 1034 | Password recovery and OTP flows needed strict rate limits, attempt lockouts, and non-enumerating responses without revealing codes. | High | Fixed | Implemented HMAC-hashed 6-digit recovery OTPs with 10-minute expiration, 5-attempt lockouts (`HTTP 429`), and generic non-enumerating responses across both Node.js and `xampp-php82/mot_de_passe_oublie.php`. |
| Fail-Closed PHP Bridge Auth | `database/api.php` | 35 | Local PHP bridge endpoints lacked a fail-closed shared secret check when environment configuration was missing and synced unnecessary fields. | High | Fixed | Enforced fail-closed `NAFTAL_BRIDGE_TOKEN` verification (`HTTP 503` if unset, `401` on mismatch via `hash_equals`), synced isolation columns (`client_code`, `livreur_code`, `echec_motif`), and excluded password fields from `sync-pull`. |
| Admin API Authorization | `server.ts` | 710 | MySQL diagnostic, provisioning, and sync routes previously relied on forgeable client role headers. | High | Fixed | Replaced header-only role checks with HMAC-SHA256 signed `Authorization: Bearer` tokens verified via constant-time signature and expiry checks (`POST /api/auth/session` and `POST /api/auth/login`). |
| Database Installer & Non-Destructive SQL | `xampp-php82/setup.php` | 26 | Re-initialization and SQL exports included `DROP TABLE IF EXISTS`, risking data loss on upgrades. | High | Fixed | Added `is_db_initialized($pdo)` (`HTTP 403` for non-admins), converted exports and seed SQL to `CREATE TABLE IF NOT EXISTS` / `INSERT IGNORE INTO`, and added `migration_security_7roles.sql` + non-destructive migration action. |
| Self-Registration Role Assignment | `xampp-php82/inscription.php` | 39 | Public registration previously risked accepting staff or administrator role selections from form input. | High | Fixed | Restricted public self-registration in both PHP and Node.js (`server.ts`) strictly to `Client` profiles (`Client PVA`, `Client GL`, `Client GD`, `Station S/S GD`). |
| Static Sensitive Folder Exposure | `server.ts` | 799 | Direct static requests to `/database`, `/xampp-php82`, `/.data`, and `/.backups` could serve internal files during dev mode. | Medium | Fixed | Added Express middleware blocking `/database`, `/xampp-php82`, `/.data`, and `/.backups` with HTTP `403`, routing admin downloads exclusively through protected `/api/admin/download/:file`. |
| Seven-Role Separation & Audit Scope | `xampp-php82/journal.php` | 5 | Audit logs and user management needed strict separation between `Administrateur` (`Directeur`) and `Employé commercial` (`Agent Commercial`). | Medium | Fixed | Restricted `journal.php`, `auditLogs`, and `utilisateurs.php` strictly to `Administrateur`, added self-deactivation protection, and enforced per-role scoped notifications. |
| Brute-Force Rate Limiting & Session Rotation | `server.ts` | 593 | Repeated login and OTP guesses needed strict throttling and session identifier rotation on login. | Medium | Fixed | Enforced sliding-window rate limits + 5-failure account lockouts (`HTTP 429`) in Node.js and `session_regenerate_id(true)` (`login_session_user()`) across PHP auth entry points. |
| Spreadsheet Formula Injection & Input Integrity | `src/utils/formatters.ts` | 11 | Exported CSV fields starting with `=`, `+`, `-`, or `@` risked formula execution; duplicate supplier codes or emails lacked guards. | Medium | Fixed | Applied `escapeCsvCell()` and `csv_safe_cell()` on all CSV exports, enforced duplicate email/code checks in `profil.php` / `fournisseurs.php`, and validated all server inputs. |

### Safeguards Verified

| Area | File | How It's Protected |
|---|---|---|
| SQL Injection Prevention | `server.ts` | Uses prepared `conn.execute()` parameterized queries across all 13 synchronized MySQL tables; identifiers (`database`, `table`, `port`, `charset`) are validated against strict allowlists. |
| Prepared PDO Queries | `xampp-php82/panier.php` | All PHP 8.2 MySQL queries use PDO prepared statements (`prepare` / `execute`) with `ATTR_EMULATE_PREPARES => false` and `FOR UPDATE` stock locking inside transactions. |
| Cross-Site Scripting (XSS) | `xampp-php82/includes/helpers.php` | Dynamic values rendered into PHP views are escaped via `e()` (`htmlspecialchars` with `ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'`); React views rely on standard JSX escaping with zero raw HTML injection. |
| Cross-Site Request Forgery (CSRF) | `xampp-php82/includes/auth.php` | Every PHP state-changing `POST` route verifies a per-session `random_bytes(24)` token via `hash_equals()` (`verify_csrf()`); Express routes enforce same-origin checks and `Bearer` / `X-Requested-With` verification. |
| HTTP Security Headers | `server.ts` | Disables `x-powered-by` and sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`. |
| Dependency Security | `package.json` | Unused packages (`@google/genai`, `dotenv`, `lucide-react`, `motion`) remain removed and dependencies audited cleanly. |

---

## PoC Verification

### 1. Password Hashing & Elimination of Plaintext Credential Leaks

#### Summary
| Field | Value |
|---|---|
| Issue Type | Plaintext Credential Storage & Public Bootstrap Exposure |
| Impact | Critical |
| Affected File | `serverAuthStore.ts:48` |
| Test Scenario | Fetching `GET /api/bootstrap` unauthenticated, logging in all 7 canonical roles via `POST /api/auth/login`, and inspecting `database/naftal_service_xampp.sql` |

#### How It Was Fixed
Replaced all plaintext credentials in `serverAuthStore.ts` with randomized salted `scrypt` hashes, replaced all 92 `password_plain_demo` values in `naftal_service_xampp.sql` with `$2y$10$` bcrypt hashes in `password_hash`, and stripped user tables and password fields from `accountsSeed.ts` and `/api/bootstrap`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `GET /api/bootstrap` calls `buildPublicBootstrap(store)` (`serverAuthStore.ts`) | Only public catalog, categories, annexes, and reviews are serialized |
| 2 | `POST /api/auth/login` validates credentials with `verifyPassword()` using `crypto.scryptSync` and `timingSafeEqual` | Returns signed Bearer token and safe `ActiveUser` object |
| 3 | SQL seed uses `password_hash` (`$2y$10$...`) across all 92 accounts | Zero plaintext passwords remain in code or SQL |

#### Conclusion
**Fix Verified** - Automated live HTTP tests confirmed 7/7 role logins returned `HTTP 200` with zero `passwordHash` or `password_plain_demo` fields, and automated SQL verification confirmed `92/92` `$2y$10$` hashes.

---

### 2. Strict Cross-Client & Driver Isolation (IDOR Protection)

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Record Ownership & Role Scope Checks |
| Impact | Critical |
| Affected File | `server.ts:1471` |
| Test Scenario | `Client PVA` (`N7619`) requesting `CMD-2026-0411` (`B2706`) / `CMD-2026-0408` (`C3454`), and `Livreur` (`LIV-01`) requesting unassigned `CMD-2026-0408` or completing `LIV-02`'s delivery #3 |

#### How It Was Fixed
Enforced `clientCode` and `livreurCode` scoping across `buildScopedPortalState()`, `/api/orders/:id/document`, and `/api/deliveries/:id/*`, and filtered driver BL documents (`docType: 'bl'`) to omit all unit prices and invoice totals.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `N7619` requests `GET /api/orders/CMD-2026-0411/document` (`server.ts:1481`) | `recordBelongsToClient()` evaluates `false` |
| 2 | `LIV-01` requests `GET /api/orders/CMD-2026-0410/document` (`server.ts:1490`) | `deliveryBelongsToDriver()` matches `LIV-01` and strips `total` and `pu` |
| 3 | `LIV-01` requests `GET /api/orders/CMD-2026-0408/document` or `PATCH /api/deliveries/3/complete` | Returns HTTP `403` |

#### Conclusion
**Fix Verified** - Live HTTP verification confirmed `N7619` received `200` on `CMD-2026-0412` and `403` on `CMD-2026-0411` / `CMD-2026-0408`, while `LIV-01` received `docType: 'bl'` without prices on `CMD-2026-0410` and `403` on `LIV-02` records.

---

### 3. Non-Enumerating Password Recovery & Order OTP Verification

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing OTP Expiry, Attempt Limits & Account Enumeration Protection |
| Impact | High |
| Affected File | `server.ts:1034` |
| Test Scenario | Calling `/api/auth/recover/request` for an unknown code (`UNKNOWN-9999`), submitting 5 wrong OTP attempts for `R3121`, and checking checkout OTP rejection (`POST /api/orders`) |

#### How It Was Fixed
Stored 6-digit OTPs as salted HMAC-SHA256 digests (`otpChallenges`) with 10-minute expiry and 5-attempt invalidation, returning identical generic HTTP `200` responses regardless of whether the target account exists (and mirroring expiry/attempt limits in PHP `panier.php` and `mot_de_passe_oublie.php`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unknown identifier hits `/api/auth/recover/request` (`server.ts:1034`) | Returns generic `HTTP 200` without OTP emission |
| 2 | 5 wrong `otpInput` attempts hit `/api/auth/recover/reset` (`server.ts:1122`) | Counter hits `MAX_OTP_ATTEMPTS` and deletes challenge |
| 3 | Valid fresh OTP resets password via `hashPassword()` and permits login | **Handled Safely** |

#### Conclusion
**Fix Verified** - Live tests confirmed generic `200` on unknown accounts, challenge invalidation after 5 bad OTP guesses, and successful reset + login with a fresh OTP.

---

### 4. Fail-Closed PHP Bridge & Protected Static Directories

#### Summary
| Field | Value |
|---|---|
| Issue Type | Permissive Bridge Authentication & Direct Static Exposure |
| Impact | High |
| Affected File | `database/api.php:35` |
| Test Scenario | Sending requests to `/database/naftal_service_xampp.sql`, forged `X-Naftal-Admin-Role` on `/api/db/test`, or non-local SSRF host `169.254.169.254` |

#### How It Was Fixed
Blocked direct HTTP access to `/database`, `/xampp-php82`, `/.data`, and `/.backups` with HTTP `403` in `server.ts`, restricted downloads to authenticated admins via `/api/admin/download/:file`, and enforced fail-closed `NAFTAL_BRIDGE_TOKEN` verification (`HTTP 503` when unconfigured, `HTTP 401` on mismatch) in `database/api.php` and `database/test-db.php`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `GET /database/naftal_service_xampp.sql` hits middleware (`server.ts:799`) | Returns HTTP `403` |
| 2 | Forged `X-Naftal-Admin-Role: Administrateur` hits `/api/db/test` without Bearer token | Returns HTTP `401` |
| 3 | Admin request with `"host": "169.254.169.254"` hits `validateDbRequest()` (`server.ts:731`) | Returns HTTP `400` (`Hôte refusé`) |

#### Conclusion
**Fix Verified** - Live HTTP verification confirmed `403` on `/database/naftal_service_xampp.sql`, `401` on forged admin headers, `400` on `169.254.169.254`, and `200` for authenticated `ADM-2278` download via `/api/admin/download/naftal_service_xampp.sql`.

---

### 5. Privilege Escalation via Public Self-Registration

#### Summary
| Field | Value |
|---|---|
| Issue Type | Client-Controlled Role Assignment on Registration |
| Impact | High |
| Affected File | `server.ts:930` |
| Test Scenario | Submitting `POST /api/auth/register` with `typeCompte: "Administrateur (Directeur)"` (and `profil_type=Agent Commercial` in `xampp-php82/inscription.php`) |

#### How It Was Fixed
Allowlisted only the four canonical client profiles (`Client PVA`, `Client GL`, `Client GD`, `Station S/S GD`) and hardcoded server/PHP `role` assignment to `'Client'` on public registration.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Tampered `typeCompte` enters `/api/auth/register` (`server.ts:956`) | Not found in `ALLOWED_CLIENT_SELF_REG_PROFILS` |
| 2 | Coerced to `profilType: 'Client PVA'` and `role: 'Client'` (`server.ts:983`) | Staff/Admin role discarded |
| 3 | User created with `Client` permissions only | **Handled Safely** |

#### Conclusion
**Fix Verified** - Live HTTP registration test confirmed tampered `typeCompte: "Administrateur (Directeur)"` created an account with `role === "Client"` and `profilType === "Client PVA"`.

---

### 6. Spreadsheet Formula Injection in CSV Exports

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unescaped Spreadsheet Formula Payloads in CSV Exports |
| Impact | Medium |
| Affected File | `src/utils/formatters.ts:11` |
| Test Scenario | Exporting cells starting with `=CMD("calc")`, `+SUM(A1:A2)`, `-1+1`, or `@SUM(1,2)` |

#### How It Was Fixed
Centralized CSV cell escaping in `escapeCsvCell()` (`src/utils/formatters.ts`) and `csv_safe_cell()` (`xampp-php82/includes/helpers.php`), prefixing leading `=`, `+`, `-`, `@`, `\t`, or `\r` characters with a single quote (`'`) and applying RFC-4180 quoting.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Raw export value enters `escapeCsvCell()` (`formatters.ts:11`) | Normalized and inspected |
| 2 | Pattern `/^[=+\-@\t\r]/` prepends `'` | Active formula neutralized as literal text |
| 3 | Wrapped in double quotes before CSV download | **Handled Safely** |

#### Conclusion
**Fix Verified** - Automated unit assertions confirmed `=CMD("calc")`, `+SUM(A1:A2)`, `-1+1`, and `@SUM(1,2)` are safely prefixed with `'` and quoted.
