import sys
import os
import re

path = r'c:\Users\Lenovo\Products\SunFlower\FrontEnd\sunflower\src\data\grammarData.ts'
try:
    with open(path, 'r', encoding='utf-8') as f:
        text = f.read()

    # Search for the specific pattern that causes the error
    # Line 117: '[ Bạn sẽ điền nội dung Part 1 ... ]',
    # Line 118:  {
    # Line 119:     id: 'toeic_part2',
    
    # We use a broad match for whitespace to be safe
    pattern = r"(\'\[ Bạn sẽ điền nội dung Part 1 — bài 1 vào đây \]\',)\s*\{\s*(id: \'toeic_part2\',)"
    
    # Replacement adds the missing }, ], }, before {
    replacement = r"\1\n        },\n      ],\n    },\n    {\n      \2"
    
    new_text = re.sub(pattern, replacement, text)
    
    if new_text != text:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(new_text)
        print("SUCCESS: File updated.")
    else:
        # Try a more literal approach if the regex failed
        print("ERROR: Pattern not found in file.")
except Exception as e:
    print(f"ERROR: {str(e)}")
