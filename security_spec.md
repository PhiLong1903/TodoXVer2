# Security Specification — TodoX Personal Workspace

## 1. Data Invariants

1. **Strict Owner Isolation**: Every task (`/users/{userId}/tasks/{taskId}`) and preference document (`/users/{userId}/preferences/{prefId}`) is accessible ONLY to the verified user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **Immutable Ownership & Creation Time**: `ownerId` and `createdAt` can never change after creation.
3. **Server Timestamp Enforcement**: `createdAt` (on create), `updatedAt` (on create/update), and `completedAt` (on completion) must match `request.time`.
4. **Strict Schema & Bounds**: Shadow/unknown fields are rejected via `hasAll`/`hasOnly` on create and `affectedKeys().hasOnly(...)` on action-scoped updates. Strings (`title` <= 200 chars, IDs <= 128 chars) and arrays (`tags` <= 5 items, each <= 24 chars) are strictly bounded.
5. **Action-Based State Transitions**: Completing, reopening, editing details, and reordering are separated into explicit update actions so arbitrary cross-field mutations are rejected.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)

1. **Unauthenticated Read**: `get(/users/userA/tasks/task1)` with `auth = null`.
2. **Cross-User Read**: `get(/users/userA/tasks/task1)` authenticated as `userB`.
3. **Unverified Email Write**: `create(/users/userA/tasks/task1)` with `auth = { uid: "userA", token: { email_verified: false } }`.
4. **Identity Spoofing on Create**: `create(/users/userA/tasks/task1)` as `userA` with payload `{ ownerId: "userB", ... }`.
5. **Shadow / Ghost Field Injection**: `create` or `update` on `/users/userA/tasks/task1` containing `{ ..., isAdmin: true }`.
6. **ID Poisoning**: `create(/users/userA/tasks/bad$id!with*chars)` or 200-char ID.
7. **Title Overflow (Denial of Wallet)**: `create` with `title` length > 200 characters or empty string `""`.
8. **Invalid Tag Array Element**: `create` with `tags: ["work", 12345]` or `tags` length > 5.
9. **Client Timestamp Forgery**: `create` with `createdAt` set to a past timestamp instead of `request.time`.
10. **Immutable Field Mutation**: `update` changing `ownerId` or `createdAt` on an existing task.
11. **Invalid Status / Priority Enum**: `update` setting `priority: "critical"` or `status: "archived"`.
12. **Preferences Arbitrary Doc ID / List Scrape**: `list(/users/userA/preferences)` or `create(/users/userA/preferences/otherDoc)`.
