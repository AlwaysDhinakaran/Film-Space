# Firestore Security Specification — Film Studio Workspace

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched under `/workspaces/{workspaceId}`, `/workspaces/{workspaceId}/members/{memberId}`, `/workspaces/{workspaceId}/credentials/{credentialId}`, `/workspaces/{workspaceId}/loginProofs/{proofId}`, `/workspaces/{workspaceId}/permissionPresets/{presetId}`, or `/accessKeys/{keyId}` is denied (`allow read, write: if false`).
2. **Verified Identity**: Every write and every PII read requires a signed-in user with `request.auth.token.email_verified == true`.
3. **Master Admin Authority**: Only the verified Master Admin (`request.auth.token.email == 'info.dhinakaran@gmail.com' && request.auth.token.email_verified == true`) can create a workspace, create/rotate/revoke `/accessKeys/{keyId}`, create/manage `/workspaces/{workspaceId}/credentials/{credentialId}`, `/loginProofs/{proofId}`, `/permissionPresets/{presetId}`, or revoke a member.
4. **Master Gate & Team Access Key Verification**: A non-admin user can only create their own membership document `/workspaces/{workspaceId}/members/{request.auth.uid}` if:
   - The parent `/workspaces/{workspaceId}` exists,
   - `incoming().accessKeyUsed` matches the parent workspace's `activeAccessKey`,
   - `/accessKeys/$(incoming().accessKeyUsed)` exists and has `active == true`,
   - The parent workspace has `memberCount < 50` (strictly capped at 50 studio users),
   - Their `role` is not `'Master Admin'` (preventing privilege escalation).
5. **PII Isolation**: No email addresses, phone numbers, plaintext temporary passwords, or street addresses are stored in `/workspaces/{workspaceId}`, `/members/{memberId}`, `/loginProofs/{proofId}`, `/permissionPresets/{presetId}`, or `/accessKeys/{keyId}`. In `/credentials/{credentialId}`, `get` access is restricted strictly to `isMasterAdmin()` or the verified email owner (`request.auth.token.email == existing().email`).
6. **No Blanket List Queries**: `list` is disabled (`allow list: if false;`) on `/workspaces`, `/members`, and `/loginProofs`. On `/credentials`, `/permissionPresets`, and `/accessKeys`, `list` is strictly restricted to `isMasterAdmin()` with explicit `resource.data` binding.
7. **Temporal & Identity Immutability**: `createdAt` and `updatedAt` must equal `request.time`; `ownerId`, `workspaceId`, `uid`, `credentialId`, `proofId`, `presetId`, `userId`, and `createdAt` are immutable across updates.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Shadow Field Injection on Workspace Create**:
   ```json
   {
     "workspaceId": "master_studio",
     "ownerId": "uid_master",
     "studioName": "Film Studio",
     "isVerifiedAdmin": true
   }
   ```
   *Rejected by*: `data.keys().hasOnly(...)` in `isValidWorkspace`.

2. **Email Spoofing (Unverified Master Email)**:
   - Auth Context: `email: "info.dhinakaran@gmail.com", email_verified: false`
   *Rejected by*: `isVerified()` requiring `request.auth.token.email_verified == true`.

3. **Self-Assigned Master Admin Role on Team Join or Credential Create**:
   ```json
   {
     "uid": "uid_member_2",
     "workspaceId": "master_studio",
     "displayName": "Intruder",
     "role": "Master Admin",
     "accessKeyUsed": "FS-TEAM-2026",
     "status": "active"
   }
   ```
   *Rejected by*: `incoming().role != 'Master Admin'`.

4. **Identity Spoofing on Member Join (Creating Member Doc for Another UID)**:
   - Path: `/workspaces/master_studio/members/victim_uid` with `request.auth.uid == "attacker_uid"`
   *Rejected by*: `request.auth.uid == memberId && data.uid == request.auth.uid`.

5. **Joining with Invalid or Expired Access Key**:
   ```json
   {
     "uid": "uid_member_3",
     "workspaceId": "master_studio",
     "displayName": "User 3",
     "role": "Screenwriter",
     "accessKeyUsed": "WRONG-KEY-999",
     "status": "active"
   }
   ```
   *Rejected by*: `get(/databases/$(database)/documents/workspaces/$(workspaceId)).data.activeAccessKey == incoming().accessKeyUsed`.

6. **Exceeding 10-User Team Limit**:
   - Parent workspace `memberCount == 10`, user attempts to join as 11th member.
   *Rejected by*: `get(/databases/$(database)/documents/workspaces/$(workspaceId)).data.memberCount < 10 && incoming().memberCount <= 10`.

7. **Path ID Poisoning (2KB Document ID)**:
   - Path: `/accessKeys/<2000-char-string>`
   *Rejected by*: `isValidId(keyId)` enforcing `id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\-]+$')`.

8. **Value Poisoning on Update (Oversized Studio Name)**:
   - Updating `studioName` to a 10,000-character string.
   *Rejected by*: `isValidWorkspace(incoming())` wrapping the entire `allow update` block (`data.studioName.size() <= 120`).

9. **Privilege Escalation on Credential Update**:
   - Team user attempts to change their own `permission` from `'view'` to `'full'` on `/workspaces/master_studio/credentials/FS-USR-01`.
   *Rejected by*: Action-Based Update pattern (`incoming().permission == existing().permission` and `affectedKeys().hasOnly(['passwordHash', 'mustChangePassword', 'updatedAt'])` for non-admin user).

10. **Unauthorized Access Key or Credential Enumeration (`list` query)**:
    - Client executes `getDocs(collection(db, 'accessKeys'))`.
    *Rejected by*: `allow list: if false;`.

11. **Revoked Member Attempting Workspace Read/Update**:
    - Member with `status == 'revoked'` attempts `get` or `update` on `/workspaces/master_studio`.
    *Rejected by*: `isActiveMember(workspaceId)` checking `get(.../members/$(request.auth.uid)).data.status == 'active'`.

12. **Client-Forged Timestamp**:
    - Payload supplies `updatedAt: Timestamp.fromMillis(1000000)` instead of `serverTimestamp()`.
    *Rejected by*: `incoming().updatedAt == request.time`.
