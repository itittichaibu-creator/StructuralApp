with open('rewrite5.py', 'r', encoding='utf-8') as f:
    text = f.read()

start_mark = "new_code = '''"
end_mark = "'''\n\ncontent = content[:start_idx]"
idx1 = text.find(start_mark) + len(start_mark)
idx2 = text.find(end_mark)

moments_code = text[idx1:idx2]

with open('utils/math.ts', 'a', encoding='utf-8') as f:
    f.write("\n\n" + moments_code)

print("Restored calculateContinuousMoments.")
