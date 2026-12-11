# Feature Map & Flow Diagram — <Project Name>

> A visual map of 3 elements before coding starts: **Feature Modules**, **Data Entities**, and **External Integrations**.

## 1. Main Application Flow (Feature Modules)

```mermaid
flowchart TD
    U["User"] --> M1["Module 1: ..."]
    M1 --> M2["Module 2: ..."]
    M2 --> M3["Module 3: ..."]
    M3 -.-> EXT["External Integration: ..."]
```

## 2. The 3 Core Elements

### A. Feature Modules
| Module | Main Task (Plain Language) | Priority |
| :--- | :--- | :--- |
| `<Module Name>` | ... | MVP |

### B. Data Entities (Stored Data)
| Entity / Table | What It Stores | Key Column Examples |
| :--- | :--- | :--- |
| `<table_name>` | ... | `id`, `name`, `created_at` |

### C. External Integrations
| Service | Used For | Secret Key (`.env`) |
| :--- | :--- | :--- |
| `<e.g. Stripe / Resend / None>` | ... | `<ENV_VAR_NAME>` |
