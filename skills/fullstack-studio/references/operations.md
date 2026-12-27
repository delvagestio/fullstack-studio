# Day-2 operations (on demand only)

Use the existing Stage 6/6B runbook and evidence records; do not create a second tracker. Never schedule monitoring, access production, modify credentials, change backups or deploy without explicit authorization.

- **Handoff:** Record service owner, deployed revision, dependencies, health endpoint, normal latency/error rate, recovery time and data-loss targets, rollback revision and escalation contact. Keep secret values out of notes.
- **Health and hardening:** Compare availability, error rate, saturation, disk headroom, certificate expiry and last successful backup with the baseline. Check exposed ports, service privileges and supported versions. For advisories inventory affected versions, assess reachability and severity, test fixes in isolation and request a maintenance window.
- **Recovery:** Confirm encrypted off-site and immutable/offline copies on independent storage. Restore into an isolated target only with permission. Check integrity, representative records and application smoke results. Record elapsed recovery time, restored data timestamp and errors. Compare with RTO/RPO. A backup log is not a restore drill. Keep Gate 6B open on failed recovery.
- **Incident:** Record time, impact and last known-good revision. Preserve sanitized evidence. Escalate immediately for data loss, unauthorized access or sustained outage. Obtain incident-owner approval before containment or rollback. Verify service and data consistency, then record root cause, prevention owner and retest.
- **Retirement:** Confirm dependent consumers and retention policy. Obtain written approval, verify recoverable export, plan reversible traffic withdrawal, then separately authorize access removal and deletion. Record final verification.
