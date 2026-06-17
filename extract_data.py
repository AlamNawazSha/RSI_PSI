import openpyxl
import json
import os

def extract_psi_data(filename):
    wb = openpyxl.load_workbook(filename, data_only=True)
    
    # 1. Extract Questions from Sheet1
    sheet1 = wb['Sheet1']
    questions = []
    
    # In Sheet1:
    # Row 13 is Q1 (1a is row 13, 1b is row 14)
    # Row 16 is Q2 (2a is row 16, 2b is row 17)
    # Row 19 is Q3 (3a is row 19, 3b is row 20)
    # ...
    # S. No starts at 1, goes up to 32.
    current_q = None
    for r in range(13, 108):
        row_num = sheet1.cell(r, 1).value
        sub_div = sheet1.cell(r, 2).value
        statement = sheet1.cell(r, 4).value
        
        if row_num is not None:
            if current_q is not None:
                questions.append(current_q)
            current_q = {
                "id": int(row_num),
                "option_a": {
                    "code": sub_div,
                    "text": statement
                }
            }
        elif sub_div is not None and current_q is not None:
            current_q["option_b"] = {
                "code": sub_div,
                "text": statement
            }
            
    if current_q is not None:
        questions.append(current_q)
        
    # 2. Extract Personality Descriptions from ENFJ, ENFP, etc.
    personality_types = {}
    personality_sheets = [s for s in wb.sheetnames if s not in ['Sheet1', 'Sheet2']]
    
    for psheet in personality_sheets:
        sheet = wb[psheet]
        title = sheet.cell(1, 1).value # e.g. "PERSONALITY TYPE: ENFJ — ENERGIZER"
        desc = sheet.cell(3, 1).value # e.g. "Charismatic, inspiring..."
        
        # Characteristics
        characteristics = []
        # Find "CORE CHARACTERISTICS" and read traits
        start_char = False
        start_strengths = False
        strengths = []
        development = []
        
        for r in range(4, sheet.max_row + 1):
            val = sheet.cell(r, 1).value
            val2 = sheet.cell(r, 2).value
            
            if val == "CORE CHARACTERISTICS":
                start_char = True
                continue
            if val == "KEY STRENGTHS AND DEVELOPMENT AREAS":
                start_char = False
                start_strengths = True
                continue
                
            if start_char:
                if val == "Dimension" or val is None:
                    continue
                characteristics.append({
                    "dimension": val,
                    "trait": val2
                })
            elif start_strengths:
                if val == "Strengths" or val is None:
                    continue
                if val is not None:
                    strengths.append(val)
                if val2 is not None:
                    development.append(val2)
                    
        personality_types[psheet] = {
            "title": title,
            "description": desc,
            "characteristics": characteristics,
            "strengths": strengths,
            "development_areas": development
        }
        
    return {
        "questions": questions,
        "personality_types": personality_types
    }

def extract_rsi_data(filename):
    wb = openpyxl.load_workbook(filename, data_only=True)
    
    # 1. Extract Questions from Sheet1
    sheet1 = wb['Sheet1']
    questions = []
    
    # In Sheet1:
    # Row 14 is Q1 (A)
    # Row 15 is Q1 (B)
    # Row 17 is Q2 (C)
    # Row 18 is Q2 (D)
    # ...
    # Row 119 is Q36 (I)
    # Row 120 is Q36 (D)
    current_q = None
    for r in range(14, 121):
        row_num = sheet1.cell(r, 1).value
        statement_text = sheet1.cell(r, 2).value
        
        if row_num is not None:
            if current_q is not None:
                questions.append(current_q)
            
            # Parse statement label, e.g. "(A) I will only be satisfied..."
            code = statement_text[statement_text.find("(")+1:statement_text.find(")")]
            text = statement_text[statement_text.find(")")+1:].strip()
            
            current_q = {
                "id": int(row_num),
                "option_a": {
                    "code": code,
                    "text": text
                }
            }
        elif statement_text is not None and current_q is not None:
            code = statement_text[statement_text.find("(")+1:statement_text.find(")")]
            text = statement_text[statement_text.find(")")+1:].strip()
            
            current_q["option_b"] = {
                "code": code,
                "text": text
            }
            
    if current_q is not None:
        questions.append(current_q)
        
    # 2. Extract Career Driver Descriptions from Sheet4
    sheet4 = wb['Sheet4']
    career_drivers = {}
    
    # Let's inspect Sheet4 structure:
    # Row 2: ['Material Rewards', 'Power / Influence ']
    # Row 3: ['Seeking possessions...', 'Seeking to be in control...']
    # Row 5: ['Search for Meaning', 'Expertise']
    # Row 6: ['Seeking to do things...', 'Seeking to gain...']
    # ... and so on
    # Let's read by coordinate grid
    drivers_list = [
        {"name": "Material Rewards", "code": "A"},
        {"name": "Power / Influence ", "code": "B"},
        {"name": "Search for Meaning", "code": "C"},
        {"name": "Expertise", "code": "D"},
        {"name": "Creativity", "code": "E"},
        {"name": "Affiliation / Social Relationship", "code": "F"},
        {"name": "Autonomy / Independence", "code": "G"},
        {"name": "Security", "code": "H"},
        {"name": "Status", "code": "I"}
    ]
    
    # We will read them directly
    # Driver names are in:
    # (Row 2, Col 1), (Row 2, Col 2)
    # (Row 5, Col 1), (Row 5, Col 2)
    # (Row 8, Col 1), (Row 8, Col 2)
    # (Row 11, Col 1), (Row 11, Col 2)
    # (Row 14, Col 1)
    
    driver_coords = [
        (2, 1, "A"), (2, 2, "B"),
        (5, 1, "C"), (5, 2, "D"),
        (8, 1, "E"), (8, 2, "F"),
        (11, 1, "G"), (11, 2, "H"),
        (14, 1, "I")
    ]
    
    for r, c, code in driver_coords:
        name = sheet4.cell(r, c).value
        desc = sheet4.cell(r+1, c).value
        
        # Parse description and key concern (key concern is typically at the end of the text, "The key concern is...")
        key_concern = ""
        if desc:
            idx = desc.lower().find("key concern is")
            if idx != -1:
                key_concern = desc[idx + 14:].strip(". \n\t")
                desc = desc[:idx].strip()
            elif desc.lower().endswith("concern is mastery"):
                key_concern = "mastery"
                desc = desc[:-18].strip()
                
        career_drivers[code] = {
            "name": name.strip() if name else "",
            "description": desc.strip() if desc else "",
            "key_concern": key_concern.strip() if key_concern else ""
        }
        
    return {
        "questions": questions,
        "career_drivers": career_drivers
    }

def main():
    psi_data = extract_psi_data("PSI Questionnaire_PP.xlsx")
    rsi_data = extract_rsi_data("RSI Questionarrie_PP.xlsx")
    
    data = {
        "psi": psi_data,
        "rsi": rsi_data
    }
    
    with open("app_data.json", "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        
    print("Successfully extracted data to app_data.json!")
    print(f"PSI Questions: {len(psi_data['questions'])}")
    print(f"PSI Personality Profiles: {len(psi_data['personality_types'])}")
    print(f"RSI Questions: {len(rsi_data['questions'])}")
    print(f"RSI Career Drivers: {len(rsi_data['career_drivers'])}")

if __name__ == "__main__":
    main()
