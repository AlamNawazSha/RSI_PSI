const fs = require('fs');
const path = require('path');

// 1. Load data.js into memory
const dataJsPath = path.join(__dirname, 'data.js');
let dataContent = fs.readFileSync(dataJsPath, 'utf8');
// Convert browser script to evaluable Node JS code by replacing global declaration
dataContent = dataContent.replace('const assessmentData =', 'global.assessmentData =');
eval(dataContent);

// Import mapping from app.js logic
const psiMappings = {
  1: ['E', 'I'], 2: ['N', 'S'], 3: ['T', 'F'], 4: ['P', 'J'],
  5: ['I', 'E'], 6: ['S', 'N'], 7: ['T', 'F'], 8: ['P', 'J'],
  9: ['I', 'E'], 10: ['N', 'S'], 11: ['T', 'F'], 12: ['P', 'J'],
  13: ['I', 'E'], 14: ['N', 'S'], 15: ['F', 'T'], 16: ['P', 'J'],
  17: ['I', 'E'], 18: ['N', 'S'], 19: ['F', 'T'], 20: ['J', 'P'],
  21: ['E', 'I'], 22: ['N', 'S'], 23: ['F', 'T'], 24: ['J', 'P'],
  25: ['E', 'I'], 26: ['S', 'N'], 27: ['T', 'F'], 28: ['P', 'J'],
  29: ['E', 'I'], 30: ['N', 'S'], 31: ['F', 'T'], 32: ['J', 'P']
};

function testPsiScoring() {
  console.log("--- Running PSI Scoring Verification ---");
  const questions = global.assessmentData.psi.questions;
  
  // Test case 1: Set 3 to A and 2 to B for all questions
  const mockAnswers = {};
  questions.forEach(q => {
    mockAnswers[q.id] = { a: 3, b: 2 };
  });
  
  // Calculate scores
  let scores = { E: 0, I: 0, N: 0, S: 0, T: 0, F: 0, P: 0, J: 0 };
  
  questions.forEach(q => {
    const allocation = mockAnswers[q.id];
    const mapping = psiMappings[q.id];
    
    const dimA = mapping[0];
    const dimB = mapping[1];
    
    scores[dimA] += allocation.a;
    scores[dimB] += allocation.b;
  });
  
  console.log("Calculated PSI raw scores:", scores);
  
  // Total points validation
  const sumScores = Object.values(scores).reduce((a, b) => a + b, 0);
  const expectedSum = 32 * 5; // 32 questions * 5 points
  console.log(`Sum of scores: ${sumScores} (Expected: ${expectedSum})`);
  if (sumScores !== expectedSum) {
    throw new Error(`PSI total points mismatch! Found ${sumScores}, expected ${expectedSum}`);
  }
  
  // Determine final letters
  const codeE_I = scores.E > scores.I ? 'E' : (scores.I > scores.E ? 'I' : 'X');
  const codeN_S = scores.N > scores.S ? 'N' : (scores.S > scores.N ? 'S' : 'X');
  const codeT_F = scores.T > scores.F ? 'T' : (scores.F > scores.T ? 'F' : 'X');
  const codeP_J = scores.P > scores.J ? 'P' : (scores.J > scores.P ? 'J' : 'X');
  
  const type = `${codeE_I}${codeN_S}${codeT_F}${codeP_J}`;
  console.log(`Calculated Personality Type: ${type}`);
  console.log("PSI Test Passed!\n");
}

function testRsiScoring() {
  console.log("--- Running RSI Scoring Verification ---");
  const questions = global.assessmentData.rsi.questions;
  
  // Test case: Set 2 to A and 1 to B for all questions
  const mockAnswers = {};
  questions.forEach(q => {
    mockAnswers[q.id] = { a: 2, b: 1 };
  });
  
  // Calculate scores
  let scores = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, G: 0, H: 0, I: 0 };
  
  questions.forEach(q => {
    const allocation = mockAnswers[q.id];
    scores[q.option_a.code] += allocation.a;
    scores[q.option_b.code] += allocation.b;
  });
  
  console.log("Calculated RSI raw scores:", scores);
  
  // Total points validation
  const sumScores = Object.values(scores).reduce((x, y) => x + y, 0);
  const expectedSum = 36 * 3; // 36 questions * 3 points
  console.log(`Sum of scores: ${sumScores} (Expected: ${expectedSum})`);
  if (sumScores !== expectedSum) {
    throw new Error(`RSI total points mismatch! Found ${sumScores}, expected ${expectedSum}`);
  }
  
  // Sort descending
  let rankedDrivers = Object.keys(scores).map(code => {
    return {
      code: code,
      score: scores[code],
      name: global.assessmentData.rsi.career_drivers[code].name
    };
  }).sort((x, y) => y.score - x.score);
  
  console.log("Ranked Career Drivers:");
  rankedDrivers.forEach((d, idx) => {
    console.log(`${idx + 1}. Code ${d.code} (${d.name}): ${d.score} points`);
  });
  
  console.log("RSI Test Passed!\n");
}

try {
  testPsiScoring();
  testRsiScoring();
  console.log("✅ ALL SCORING VERIFICATION TESTS PASSED SUCCESSFULLY!");
} catch (error) {
  console.error("❌ VERIFICATION TEST FAILED:");
  console.error(error.message);
  process.exit(1);
}
