# LinkLedger — Short Admin Guide

1. Create an administrator by running `npm run make:admin`; enter the admin name, email, and password when prompted. The password must contain at least 8 characters, and the email must not belong to an existing non-admin account.
2. Open `/login`, sign in with the newly created email and password, and you will be redirected to the admin dashboard.
3. `ADMIN` manages users and account status, reviews publisher website submissions, and reviews/approves or rejects publisher payouts. `PUBLISHER` manages profile details, websites, services, requests, orders, wallet, and payouts. `ADVERTISER` browses the marketplace, manages cart items and requests, purchases services, and tracks orders.
4. Admin can open `/admin/users` to activate or deactivate users and `/admin/websites` to approve or reject website submissions. Admin payout review is available at `/admin/payouts`.
    