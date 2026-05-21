def suggest_category(description: str):
    description = description.lower()
    categories = {
        "food": ["pizza", "burger", "zomato", "swiggy", "cafe", "dinner", "lunch", "snacks"],
        "transport": ["uber", "ola", "petrol", "diesel", "auto", "metro", "rapido"],
        "shopping": ["amazon", "flipkart", "myntra", "clothes", "mall"],
        "bills": ["rent", "electricity", "wifi", "recharge", "jio", "airtel"],
        "entertainment": ["netflix", "movie", "cinema", "spotify", "gaming"]
    }
    for category, keywords in categories.items():
        for word in keywords:
            if word in description:
                return category
    return "Others"