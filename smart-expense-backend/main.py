from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict

app = FastAPI()

# --- CORS MIDDLEWARE ---
# This is crucial. It permits your frontend (running on port 5500/5501) 
# to securely request resources from your FastAPI backend (port 8000).
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- DATA MODEL ---
# Matches the JSON structure being sent by your async fetch() block in script.js
class Expense(BaseModel):
    description: str
    amount: float
    category: str
    date: str

# --- IN-MEMORY DATA STORE ---
# Key: username (string) -> Value: List of expense dictionaries
db_expenses: Dict[str, List[dict]] = {}

# --- ROUTE 1: ADD TRANSACTION ---
@app.post("/add-expense/{username}")
async def add_expense(username: str, expense: Expense):
    if username not in db_expenses:
        db_expenses[username] = []
    
    # Convert Pydantic object to native Python dictionary and store it
    expense_data = expense.dict()
    db_expenses[username].append(expense_data)
    
    return {"status": "success", "data": expense_data}

# --- ROUTE 2: GET RAW LIST OF EXPENSES ---
@app.get("/expenses/{username}")
async def get_expenses(username: str):
    return {"expenses": db_expenses.get(username, [])}

# --- ROUTE 3: DATA ANALYTICS & BREAKDOWN ---
# Calculates total spending and distinct category clusters for the Canvas Chart
@app.get("/summary/{username}")
async def get_summary(username: str):
    user_data = db_expenses.get(username, [])
    
    # Calculate global sum
    total = sum(item["amount"] for item in user_data)
    
    # Initialize standard layout clusters to avoid missing keys on the frontend
    breakdown = {
        "Food": 0.0,
        "Travel": 0.0,
        "Bills": 0.0,
        "Shopping": 0.0,
        "Others": 0.0
    }
    
    # Accumulate totals per transaction group
    for item in user_data:
        cat = item["category"]
        if cat in breakdown:
            breakdown[cat] += item["amount"]
        else:
            # Catch-all safety net for unexpected categories
            breakdown[cat] = item["amount"]
            
    return {"total_spent": total, "breakdown": breakdown}