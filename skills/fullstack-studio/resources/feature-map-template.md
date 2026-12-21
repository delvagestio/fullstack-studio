# Feature Map & External Flow — <Project Name>

> Single-source boundary: keep high-level Mermaid flow and external integrations here only. Detailed features live in `.studio/PRD.md` / `.studio/ROADMAP.md`, and database tables live in `.studio/erd.json` / `.studio/ERD.md`.

## 1. Main Application Flow (Mermaid)

```mermaid
flowchart TD
    U["User"] --> M1["Module 1: ..."]
    M1 --> M2["Module 2: ..."]
    M2 --> M3["Module 3: ..."]
    M3 -.-> EXT["External Integration: ..."]
```

## 2. External Integrations & Secrets

| Service | Used For | Secret Key (`.env`) |
| :--- | :--- | :--- |
| `<e.g. Stripe / Resend / None>` | ... | `<ENV_VAR_NAME>` |
