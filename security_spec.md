# Security Specification — TodoX 4-Tier RBAC & VIP Experience

## 1. Data Invariants

1. **Strict PII Isolation (`users/{userId}`)**: User profiles containing `email` are readable via `get` only by the owning user (`request.auth.uid == userId`) or a verified active `admin`, and listable only by verified active `admin` accounts. Non-admin staff (`role: 'user'`) and VIP users (`role: 'vip'`) can never list or read other users' emails.
2. **No Self-Assigned Privileges**: Creating a profile via `/register` or first-time Google Sign-In strictly forces `role == 'customer'`, `status == 'active'`, and null `vipPlan`/`vipApprovedAt` (except the bootstrapped verified admin email `longlong1234nt@gmail.com`). Users can never modify `role`, `status`, `vipPlan`, or `vipApprovedAt` on their own document.
3. **Immutable Identity & Timestamps**: `uid`, `email`, `ownerId`, `createdBy`, `userId`, and `createdAt` can never change after creation. `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
4. **Account Revocation & Verification**: Personal tasks (`/users/{userId}/tasks/{taskId}`), preferences (`/users/{userId}/preferences/{prefId}`), upgrade requests, support tickets, admin actions, and staff operations require `request.auth.token.email_verified == true` and block accounts with `status in ['locked', 'disabled']`.
5. **Two-Step VIP Promotion (`upgradeRequests/{requestId}`)**: Only verified active Free (`customer`) users can create a request with authoritative demo pricing (`monthly: 49000`, `yearly: 399000`), `status == 'pending'`, and null reviewers. Staff (`role: 'user'`) can only triage non-terminal requests to `recommended` or `rejected` (never `approved`, and can never write `users/{uid}.role`). Only verified active `admin` accounts can set `status == 'approved'` and atomically update `users/{userId}` to `role: 'vip'`. Zero email PII is stored in `upgradeRequests`.
6. **Support Ticket Integrity & Privacy (`supportTickets/{ticketId}`)**: Zero email PII is stored in `supportTickets`. Creators must match `userRole == get(/users/{uid}).data.role` so Free users cannot spoof VIP priority badges. Staff and Admins can update `status`, `priority`, `staffReply`, and `handledBy` (`== request.auth.uid`); Staff cannot reopen `closed` tickets. Ticket owners can only transition their own open/resolved ticket to `closed`. Only Admins can delete tickets.
7. **Task Template Library (`taskTemplates/{templateId}`)**: Public and customer reads are strictly restricted to `isPublished == true`. Active verified Staff (`role: 'user'`) and Admins can read drafts and create/update templates with bounded preset task arrays (`1..10` items). Staff has **no** delete permission on `taskTemplates`; only Admins can delete templates.
8. **Operational Queue Separation (`staffTasks/{itemId}`)**: Only verified active admins can create, reassign, delete, or reopen completed `staffTasks`. Active verified staff (`role: 'user'`) can only read/list and update `status`/`staffNote` on tasks where `assigneeId == request.auth.uid` and `status != 'completed'`.
9. **Strict Schema & Bounds**: All creates enforce `hasAll` + `hasOnly` and all updates use named action branches with `affectedKeys().hasOnly(...)` wrapped by standalone `isValid[Entity]` validators.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)

1. **Self-Assigned VIP or Admin on Register**: `create(/users/userA)` with `{ ..., role: "vip" }` or `{ ..., role: "admin" }` as non-bootstrapped `userA`.
2. **Self-Escalation on Update**: `update(/users/userA)` as `customer` `userA` attempting `{ role: "vip" }` or `{ role: "admin" }`.
3. **Self-Reactivation**: `update(/users/userA)` as `locked` or `disabled` `userA` attempting `{ status: "active" }` or `{ fullName: "Hack" }`.
4. **Email Spoofing Attack**: Request with `email: "longlong1234nt@gmail.com"` and `email_verified: false` attempting `list(/users)` or `update(/users/userB)`.
5. **Staff PII Scrape**: `list(/users)` authenticated as `role: "user"` (staff).
6. **Staff Self-Approving VIP Request**: `update(/upgradeRequests/r1)` as `role: "user"` setting `status: "approved"` or `update(/users/userA)` setting `role: "vip"`.
7. **Upgrade Request Price Tampering**: `create(/upgradeRequests/r1)` with `plan: "yearly"` and `price: 1000`.
8. **Cross-User Ticket/Request Read**: `get(/supportTickets/tA)` or `get(/upgradeRequests/rA)` authenticated as `customer` `userB`.
9. **VIP Role Spoofing in Support Ticket**: `create(/supportTickets/t1)` as `customer` `userA` supplying `userRole: "vip"`.
10. **Staff Deleting Template or Ticket**: `delete(/taskTemplates/tpl1)` or `delete(/supportTickets/t1)` authenticated as `role: "user"`.
11. **Unverified Email Write**: `create(/users/userA/tasks/task1)`, `create(/upgradeRequests/r1)`, or `create(/supportTickets/t1)` with `email_verified: false`.
12. **Admin Self-Lockout**: `update(/users/adminUid)` as `adminUid` setting `role: "customer"` or `status: "locked"`.
