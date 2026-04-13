# Workspace

## Overview

Full-stack clinical web application for non-invasive anemia screening from retinal/fundus images. The app provides secure clinician registration/login, protected clinical dashboard routes, patient-style retinal image upload, AI-style anemia risk screening, explainability outputs, and PDF-friendly clinical report documentation.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite, Tailwind CSS, React Query, Wouter
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Applications

- **Retina Anemia Screening** (`artifacts/anemia-screening`) — clinician-facing web UI at `/`
- **API Server** (`artifacts/api-server`) — shared backend under `/api`

## Key Features

- Local secure account registration/login with scrypt password hashing and HTTP-only session cookies
- Protected clinical routes for dashboard, screening upload, and results review
- Patient-style screening records stored in PostgreSQL
- Retinal image upload with standardized preprocessing pipeline metadata: 224×224 input standardization, color normalization, illumination correction, denoising, and contrast enhancement
- Low-latency OMBCNN-inspired inference simulation with separate branch contributions for microvascular, retinal pallor/texture, and global fundus context features
- Explainable AI outputs returned per screening: original image, preprocessed image, Grad-CAM-style heatmap, saliency map, branch contribution table, probability, binary label, and clinician-facing explanation text
- PDF-friendly report endpoint at `/api/screenings/:id/report` using browser print/save-as-PDF

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/anemia-screening run dev` — run web app locally

## Notes

This MVP is designed as clinical decision-support software for workflow demonstration and explainable screening. It does not provide a medically validated diagnosis and should be paired with confirmatory hemoglobin testing in real clinical use.
