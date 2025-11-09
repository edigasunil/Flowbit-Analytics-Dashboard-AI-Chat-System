
from fastapi import FastAPI
from pydantic import BaseModel
app = FastAPI()
class Req(BaseModel):
    prompt: str

@app.post("/generate-sql")
def generate_sql(r: Req):
    q = r.prompt.lower()
    if 'total spend' in q or 'total_spend' in q:
        sql = "SELECT SUM(total_amount) as total_spend FROM Invoice WHERE issue_date >= now() - interval '90 days' LIMIT 500;"
        return {"sql": sql, "rows": [{"total_spend": "12345.67"}]}
    if 'top' in q and 'vendor' in q:
        sql = "SELECT v.name as vendor, SUM(i.total_amount) as spend FROM Invoice i JOIN Vendor v ON i.vendorId = v.id GROUP BY v.name ORDER BY spend DESC LIMIT 5;"
        return {"sql": sql, "rows": [{"vendor":"Acme Corp","spend":"12345.67"},{"vendor":"SupplyCo","spend":"500.00"}]}
    if 'overdue' in q:
        sql = "SELECT invoice_number, total_amount, due_date FROM Invoice WHERE due_date < now() AND status != 'PAID' ORDER BY due_date ASC LIMIT 500;"
        return {"sql": sql, "rows": []}
    return {"sql":"SELECT invoice_number, total_amount, issue_date FROM Invoice LIMIT 20;", "rows":[]}
