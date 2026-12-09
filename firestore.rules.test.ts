import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesContent = fs.readFileSync(
  path.resolve(process.cwd(), 'firestore.rules'),
  'utf-8'
);

test('Firestore security rules enforce all Dirty Dozen zero-trust invariants', () => {
  // 1. Default-deny catch-all at top of rules
  assert.ok(
    rulesContent.includes('match /{document=**}') &&
      rulesContent.includes('allow read, write: if false;'),
    'Must include default-deny catch-all'
  );

  // 2. Email spoofing prevention: requires email_verified == true
  assert.ok(
    rulesContent.includes('request.auth.token.email_verified == true'),
    'Must verify email_verified == true'
  );

  // 3. Bootstrapped Master Admin email check
  assert.ok(
    rulesContent.includes("request.auth.token.email == 'info.dhinakaran@gmail.com'"),
    'Must verify Master Admin email'
  );

  // 4. Path ID poisoning guard (isValidId)
  assert.ok(
    rulesContent.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')") &&
      rulesContent.includes('id.size() <= 128'),
    'Must validate path IDs with regex and size bounds'
  );

  // 5. Strict key allowlists (hasAll + hasOnly) on all entities
  assert.ok(
    rulesContent.includes('data.keys().hasAll(') &&
      rulesContent.includes('data.keys().hasOnly('),
    'Must enforce hasAll and hasOnly on entity blueprints'
  );

  // 6. 10-user team cap enforcement
  assert.ok(
    rulesContent.includes('data.memberCount <= 10') &&
      rulesContent.includes('.data.memberCount < 10'),
    'Must cap team members at 10'
  );

  // 7. Self-assigned Master Admin prevention on team join
  assert.ok(
    rulesContent.includes("incoming().role != 'Master Admin'"),
    'Must forbid non-admin users from self-assigning Master Admin role'
  );

  // 8. No blanket list queries allowed
  assert.ok(
    rulesContent.includes('allow list: if false;'),
    'Must disallow collection-wide list enumeration'
  );

  // 9. Action-based partial update guards using affectedKeys().hasOnly()
  assert.ok(
    rulesContent.includes('incoming().diff(existing()).affectedKeys().hasOnly('),
    'Must use affectedKeys().hasOnly() in update rules'
  );

  // 10. Server timestamp enforcement
  assert.ok(
    rulesContent.includes('incoming().createdAt == request.time') &&
      rulesContent.includes('incoming().updatedAt == request.time'),
    'Must enforce request.time on timestamps'
  );

  // 11. TeamUserCredential collection, RBAC permission validation, and PII isolation enforcement
  assert.ok(
    rulesContent.includes('function isValidTeamUserCredential(data)') &&
      rulesContent.includes('match /credentials/{credentialId}') &&
      rulesContent.includes('request.auth.token.email == existing().email') &&
      rulesContent.includes("data.permission == 'view' || data.permission == 'edit' || data.permission == 'full'"),
    'Must validate TeamUserCredential documents, permission enum, and restrict PII reads to Master Admin or the email owner'
  );
});
