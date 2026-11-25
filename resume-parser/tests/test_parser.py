import os
import sys
import unittest

# Ensure parser root is importable
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from schemas.resume_schema import ParsedResumeOutput

class TestResumeSchema(unittest.TestCase):
    def test_schema_instantiation(self):
        output = ParsedResumeOutput(
            success=True,
            status="completed",
            message="Parsed successfully",
            file_path="test.pdf",
            page_count=1,
            word_count=100,
            char_count=500,
            raw_text="Sample resume text",
            parsed_data={"name": {"value": "Jane Doe", "confidence": 0.95}}
        )
        self.assertTrue(output.success)
        self.assertEqual(output.status, "completed")
        self.assertEqual(output.parsed_data["name"]["value"], "Jane Doe")

if __name__ == '__main__':
    unittest.main()
