
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP


TOLERANCE = Decimal("0.02")


def to_decimal(value):
    if value is None:
        return None

    try:
        return Decimal(str(value))
    except (InvalidOperation, ValueError, TypeError):
        return None


def money(value):
    return value.quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )


def validate_invoice_data(invoice):

    warnings = []

    subtotal = to_decimal(invoice.subtotal)
    tax_amount = to_decimal(invoice.tax_amount)
    discount = to_decimal(invoice.discount)
    total_amount = to_decimal(invoice.total_amount)

    # CHECK 1: Required financial fields
    if subtotal is None:
        warnings.append("Subtotal is missing or could not be read.")

    if tax_amount is None:
        warnings.append("Tax amount is missing or could not be read.")

    if total_amount is None:
        warnings.append("Invoice total is missing or could not be read.")

    # CHECK 2: Invoice total calculation
    if (
        subtotal is not None
        and tax_amount is not None
        and total_amount is not None
    ):
        discount_value = (
            discount if discount is not None else Decimal("0")
        )

        calculated_total = money(
            subtotal + tax_amount - discount_value
        )

        extracted_total = money(total_amount)

        difference = abs(calculated_total - extracted_total)

        if difference > TOLERANCE:
            warnings.append(
                "Total mismatch: subtotal + tax - discount "
                f"equals {calculated_total}, but the invoice "
                f"shows {extracted_total}. Difference: {difference}."
            )

    # CHECK 3: Line item validation
    for index, item in enumerate(invoice.line_items, start=1):

        quantity = to_decimal(item.quantity)
        unit_price = to_decimal(item.unit_price)
        tax_rate = to_decimal(item.tax_rate)
        amount = to_decimal(item.amount)

        if (
            quantity is None
            or unit_price is None
            or amount is None
        ):
            warnings.append(
                f"Line item {index}: insufficient information "
                "to verify the amount."
            )
            continue

        base_amount = money(quantity * unit_price)
        extracted_amount = money(amount)

        # First check: amount excluding tax
        if abs(base_amount - extracted_amount) <= TOLERANCE:
            continue

        # Second check: amount including tax
        if tax_rate is not None:
            tax_multiplier = (
                Decimal("1") + tax_rate / Decimal("100")
            )

            amount_with_tax = money(
                quantity * unit_price * tax_multiplier
            )

            if abs(
                amount_with_tax - extracted_amount
            ) <= TOLERANCE:
                continue

        warnings.append(
            f"Line item {index} mismatch: extracted amount "
            f"{extracted_amount} does not match the calculated "
            f"amount before tax ({base_amount}) or the expected "
            "amount including tax."
        )

    return warnings
