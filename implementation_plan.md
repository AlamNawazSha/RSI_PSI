# Implementation Plan - Personality & Career Assessment Web Application

We will build a high-fidelity, interactive Single Page Web Application (SPA) that allows users to take both the **PSI (Personality Style Inventory)** and the **RSI (Career Drivers Inventory)** assessments. The application will be self-contained and run directly in any web browser without server-side dependencies.

## Design Concept & Aesthetics

To provide a premium and modern user experience, we will implement the following design guidelines:
- **Color Palette**: Sophisticated deep indigo and dark slate background with glowing neon accents (cyan for PSI, purple/violet for RSI).
- **Glassmorphism**: Panels and cards will have semi-transparent backgrounds with a backdrop-blur effect, subtle white borders, and soft shadows.
- **Dynamic Feedback**: As users allocate points, the cards representing the options will glow and dim dynamically.
- **Micro-Animations**: Smooth slide-in/slide-out transitions when switching questions, hover effects on buttons, and smooth animated scaling on graphs and progress bars.
- **No CORS Issues**: The extracted questionnaire data will be embedded directly in a JavaScript data file, enabling the app to run completely offline from a local double-click (using the `file://` protocol).

---

## Proposed Changes

We will create three clean, modular files inside the workspace directory `c:\Users\91959\OneDrive\Desktop\RSIPSI`:

1. [NEW] [data.js](file:///c:/Users/91959/OneDrive/Desktop/RSIPSI/data.js): Contains the complete data structure of questions, personality types, and career drivers.
2. [NEW] [style.css](file:///c:/Users/91959/OneDrive/Desktop/RSIPSI/style.css): Vanilla CSS containing the core layout, variables, responsive design, animations, glassmorphism tokens, and print styles.
3. [NEW] [app.js](file:///c:/Users/91959/OneDrive/Desktop/RSIPSI/app.js): Core frontend application logic, state management (progress, local storage), UI generation, scoring calculations, and dynamic results visualization.
4. [NEW] [index.html](file:///c:/Users/91959/OneDrive/Desktop/RSIPSI/index.html): Standard HTML5 structure with SEO tags, responsive layout wrapper, and placeholders for active states (Home, Quiz, Results).

---

### File Architectures

#### 1. [data.js](file:///c:/Users/91959/OneDrive/Desktop/RSIPSI/data.js)
This file will define a global `assessmentData` object by converting the extracted `app_data.json` content into a client-side JavaScript module:
```javascript
const assessmentData = {
  psi: {
    questions: [ /* 32 questions */ ],
    personality_types: { /* 16 MBTI-style profiles */ }
  },
  rsi: {
    questions: [ /* 36 questions */ ],
    career_drivers: { /* 9 career driver profiles */ }
  }
};
```

#### 2. [index.html](file:///c:/Users/91959/OneDrive/Desktop/RSIPSI/index.html)
- Responsive viewport meta tag.
- Link to Google Fonts (e.g., Outfit and Inter).
- Layout sections:
  - Header: App Title, Mode Selector (PSI vs RSI), Theme Toggle, Reset.
  - Home View: Intro Cards for both PSI and RSI.
  - Quiz View: Progress Bar, Back Button, Question Panel (Left Option, Central Snap Slider / Point Allocation, Right Option), Next Button.
  - Results View:
    - PSI: 4-letter type banner, dimensional comparison bars (I-E, N-S, T-F, P-J), accordion for details (Overview, Strengths, Growth, Career Suggestions).
    - RSI: Interactive Bar Chart of drivers, Career Anchor Cards (Top 3), Detailed Driver Explorer.
    - Export / Print action buttons.

#### 3. [style.css](file:///c:/Users/91959/OneDrive/Desktop/RSIPSI/style.css)
- CSS Custom Variables for themes (dark slate, glowing cyan/purple, gray gradients).
- Keyframe animations for slide effects, fade-in, and card glows.
- Glassmorphism style: `background: rgba(255, 255, 255, 0.05); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.1);`.
- Responsive design via CSS grid/flexbox and media queries.
- `@media print` rules to optimize the results view for clean PDF export/printing (hide navigation, use white background, expand accordion content).

#### 4. [app.js](file:///c:/Users/91959/OneDrive/Desktop/RSIPSI/app.js)
- **State variables**: `currentQuiz` (null, 'psi', 'rsi'), `currentIndex` (0-based question index), `answers` (object tracking scores per question ID), `completed` (boolean).
- **Quiz Engine**:
  - Handles point validation (sum of allocations must equal 5 for PSI, 3 for RSI).
  - Updates progress bars.
  - Updates card glows: Left card glows when slider is moved to the left (more points to A), Right card glows when moved to the right.
  - Interactivity: Snapping slider controls or click-button point distribution options.
- **Scoring Engine**:
  - Calculates PSI scores for each dimension (E vs I, N vs S, T vs F, P vs J). Determines the final letters, matching them to profiles. Handle tie cases (scores equal) by defaulting to a hybrid view or marking as 'X'.
  - Calculates RSI scores for all 9 career drivers, ranks them from 1 to 9 (descending order), and identifies the top 3 as Career Anchors.
- **Results Renderer**:
  - Dynamically builds HTML elements for custom CSS progress bars.
  - Renders RSI bar graphs with absolute and percentage values.
  - Handles local storage save/load logic so progress is preserved.

---

## Verification Plan

### Automated Verification
We will write a verification node script `verify_scoring.js` to simulate mock responses for both PSI and RSI, executing the scoring calculations and validating that the output matches the mathematical results in the Excel sheets.
- Command: `node verify_scoring.js`

### Manual Verification
1. Open the application directly in a standard web browser (Chrome, Edge, Firefox) using the file explorer.
2. Confirm the UI adapts fluidly to mobile, tablet, and desktop views.
3. Validate interactive controls (point distribution slider, buttons).
4. Run both quizzes to completion and verify that:
   - PSI returns correct personality types (e.g. INFP, ENTJ) matching sheet definitions.
   - RSI returns the correct rankings and scores.
5. Click the Print button to review the print preview layout.
