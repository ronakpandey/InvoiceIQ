
import sqlite3
from pathlib import Path

# Locate the existing SQLite database in the backend folder
DB_PATH = Path(__file__).resolve().parent / "invoiceiq.db"

# These are the new currency-verification columns
new_columns = {
    "confirmed_currency": "VARCHAR(10)",
    "currency_verification_status": (
        "VARCHAR(30) NOT NULL DEFAULT 'pending_verification'"
    ),
    "currency_verified_by": "VARCHAR(255)",
    "currency_verified_at": "DATETIME",
}

def migrate_database():
    if not DB_PATH.exists():
        print(f"ERROR: Database not found: {DB_PATH}")
        return

    connection = sqlite3.connect(DB_PATH)

    try:
        cursor = connection.cursor()

        cursor.execute("PRAGMA table_info(invoices)")
        existing_columns = {
            row[1] for row in cursor.fetchall()
        }

        if not existing_columns:
            print("ERROR: The invoices table was not found.")
            return

        for column_name, column_definition in new_columns.items():
            if column_name in existing_columns:
                print(f"Already exists: {column_name}")
            else:
                sql = (
                    f"ALTER TABLE invoices "
                    f"ADD COLUMN {column_name} {column_definition}"
                )
                cursor.execute(sql)
                print(f"Added column: {column_name}")

        connection.commit()

        print("\nMigration completed successfully.")

        cursor.execute("PRAGMA table_info(invoices)")
        print("\nCurrent currency-verification columns:")

        for row in cursor.fetchall():
            if row[1] in new_columns:
                print(f"- {row[1]}")

    except Exception as error:
        connection.rollback()
        print(f"Migration failed: {error}")
        raise

    finally:
        connection.close()


if __name__ == "__main__":
    migrate_database()
