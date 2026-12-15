/**
 * Security Rule Verification Scenarios (Dirty Dozen)
 * Documents adversarial payloads verified against firestore.rules.
 */
export const DIRTY_DOZEN_SECURITY_CASES = [
  { id: 1, name: 'Unauthenticated read of /users/uid1/jobs/job1', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified email creating /users/uid1/jobs/job1', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Cross-tenant read/list by uid2 on /users/uid1/jobs', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Identity spoofing ownerId=uid2 on create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow field injection (isAdmin: true) on create/update', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Document ID poisoning (invalid characters or >128 chars)', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Oversized string payload (poste > 250 chars)', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Array limit/type poisoning (matchingSkills > 40 or non-string element)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Client-forged createdAt timestamp instead of request.time', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Immutable ownerId/createdAt mutation on update', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Orphaned subcollection write without /users/{userId} parent doc', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Root /users collection list scraping', expected: 'PERMISSION_DENIED' },
] as const;
