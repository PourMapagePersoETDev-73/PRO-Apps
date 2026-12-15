# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document in `/users/{userId}` and its subcollections (`jobs`, `targetCompanies`, `calendarEvents`, `todos`, `memos`, `plannerTasks`, `studies`, `dilatationRecords`, `customApps`, `settings`) is owned exclusively by `userId == request.auth.uid`, with `email_verified == true`.
2. **Master Gate**: Every subcollection read (`get`), create, update, and delete verifies `exists(/databases/$(database)/documents/users/$(userId))` (or `existsAfter` on atomic initial provisioning).
3. **No PII Storage**: User profile `/users/{userId}` stores only `uid`, `displayName`, `createdAt`, `updatedAt`; emails and phone numbers are never persisted in `users`.
4. **Immutable Ownership & Creation Timestamps**: `ownerId` and `createdAt` cannot be modified after document creation (`incoming().ownerId == existing().ownerId && incoming().createdAt == existing().createdAt`).
5. **Server Timestamp Enforcement**: `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
6. **Strict Schema & Size Guards**: Every document enforces exact key allowlists (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), type checks, enum checks, bounded array `.size() <= MAX`, and regex/length limits on every string and document ID (`^[a-zA-Z0-9_-]{1,128}$`).
7. **List Query Enforcement**: `/users/{userId}` forbids `list` completely (`allow list: if false`). Subcollection `list` explicitly evaluates `isOwner(userId) && resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. Unauthenticated read of `/users/uid1/jobs/job1`.
2. Authenticated unverified email (`email_verified: false`) attempting create in `/users/uid1/jobs/job1`.
3. Cross-tenant `get` or `list`: `uid2` reading `/users/uid1/jobs`.
4. Identity spoofing on create: `uid1` writing `/users/uid1/jobs/job1` with `ownerId: "uid2"`.
5. Shadow field injection: `uid1` writing `/users/uid1/jobs/job1` with extra ghost field `isAdmin: true`.
6. Malicious document ID poisoning: `uid1` creating `/users/uid1/jobs/bad$id!...` or >128 chars.
7. Resource exhaustion (string > limit): `uid1` creating a job with `poste` of 5000 chars (limit 250).
8. Array exhaustion: `uid1` creating a job with `matchingSkills` of 100 items (limit 40) or non-string first item `[123]`.
9. Client timestamp forgery: `uid1` creating `/users/uid1/todos/t1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
10. Immutable field mutation on update: `uid1` updating `/users/uid1/jobs/job1` changing `ownerId` or `createdAt`.
11. Orphaned subcollection write: `uid1` creating `/users/uid1/jobs/job1` when `/users/uid1` does not exist.
12. `list` scraping on `/users`: any signed-in user querying `collection(db, 'users')`.
