"""
app/seed/helpers.py
-------------------
Small utility functions shared across the seed layer.

Kept in a dedicated module so seed_data.py stays readable.
"""

import random
from datetime import date, timedelta


def random_date_past(days_back: int = 180) -> date:
    """Return a random date within the past `days_back` days."""
    offset = random.randint(0, days_back)
    return date.today() - timedelta(days=offset)


def random_date_future(days_ahead: int = 90) -> date:
    """Return a random date within the next `days_ahead` days."""
    offset = random.randint(7, days_ahead)
    return date.today() + timedelta(days=offset)


def weighted_choice(choices: list, weights: list):
    """
    Pick one item from `choices` using the supplied probability `weights`.

    Thin wrapper around random.choices so callers stay readable.
    """
    return random.choices(choices, weights=weights, k=1)[0]
