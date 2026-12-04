"""Shared pytest fixtures: series-search.py loaded as a module (its file name has a hyphen, so it
can't be imported by name), the same way scripts/test_series_search.py loads it. Importing it has
no side effects (`main()` only runs as a script) and opens no Tk window."""

import importlib.util
import os
from types import ModuleType

import pytest

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_generator() -> ModuleType:
    spec = importlib.util.spec_from_file_location("series_search", os.path.join(REPO, "series-search.py"))
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@pytest.fixture(scope="session")
def gen() -> ModuleType:
    return load_generator()
