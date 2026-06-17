import json
import re
import sys

# Reconfigure stdout to use UTF-8
sys.stdout.reconfigure(encoding='utf-8')

with open("data.js", "r", encoding="utf-8") as f:
    content = f.read()

match = re.search(r"const assessmentData\s*=\s*(\{.*\});?", content, re.DOTALL)
if not match:
    raise ValueError("Could not find assessmentData variable in data.js")

json_str = match.group(1)
if json_str.endswith(";"):
    json_str = json_str[:-1]

assessment_data = json.loads(json_str)

psi_mappings = {
  1: ['E', 'I'], 2: ['N', 'S'], 3: ['T', 'F'], 4: ['P', 'J'],
  5: ['I', 'E'], 6: ['S', 'N'], 7: ['T', 'F'], 8: ['P', 'J'],
  9: ['I', 'E'], 10: ['N', 'S'], 11: ['T', 'F'], 12: ['P', 'J'],
  13: ['I', 'E'], 14: ['N', 'S'], 15: ['F', 'T'], 16: ['P', 'J'],
  17: ['I', 'E'], 18: ['N', 'S'], 19: ['F', 'T'], 20: ['J', 'P'],
  21: ['E', 'I'], 22: ['N', 'S'], 23: ['F', 'T'], 24: ['J', 'P'],
  25: ['E', 'I'], 26: ['S', 'N'], 27: ['T', 'F'], 28: ['P', 'J'],
  29: ['E', 'I'], 30: ['N', 'S'], 31: ['F', 'T'], 32: ['J', 'P']
}

def test_psi_scoring():
    print("--- Running PSI Scoring Verification (Python) ---")
    questions = assessment_data["psi"]["questions"]
    mock_answers = {q["id"]: {"a": 3, "b": 2} for q in questions}
    scores = {"E": 0, "I": 0, "N": 0, "S": 0, "T": 0, "F": 0, "P": 0, "J": 0}
    
    for q in questions:
        qid = q["id"]
        allocation = mock_answers[qid]
        mapping = psi_mappings[qid]
        scores[mapping[0]] += allocation["a"]
        scores[mapping[1]] += allocation["b"]
        
    print("Calculated PSI raw scores:", scores)
    sum_scores = sum(scores.values())
    expected_sum = 32 * 5
    print(f"Sum of scores: {sum_scores} (Expected: {expected_sum})")
    assert sum_scores == expected_sum, f"PSI sum mismatch!"
    
    code_e_i = 'E' if scores['E'] > scores['I'] else ('I' if scores['I'] > scores['E'] else 'X')
    code_n_s = 'N' if scores['N'] > scores['S'] else ('S' if scores['S'] > scores['N'] else 'X')
    code_t_f = 'T' if scores['T'] > scores['F'] else ('F' if scores['F'] > scores['T'] else 'X')
    code_p_j = 'P' if scores['P'] > scores['J'] else ('J' if scores['J'] > scores['P'] else 'X')
    
    type_str = f"{code_e_i}{code_n_s}{code_t_f}{code_p_j}"
    print(f"Calculated Personality Type: {type_str}")
    print("PSI Test Passed!\n")

def test_rsi_scoring():
    print("--- Running RSI Scoring Verification (Python) ---")
    questions = assessment_data["rsi"]["questions"]
    mock_answers = {q["id"]: {"a": 2, "b": 1} for q in questions}
    scores = {"A": 0, "B": 0, "C": 0, "D": 0, "E": 0, "F": 0, "G": 0, "H": 0, "I": 0}
    
    for q in questions:
        qid = q["id"]
        allocation = mock_answers[qid]
        scores[q["option_a"]["code"]] += allocation["a"]
        scores[q["option_b"]["code"]] += allocation["b"]
        
    print("Calculated RSI raw scores:", scores)
    sum_scores = sum(scores.values())
    expected_sum = 36 * 3
    print(f"Sum of scores: {sum_scores} (Expected: {expected_sum})")
    assert sum_scores == expected_sum, f"RSI sum mismatch!"
    
    ranked_drivers = []
    for code, score in scores.items():
        name = assessment_data["rsi"]["career_drivers"][code]["name"]
        ranked_drivers.append({"code": code, "score": score, "name": name})
    
    ranked_drivers.sort(key=lambda x: x["score"], reverse=True)
    print("Ranked Career Drivers:")
    for idx, d in enumerate(ranked_drivers):
        print(f"{idx+1}. Code {d['code']} ({d['name']}): {d['score']} points")
    print("RSI Test Passed!\n")

try:
    test_psi_scoring()
    test_rsi_scoring()
    print("✅ ALL PYTHON SCORING VERIFICATION TESTS PASSED SUCCESSFULLY!")
except Exception as e:
    print("❌ VERIFICATION TEST FAILED:")
    print(str(e))
    exit(1)
