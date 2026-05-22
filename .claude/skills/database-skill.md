# Database Skill

Database access for read-only queries via GetDatabaseMasters API.

---

## SELECT QUERIES (via GetDatabaseMasters API)

```bash
curl -s -X POST "https://devlin.nvest.in/Common/api/GetDatabaseMasters" \
  -H "Content-Type: application/json" \
  -H "APIKey: 94CFF2C3FE6B5232DAD8D16F65F4C95005D9A4233F2CC7F6BB557C86897BB2D58A27DEAED01867FC32B13C8B1AE4A8C6094F71B5F6B0BA5E0D693322B529543F" \
  -d '{"query": "YOUR_SELECT_QUERY_HERE", "param": {}}'
```

- **SELECT only** - no INSERT/UPDATE/DELETE
- No credentials needed - uses API key
- Works through Common_MS service
- Can query any schema: `productconfig`, `commonconfig`, `uiconfig`, `apiconfig`, `buyselltransaction`, `usermanagement`

---

## MANDATORY: isdeleted Filter

Always include in WHERE clauses:
```sql
WHERE (isdeleted IS NULL OR isdeleted = false)
```

---

## SCHEMA-TO-SERVICE MAPPING

| Schema | Service | Description |
|--------|---------|-------------|
| `uiconfig` | UIConfig_MS | Dynamic UI config (forms, fields, queries) |
| `commonconfig` | Common_MS | Shared config (messages, masters, workflow) |
| `apiconfig` | ApiConfig_MS | API endpoint config |
| `productconfig` | ProductConfig_MS | Product & insurance config (keywords, coverages) |
| `buyselltransaction` | BuySellTransaction_MS | Transaction data |
| `usermanagement` | UserManagement_MS | Users & auth |

---

## COMMON QUERIES

```bash
# Check table structure
curl -s -X POST "https://devlin.nvest.in/Common/api/GetDatabaseMasters" \
  -H "Content-Type: application/json" \
  -H "APIKey: 94CFF2C3FE6B5232DAD8D16F65F4C95005D9A4233F2CC7F6BB557C86897BB2D58A27DEAED01867FC32B13C8B1AE4A8C6094F71B5F6B0BA5E0D693322B529543F" \
  -d '{"query": "SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = '\''schemaname'\'' AND table_name = '\''tablename'\'' ORDER BY ordinal_position", "param": {}}'
```
