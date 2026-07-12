# Dynamic Sheet Populator – Implementation Guide

## Overview

This is a **template system** designed to handle multiple pages with variable tab counts and sections. The React component (`dynamic-sheet-populator.jsx`) auto-discovers content from your Google Sheet and renders it dynamically—no hardcoding needed.

---

## Key Features

✅ **Auto-discovers tabs** — Renders any number of `tab_1`, `tab_2`, `tab_3`...  
✅ **Flexible sections** — Supports hero, tabs, or any custom sections  
✅ **Reusable across pages** — Same component handles different structures  
✅ **Add tabs without code changes** — Sheet updates = automatic rendering  
✅ **Debug panel** — View the data structure in real time  

---

## Sheet Structure

Your Google Sheet should follow this pattern:

```
Row 1:  section: "hero"
Row 2:  slot_name | content (headers)
Row 3:  title | DCI Partner Onboarding
Row 4:  content | Lorem ipsum dolor...
Row 5:  (blank)
Row 6:  section: "tab_navigation"
Row 7:  slot_name | content (headers)
Row 8:  tab_1 | Phase 1
Row 9:  tab_2 | Phase 2
Row 10: tab_3 | Phase 3
Row 11: tab_4 | Phase 4
```

### To add a tab:
Simply add a new row:
```
Row 12: tab_5 | Phase 5
```

The React component will **automatically render it**—no code changes needed.

### To add a section:
Insert a new section block:
```
Row 13: (blank)
Row 14: section: "custom_section"
Row 15: slot_name | content (headers)
Row 16: feature_1 | Feature A
Row 17: feature_2 | Feature B
```

The component will detect it and render accordingly (you may need to add custom rendering logic for non-standard sections).

---

## Data Format

The component expects JSON in this format:

```json
{
  "hero": {
    "title": "Page Title",
    "content": "Description text..."
  },
  "tab_navigation": {
    "tab_1": "Phase 1",
    "tab_2": "Phase 2",
    "tab_3": "Phase 3",
    "tab_4": "Phase 4"
  }
}
```

### Key Rules:
- **Section names** map to objects (e.g., `hero`, `tab_navigation`)
- **Tab entries** must follow the pattern `tab_N` where N is a number
- **Tabs are sorted numerically** (`tab_1`, `tab_2`, ..., `tab_10`)—use zero-padding if needed (`tab_01`, `tab_02`)
- **Any other slots** are treated as arbitrary content (e.g., `subtitle`, `description`)

---

## Integration Methods

### Option 1: CSV Export (Simplest)

1. **Export your sheet as CSV:**
   - File → Download → CSV
   - Or use URL: `https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/export?format=csv`

2. **Update the component to parse the CSV:**
   ```jsx
   const fetchSheetData = async () => {
     const csvUrl = 'https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/export?format=csv';
     const response = await fetch(csvUrl);
     const csv = await response.text();
     const data = parseSheetCsv(csv);
     setContent(data);
   };
   ```

3. **Limitation:** CSV export is a one-time download—changes require manual re-export.

---

### Option 2: Backend API (Recommended)

Create a backend endpoint that fetches from Google Sheets API:

**Node.js / Express Example:**

```javascript
const { google } = require('googleapis');

app.get('/api/content/:sheetId', async (req, res) => {
  const { sheetId } = req.params;
  
  const sheets = google.sheets({
    version: 'v4',
    auth: process.env.GOOGLE_API_KEY // Store in env variables
  });

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: sheetId,
    range: 'Sheet1!A1:B100'
  });

  const data = parseSheetResponse(response.data.values);
  res.json(data);
});

function parseSheetResponse(rows) {
  const result = {};
  let currentSection = null;

  rows.forEach((row, index) => {
    const [col1, col2] = row;

    if (col1?.includes('section:')) {
      const match = col1.match(/section:\s*"([^"]+)"/);
      if (match) {
        currentSection = match[1];
        result[currentSection] = {};
      }
    } else if (currentSection && col1 && col1 !== 'slot_name') {
      result[currentSection][col1] = col2 || '';
    }
  });

  return result;
}
```

**Update the React component:**

