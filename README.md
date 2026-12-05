This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Testing Order Expiry

To test the unpaid-order expiry flow:
1. Temporarily set `PENDING_EXPIRY_MINUTES = 1` in `lib/config.ts`
2. Place an order from the customer page
3. Wait ~1 minute and refresh the customer status page, counter page, or call GET /api/orders/[id]
4. The order should flip to `cancelled` with `cancel_reason: "expired"`
5. The customer page shows "This order was cancelled because it was not paid within 20 minutes" with an "Order again" button
6. The counter page no longer shows the order in "Waiting for payment"
7. Restore `PENDING_EXPIRY_MINUTES = 20` after testing

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn more about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Environment Variables

Required for production:
- `CRON_SECRET` - Random string used to authenticate the daily cleanup cron (GET /api/cron/daily-cleanup)
