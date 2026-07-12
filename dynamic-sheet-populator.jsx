import React, { useState, useEffect } from 'react';

/**
 * DynamicSheetPopulator Component
 * 
 * Universal template system that auto-discovers sections and tabs from sheet data.
 * Works with any number of tabs, sections, or pages.
 * 
 * Expected data structure:
 * {
 *   hero: {
 *     title: "Page Title",
 *     content: "Description...",
 *     // any other slots
 *   },
 *   tab_navigation: {
 *     tab_1: "Phase 1",
 *     tab_2: "Phase 2",
 *     tab_3: "Phase 3",
 *     // ... unlimited tabs
 *   },
 *   // ... any other sections
 * }
 * 
 * USAGE:
 * <DynamicSheetPopulator data={sheetData} />
 * 
 * The component automatically:
 * - Discovers all sections in the data
 * - Discovers all tabs within tab_navigation (or any section starting with "tab")
 * - Renders the hero section (if present)
 * - Renders tab navigation (if present)
 * - Can be extended for additional section types
 */

export default function DynamicSheetPopulator({ data = null }) {
  const [content, setContent] = useState(data || getDefaultData());
  const [selectedTab, setSelectedTab] = useState(null);
  const [loading, setLoading] = useState(!data);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!data) {
      fetchSheetData();
    } else {
      // Initialize selected tab when data changes
      const tabSection = content.tab_navigation || content.tabs || {};
      const firstTab = Object.keys(tabSection).sort()[0];
      setSelectedTab(firstTab);
    }
  }, [data]);

  const fetchSheetData = async () => {
    try {
      setLoading(true);
      
      // TODO: Implement actual sheet fetch
      // Options:
      // 1. Fetch from published CSV: https://docs.google.com/spreadsheets/d/{ID}/export?format=csv
      // 2. Call backend endpoint that uses Google Sheets API
      // 3. Use Google Sheets API directly with OAuth
      
      const demoData = getDefaultData();
      setContent(demoData);
      
      const tabSection = demoData.tab_navigation || demoData.tabs || {};
      const firstTab = Object.keys(tabSection).sort()[0];
      setSelectedTab(firstTab);
    } catch (err) {
      setError(`Failed to load content: ${err.message}`);
      console.error('Error fetching sheet data:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Parse Google Sheet CSV export into the expected data structure
   * Handles sections declared as: section: "section_name"
   */
  const parseSheetCsv = (csvText) => {
    const lines = csvText.trim().split('\n');
    const result = {};
    let currentSection = null;
    let i = 0;

    while (i < lines.length) {
      const line = lines[i].trim();

      // Look for section headers: section: "section_name"
      if (line.includes('section:')) {
        const match = line.match(/section:\s*"([^"]+)"/);
        if (match) {
          currentSection = match[1];
          result[currentSection] = {};
          i += 2; // Skip section and header row
          continue;
        }
      }

      // Parse data rows: slot_name, content
      if (currentSection && line && !line.includes('section:')) {
        const parts = line.split(',').map(s => s.trim().replace(/"/g, ''));
        if (parts.length >= 2) {
          const [slotName, slotContent] = parts;
          if (slotName && slotContent && slotName !== 'slot_name') {
            result[currentSection][slotName] = slotContent;
          }
        }
      }

      i++;
    }

    return result;
  };

  /**
   * Extract all tab entries from a section
   * Returns array of { key: 'tab_1', value: 'Phase 1' }
   * Sorted to maintain order
   */
  const extractTabs = (sectionData) => {
    if (!sectionData) return [];
    
    return Object.entries(sectionData)
      .filter(([key]) => key.match(/^tab_\d+$/))
      .sort(([a], [b]) => {
        const numA = parseInt(a.split('_')[1]);
        const numB = parseInt(b.split('_')[1]);
        return numA - numB;
      })
      .map(([key, value]) => ({ key, value }));
  };

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={fetchSheetData} />;
  }

  // Initialize selected tab if not set
  if (!selectedTab && content.tab_navigation) {
    const tabs = extractTabs(content.tab_navigation);
    if (tabs.length > 0) {
      setSelectedTab(tabs[0].key);
    }
  }

  return (
    <div style={styles.page}>
      {/* Render Hero Section */}
      {content.hero && (
        <HeroSection data={content.hero} />
      )}

      {/* Render Tab Navigation */}
      {content.tab_navigation && (
        <TabNavigation
          data={content.tab_navigation}
          selectedTab={selectedTab}
          onTabSelect={setSelectedTab}
        />
      )}

      {/* Debug Panel */}
      <DebugPanel data={content} />
    </div>
  );
}

/**
 * Hero Section Component
 * Renders title + content slots
 */
function HeroSection({ data }) {
  return (
    <div style={styles.hero} data-section="hero">
      {data.title && (
        <h1 style={styles.heroTitle} data-slot="title">
          {data.title}
        </h1>
      )}
      {data.content && (
        <p style={styles.heroSubtitle} data-slot="content">
          {data.content}
        </p>
      )}
      {/* Render any additional slots */}
      {Object.entries(data)
        .filter(([key]) => !['title', 'content'].includes(key))
        .map(([key, value]) => (
          <div key={key} style={styles.additionalSlot} data-slot={key}>
            <strong>{key}:</strong> {value}
          </div>
        ))}
    </div>
  );
}

/**
 * Tab Navigation Component
 * Dynamically renders all tab_* entries found in the data
 * Handles any number of tabs
 */
function TabNavigation({ data, selectedTab, onTabSelect }) {
  const tabs = Object.entries(data)
    .filter(([key]) => key.match(/^tab_\d+$/))
    .sort(([a], [b]) => {
      const numA = parseInt(a.split('_')[1]);
      const numB = parseInt(b.split('_')[1]);
      return numA - numB;
    });

  if (tabs.length === 0) {
    return null;
  }

  return (
    <div style={styles.tabNavigation} data-section="tab_navigation" data-slot="container">
      {tabs.map(([tabKey, tabLabel]) => (
        <TabButton
          key={tabKey}
          tabKey={tabKey}
          label={tabLabel}
          isSelected={selectedTab === tabKey}
          onSelect={() => onTabSelect(tabKey)}
        />
      ))}
    </div>
  );
}

/**
 * Individual Tab Button
 */
function TabButton({ tabKey, label, isSelected, onSelect }) {
  return (
    <button
      style={{
        ...styles.tab,
        ...(isSelected ? styles.tabSelected : {}),
        color: isSelected ? '#FFFFFF' : '#AEAEB2'
      }}
      onClick={onSelect}
      data-slot={tabKey}
      aria-pressed={isSelected}
    >
      <span style={styles.tabLabel}>{label}</span>
    </button>
  );
}

/**
 * Loading State
 */
function LoadingState() {
  return (
    <div style={styles.stateContainer}>
      <h2>Loading content...</h2>
      <p>Fetching data from Google Sheet</p>
    </div>
  );
}

/**
 * Error State
 */
function ErrorState({ error, onRetry }) {
  return (
    <div style={styles.errorContainer}>
      <h2>⚠️ Unable to Load Content</h2>
      <p>{error}</p>
      <details style={{ marginTop: '16px', fontSize: '13px' }}>
        <summary style={{ cursor: 'pointer', color: '#0066cc', fontWeight: '500' }}>
          Integration Steps
        </summary>
        <div style={{ marginTop: '12px', backgroundColor: '#f5f5f5', padding: '12px', borderRadius: '4px', lineHeight: '1.6' }}>
          <ol>
            <li>
              <strong>Publish Google Sheet as CSV:</strong>
              <ul>
                <li>Open your sheet</li>
                <li>File → Share → Get shareable link (or publish)</li>
                <li>Use URL: <code>https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/export?format=csv</code></li>
              </ul>
            </li>
            <li>
              <strong>Backend API (Recommended):</strong>
              <ul>
                <li>Create endpoint that fetches sheet using Google Sheets API v4</li>
                <li>Returns JSON in the format shown in debug panel</li>
                <li>Handles authentication securely</li>
              </ul>
            </li>
            <li>
              <strong>Data Structure:</strong>
              <pre style={styles.codeBlock}>
{`{
  "hero": {
    "title": "Page Title",
    "content": "Description..."
  },
  "tab_navigation": {
    "tab_1": "Tab 1 Label",
    "tab_2": "Tab 2 Label",
    "tab_3": "Tab 3 Label"
    // ... any number of tabs
  }
}`}
              </pre>
            </li>
          </ol>
        </div>
      </details>
      <button onClick={onRetry} style={styles.retryButton}>
        Try Again
      </button>
    </div>
  );
}

/**
 * Debug Panel - Shows the data structure for verification
 */
function DebugPanel({ data }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div style={styles.debugPanel}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={styles.debugToggle}
      >
        {isOpen ? '▼' : '▶'} Content Structure ({Object.keys(data).length} sections)
      </button>
      {isOpen && (
        <pre style={styles.debugPre}>
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}

/**
 * Default demo data
 */
function getDefaultData() {
  return {
    hero: {
      title: 'DCI Partner Onboarding',
      content: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Ut et massa mi. Aliquam in hendrerit urna.'
    },
    tab_navigation: {
      tab_1: 'Phase 1',
      tab_2: 'Phase 2',
      tab_3: 'Phase 3',
      tab_4: 'Phase 4'
    }
  };
}

/**
 * Styles
 */
const styles = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: '40px',
    alignItems: 'center',
    padding: '40px 20px',
    minHeight: '100vh',
    backgroundColor: '#FFFFFF',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    color: '#000',
  },
  hero: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
    alignItems: 'flex-start',
    maxWidth: '1072px',
    width: '100%',
  },
  heroTitle: {
    fontSize: '48px',
    fontWeight: '600',
    lineHeight: '72px',
    color: '#5856D6',
    width: '100%',
    margin: 0,
    wordBreak: 'break-word',
  },
  heroSubtitle: {
    fontSize: '18px',
    fontWeight: '400',
    lineHeight: '28px',
    color: '#000',
    width: '100%',
    margin: 0,
    wordBreak: 'break-word',
  },
  additionalSlot: {
    fontSize: '14px',
    padding: '8px 12px',
    backgroundColor: '#f5f5f5',
    borderRadius: '4px',
    width: '100%',
  },
  tabNavigation: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'center',
    border: '1px solid #8E8E93',
    borderRadius: '4px',
    overflow: 'hidden',
    gap: 0,
    flexWrap: 'wrap',
  },
  tab: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '10px 16px',
    minWidth: '100px',
    backgroundColor: '#FFFFFF',
    border: 'none',
    cursor: 'pointer',
    transition: 'background-color 0.2s ease, color 0.2s ease',
    fontSize: '14px',
    borderRight: '1px solid #8E8E93',
  },
  tabSelected: {
    backgroundColor: '#5856D6',
  },
  tabLabel: {
    fontSize: '20px',
    fontWeight: '500',
    lineHeight: '30px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  stateContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    padding: '40px',
    textAlign: 'center',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  errorContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    maxWidth: '700px',
    margin: '40px auto',
    padding: '24px',
    backgroundColor: '#fff3cd',
    border: '1px solid #ffc107',
    borderRadius: '4px',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  retryButton: {
    padding: '10px 16px',
    backgroundColor: '#0066cc',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
  },
  debugPanel: {
    width: '100%',
    maxWidth: '1072px',
    marginTop: '20px',
    paddingTop: '20px',
    borderTop: '1px solid #eee',
  },
  debugToggle: {
    padding: '8px 12px',
    backgroundColor: 'transparent',
    border: '1px solid #ddd',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '500',
    color: '#666',
  },
  debugPre: {
    fontSize: '11px',
    background: '#f5f5f5',
    padding: '12px',
    marginTop: '8px',
    overflow: 'auto',
    borderRadius: '4px',
    border: '1px solid #e0e0e0',
    maxHeight: '400px',
  },
  codeBlock: {
    background: '#f5f5f5',
    padding: '8px 12px',
    borderRadius: '4px',
    fontSize: '12px',
    overflow: 'auto',
    border: '1px solid #ddd',
  }
};
