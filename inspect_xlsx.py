import openpyxl
import os
import sys

# Reconfigure stdout to use UTF-8
sys.stdout.reconfigure(encoding='utf-8')

def inspect_file(filename):
    print(f"=== Inspecting {filename} ===")
    if not os.path.exists(filename):
        print("File does not exist.")
        return
    wb = openpyxl.load_workbook(filename, data_only=True)
    print("Sheets:", wb.sheetnames)
    for sheetname in wb.sheetnames:
        sheet = wb[sheetname]
        print(f"\nSheet: {sheetname}")
        print(f"Dimensions: {sheet.dimensions}")
        # Print first 50 rows and 15 columns
        max_r = min(sheet.max_row, 120)
        max_c = min(sheet.max_column, 15)
        for r in range(1, max_r + 1):
            row_vals = [sheet.cell(r, c).value for c in range(1, max_c + 1)]
            # If the entire row is empty/None, skip printing to keep output clean
            if any(v is not None for v in row_vals):
                print(f"Row {r:02d}: {row_vals}")

inspect_file("PSI Questionnaire_PP.xlsx")
inspect_file("RSI Questionarrie_PP.xlsx")
