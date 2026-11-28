# WarungKasir

A browser-based point of sale for small Indonesian shops: record cash sales, queue QRIS payments for verification, manage stock, and close the register in one application. The interface supports English and Indonesian.

![WarungKasir register showing the bundled sample menu](docs/preview.png)

*Local application screenshot with the bundled sample menu and Indonesian interface selected. The example data does not represent real business transactions.*

## Features

- Shopping cart, custom-priced items, cash received, and change calculation.
- A QRIS queue that keeps pending payments separate from verified sales.
- Individual and bundle pricing, including sachets, hanging strips (renceng), and cartons, with stock deductions based on unit counts.
- Menu management, restocking, and weighted-average inventory costs.
- Sales, cost of goods, gross profit, and register-closing history.
- Receipt previews and printing through the browser's print dialog.

QRIS verification is **performed manually by the cashier** after checking the payment. The application is not connected to a bank, QRIS provider, or payment gateway.

## Run locally

Use Node.js 22.12+ or Node.js 24 and npm.

```sh
git clone https://github.com/silenveritas/warung-kasir.git
cd warung-kasir
npm ci
npm run dev
```

Open `http://localhost:3000`. Choose a language in the welcome guide, update the menu and prices, and try a sample transaction before entering business data.

The current application does not call the Gemini API. An API key is not required for the available checkout workflows.

## Build and validation

```sh
npm run lint
npm run build
npm run preview
```

`lint` runs the TypeScript check. The build output is written to `dist/`, and `preview` serves that output locally. To deploy, upload the contents of `dist/` to a static hosting service.

## Data storage

Menu items, orders, and register-closing history are saved in the browser's `localStorage` for the current device and origin. Transactions do not require API calls, but this version does not include a service worker to guarantee that the application can be reopened without a connection.

Clearing site data, using private browsing, or switching browsers or origins can make saved data unavailable. Server synchronization and backup export are not implemented. Keep separate business records before relying on the application for daily operations.

## Project structure

| Location | Contents |
| --- | --- |
| `src/components/` | Register, QRIS queue, bookkeeping, menu, restocking, and receipts. |
| `src/hooks/useWarungStore.ts` | State, local persistence, transactions, stock, and register closing. |
| `src/data/defaultMenu.ts` | Sample menu and interface copy in both languages. |
| `src/types/pos.ts` | Types for menu items, orders, and reports. |

For questions or bug reports, open an [issue](https://github.com/silenveritas/warung-kasir/issues). Include reproduction steps and sample data without customer information.
