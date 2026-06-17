import json

with open("c:\\Users\\91959\\OneDrive\\Desktop\\RSIPSI\\app_data.json", "r", encoding="utf-8") as f:
    data = json.load(f)

with open("c:\\Users\\91959\\OneDrive\\Desktop\\RSIPSI\\data.js", "w", encoding="utf-8") as f:
    f.write("const assessmentData = ")
    json.dump(data, f, indent=2, ensure_ascii=False)
    f.write(";\n")

print("Successfully generated data.js!")
