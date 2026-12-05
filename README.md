![Invoice Dues Manager project banner](assets/project-banner.svg)

# Invoice Dues Manager

![PWA](https://img.shields.io/badge/App-Progressive%20Web%20App-5A0FC8)
![Mobile Friendly](https://img.shields.io/badge/UI-Mobile%20Friendly-0EA5E9)
![Export](https://img.shields.io/badge/Export-CSV%20%7C%20PDF-16A34A)
![Status](https://img.shields.io/badge/Project-Personal%20Software-64748B)

A mobile-friendly, installable invoice and dues tracking application for maintaining separate person-wise accounts, recording date-wise invoices, and reviewing balances.

## Features

- Separate account summaries for multiple people
- Date-wise invoice entries
- Custom dues percentage for each invoice
- Optional previous dues and advance deposit fields
- Invoice-wise dues calculations
- Balance calculation based on previous dues and advance
- Delete individual invoices or accounts
- Reset all locally stored data
- CSV export and printable PDF
- Offline caching after the first successful load

## How it works

1. Create or select a person's account.
2. Add an invoice with its date and amounts.
3. Enter the applicable dues percentage and any advance or previous dues.
4. Review the calculated figures in that person's account.
5. Export records when needed using CSV or printable PDF.

**Balance rule:** the account balance is calculated from previous dues and advance, rather than treating the dues percentage as the balance amount.

## Run and deploy

This project is designed as a Progressive Web App (PWA).

To publish it with GitHub Pages:

1. Open the repository's **Settings → Pages**.
2. Configure GitHub Pages to publish the repository root, if required by the repository setup.
3. The workflow in `.github/workflows/deploy.yml` is configured to deploy on pushes to `main` after Pages is enabled.
4. Open the published Pages URL and install the app from a supported browser if desired.

## Data storage & privacy

- Invoice data is stored locally in the browser on each device.
- Data is not automatically synchronized between devices.
- Clearing browser storage or site data may remove locally stored records.
- Export and securely back up important records.
- Do not enter real customer or financial information into a public demo environment.

## Ownership & usage rights

© 2026 Syed Talha Ali. All rights reserved.

This project and its source code are proprietary. No one may copy, modify, redistribute, republish, or use this project commercially without prior written permission from the copyright owner, except where applicable law permits otherwise.
