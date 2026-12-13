
import os
from dotenv import load_dotenv
from google import genai

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
model = os.getenv(
    "GEMINI_MODEL",
    "gemini-3.5-flash-lite"
)

if not api_key or api_key == "YOUR_REPLACEMENT_API_KEY":
    raise ValueError("Please configure your Gemini API key in .env")

print("Connecting to Gemini...")

client = genai.Client(api_key=api_key)

response = client.models.generate_content(
    model=model,
    contents="Reply with exactly: InvoiceIQ Gemini connection successful."
)

print("\nGemini response:")
print(response.text)

print("\nGemini API connection successful!")
