
from sqlalchemy import inspect, text

from app.database import engine


new_columns = {
    "review_status": (
        "VARCHAR(30) NOT NULL DEFAULT 'pending_review'"
    ),
    "review_decision": "VARCHAR(30)",
    "review_comment": "TEXT",
    "reviewed_by": "VARCHAR(255)",
    "reviewed_at": "DATETIME",
}


with engine.begin() as connection:

    inspector = inspect(connection)

    existing_columns = {
        column["name"]
        for column in inspector.get_columns("invoices")
    }

    for column_name, column_definition in new_columns.items():

        if column_name not in existing_columns:

            connection.execute(
                text(
                    f"ALTER TABLE invoices "
                    f"ADD COLUMN {column_name} {column_definition}"
                )
            )

            print(f"Added column: {column_name}")

        else:
            print(f"Already exists: {column_name}")


print("\nInvoice review migration completed successfully.")