```jsx
const fetchSheetData = async () => {
  const response = await fetch('/api/content/1xctM3e94O0Zs2lQq_dla7cW4Zz2p5lScbHICAeIjl7M');
  const data = await response.json();
  setContent(data);
};
```

**Benefits:**
- ✅ Automatic updates whenever the sheet changes
- ✅ Secure API key handling
- ✅ Can add additional logic (caching, validation, etc.)
- ✅ Scales to multiple sheets

---

### Option 3: Google Sheets API (Direct)

Use the Google Sheets API v4 directly in your frontend (less secure, but simpler for development):

```javascript
const fetchSheetData = async () => {
  const apiKey = 'YOUR_PUBLIC_API_KEY'; // Not recommended for production
  const sheetId = '1xctM3e94O0Zs2lQq_dla7cW4Zz2p5lScbHICAeIjl7M';
  
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/Sheet1?key=${apiKey}`
  );
  const data = await response.json();
  const parsed = parseSheetResponse(data.values);
  setContent(parsed);
};
```

**Note:** This requires:
1. Publishing the sheet publicly
2. Enabling Google Sheets API in your project
3. Creating a public API key

---

## Usage

### Basic Usage:

```jsx
import DynamicSheetPopulator from './dynamic-sheet-populator.jsx';

function App() {
  return <DynamicSheetPopulator />;
}
```

### With Pre-fetched Data:

```jsx
const data = {
  hero: { title: 'My Page', content: 'Description' },
  tab_navigation: { tab_1: 'Tab 1', tab_2: 'Tab 2' }
};

<DynamicSheetPopulator data={data} />
```

---

## Handling Different Page Structures

The same component works for pages with different structures:

### Page A: Hero + 4 Tabs
```json
{
  "hero": { "title": "...", "content": "..." },
  "tab_navigation": { "tab_1": "...", "tab_2": "...", "tab_3": "...", "tab_4": "..." }
}
```

### Page B: Hero + 6 Tabs
```json
{
  "hero": { "title": "...", "content": "..." },
  "tab_navigation": { "tab_1": "...", "tab_2": "...", "tab_3": "...", "tab_4": "...", "tab_5": "...", "tab_6": "..." }
}
```

**No component changes needed.** It auto-discovers the number of tabs.

---

## Advanced: Adding Custom Sections

If you need to render custom sections (e.g., a grid of features), extend the component:

```jsx
// Add custom rendering logic in DynamicSheetPopulator

if (content.features) {
  return (
    <FeatureGrid data={content.features} />
  );
}

function FeatureGrid({ data }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
      {Object.entries(data).map(([key, value]) => (
        <div key={key} data-slot={key}>{value}</div>
      ))}
    </div>
  );
}
```

---

## Troubleshooting

### Tabs not appearing?
- **Check:** Do you have `tab_1`, `tab_2`, etc. in the sheet?
- **Check:** Are they under `section: "tab_navigation"`?
- **Check:** Open the debug panel and verify the data structure

### Content not updating?
- **CSV Export:** You must manually re-export the sheet
- **API:** Check network requests in browser dev tools
- **Check:** Verify the sheet is publicly accessible

### Extra tabs won't render?
- **Check:** Naming convention—must be `tab_N` (e.g., `tab_5`, not `tab_extra`)
- **Check:** They're in the `tab_navigation` section
- **Verify:** in debug panel that the data includes them

---

## Deployment Checklist

- [ ] Choose an integration method (CSV, Backend, or API)
- [ ] Test with your actual Google Sheet
- [ ] Verify all tabs and sections render correctly
- [ ] Check responsive design on mobile
- [ ] Set up error handling for failed data fetches
- [ ] Document sheet structure for your team
- [ ] Consider rate limiting if using direct API
- [ ] Test adding a new tab—verify it renders without code changes

---

## Component Structure

```
DynamicSheetPopulator (main)
├── HeroSection
├── TabNavigation
│   └── TabButton (rendered N times)
├── DebugPanel
├── LoadingState
└── ErrorState
```

Each component is self-contained and can be customized independently.

---

## Questions?

The debug panel (bottom of the page) shows:
- ✓ All sections detected
- ✓ All tabs discovered
- ✓ Raw JSON data structure

Use it to troubleshoot integration issues.
