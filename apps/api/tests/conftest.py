"""Pytest configuration and global fixtures."""

import os
import sys
import pytest

# Ensure apps/api is in python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

# Set environment variables for testing
os.environ["SECRET_KEY"] = "test-secure-encryption-key-for-pars-fortuna-tests-32"
os.environ["API_DEBUG"] = "true"
os.environ["DEFAULT_TENANT_ID"] = "test-tenant"
os.environ["LLM_PROVIDER"] = "mock"
os.environ["EMBEDDING_PROVIDER"] = "stub"
