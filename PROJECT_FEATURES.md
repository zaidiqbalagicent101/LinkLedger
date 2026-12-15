# LinkLedger — Project Features

## Overview

LinkLedger is a role-based digital publishing and content partnership marketplace connecting advertisers, publishers, and administrators.

## Authentication and Accounts

- Separate advertiser and publisher registration flows
- Advertiser and publisher login
- Google OAuth sign-in and sign-up
- Automatic login after successful registration
- Secure bcrypt password hashing
- Active/inactive account status enforcement
- Database-backed encrypted HTTP-only sessions
- Remember-me support with long-lived sessions
- Role-based route protection and redirects
- Password and account validation
- Publisher profile completion requirement
- Publisher profile editing
- Advertiser and publisher account access controls
- Logout and session cleanup

## Publisher Features

- Publisher dashboard
- Publisher onboarding and profile setup
- Website submission and management
- Website editing and re-submission for review
- Approval status tracking
- Publisher service creation and editing
- Active, inactive, and archived service management
- Service pricing and currency configuration
- Delivery time and publishing guideline management
- Incoming collaboration request management
- Negotiation and revised proposal handling
- Incoming order management
- Fulfillment status updates
- Fulfillment history
- Publisher wallet dashboard
- Available, pending, on-hold, earned, and withdrawn balances
- Wallet transaction history
- Stripe Connect account setup
- Standard withdrawal requests
- Payout request status tracking
- Stripe payout retry controls
- Google Search Console connection
- Verified website discovery from Google Search Console
- Website import from Search Console properties
- Search Console traffic and performance metrics
- Bing Webmaster Tools integration support
- Publisher navigation sidebar shared across publisher pages
- Responsive mobile publisher navigation

## Advertiser Features

- Advertiser dashboard
- Publisher website and service marketplace
- Search by website, service, niche, or keyword
- Country, language, traffic, domain rating, domain authority, and price filters
- Currency and service-type filtering
- Website detail and publisher preview pages
- Marketplace cards and table views
- Publisher service shortlist support
- Direct service purchase flow
- Cart with saved publishing services
- Service availability and purchased-state checks
- Custom collaboration requests
- Negotiation with publishers
- Sent request tracking
- Direct and custom order tracking
- Order detail and fulfillment workflow
- Advertiser fulfillment controls
- Published URL submission
- Revision and cancellation request handling
- Stripe and Razorpay checkout support
- Advertiser cart navigation
- Shared advertiser sidebar across advertiser pages
- Responsive mobile advertiser navigation

## Marketplace and Publishing Services

Supported publishing services:

- Guest posts
- Sponsored articles
- Link insertion
- Banner advertisements

Supported service options:

- Custom service name and description
- Price and ISO currency
- Delivery time
- Content-writing availability
- Dofollow, nofollow, both, or not applicable links
- Maximum link limits
- Homepage-link availability
- Publishing guidelines
- Additional conditions

## Collaboration and Order Workflow

Collaboration request states:

- Pending
- Accepted
- Rejected
- Negotiation
- Cancelled

Publishers can:

- Accept or reject requests
- Enter negotiation
- Submit revised prices and terms

Advertisers can:

- Send requests
- Cancel active requests
- Accept or reject revised proposals

Order states:

- Confirmed
- In progress
- Content submitted
- Revision requested
- Approved
- Published
- Completed
- Cancellation requested
- Cancelled

Order features include:

- Commercial snapshots
- Advertiser and publisher details
- Website and service snapshots
- Topic and anchor text
- Publishing instructions
- Price and currency preservation
- Fulfillment history
- Cancellation history
- Published and completion timestamps
- Payment status tracking

## Administrator Features

- Admin dashboard
- User management
- Activate and deactivate users
- Role and account-status filtering
- User detail pages
- Website review queue
- Pending, approved, and rejected website views
- Website approval and rejection
- Rejection reason capture
- Website review history
- Publisher payout review queue
- Payout approval and rejection
- Transfer and payout lifecycle visibility
- Stripe payment and order monitoring
- Refund and webhook event visibility

## Payments

Advertisers can pay with:

- Stripe Checkout
- Razorpay Checkout

Payment features:

- Idempotent order and payment-attempt creation
- Payment provider selection
- Checkout session creation
- Signature verification for Razorpay
- Payment status polling
- Stripe return notifications
- Payment webhooks
- Paid, pending, and refunded states
- Publisher wallet earning creation
- Refund deductions
- Historical paid-order backfill support
- Admin payment monitoring

## Wallet and Publisher Payouts

- Per-currency publisher wallets
- Gross publisher earnings
- Pending earnings after capture
- Available earnings after completed fulfillment
- Reserved on-hold funds during payout review
- Withdrawal request records
- Minimum withdrawal validation
- Stripe Connect recipient account onboarding
- Platform-country eligibility checks
- Connected-account capability checks
- Manual payout schedule support
- Platform-to-connected-account Stripe transfers
- Connected-account-to-bank Stripe payouts
- Payout request lifecycle tracking
- Transfer and payout IDs
- Failure, cancellation, and reversal handling
- Idempotent retry protection
- Payout completion confirmed by `payout.paid` webhooks
- Admin approval and rejection controls
- Publisher retry controls

## Integrations

- Google OAuth
- Google Search Console
- Google Search Console property discovery
- Google Search Console performance synchronization
- Bing Webmaster Tools API integration
- Stripe Checkout
- Stripe Connect
- Stripe platform webhooks
- Stripe connected-account webhooks
- Stripe V2 thin-event notification support
- Razorpay Checkout
- Razorpay webhooks

## Website Analytics and Verification

- Monthly traffic data
- Domain rating
- Domain authority
- Search Console clicks
- Search Console impressions
- Click-through rate
- Average search position
- Top queries
- Top pages
- Countries, devices, and search appearances
- Google and Bing metrics
- Verified metrics flags
- Publisher-reported fallback metrics

## UI and UX

- Responsive Next.js App Router interface
- Consistent LinkLedger green visual theme
- Shared publisher and advertiser sidebars
- Full-height dashboard layouts
- Independent page scrolling
- Mobile navigation drawers
- Searchable country dropdowns
- Custom searchable website niche dropdown
- Dashboard summary cards
- Marketplace filters and result views
- Status badges and review notices
- Loading states and empty states
- Responsive tables and mobile cards
- Accessible labels and error states
- Animated landing-page globe section
- Google country and audience selection controls

## Data and Security

- Next.js 16 App Router
- React 19 and TypeScript
- Prisma with MySQL/MariaDB
- Zod server-action validation
- bcrypt password security
- Iron-session encrypted cookies
- Database-backed session validation
- Role-based server authorization
- Unique URLs and idempotency keys
- Historical commercial snapshots
- Webhook signature validation
- Encrypted Stripe refresh-token storage
- Provider event deduplication
- Transactional wallet updates
- Conditional wallet reservation updates
- Stripe ID and payout lifecycle auditing

## Documentation

The project includes technical and development guides for:

- Project functionality
- Payment and payout flows
- Stripe Connect payout lifecycle
- Database models and relationships
- Environment configuration
- Webhook responsibilities
- Payout debugging and retry behavior
