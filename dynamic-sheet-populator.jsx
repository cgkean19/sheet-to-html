import React, { useState, useEffect } from 'react';

// REPLACE THIS with the Web App URL you copied from your Google Apps Script deployment
const GOOGLE_SCRIPT_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbwlc0hIfKPPvzZQFp1HTiC7jpSZ-WRA50H3kWGvIYzEU56AgzHijRGVs1mPLY4vyyF6/exec";

/**
 * DynamicSheetPopulator Component
 * 
 * Universal template system that auto-discovers sections and tabs from sheet data.
 * Works with any number of tabs, sections, or pages.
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
      setError(null);
      
      // If the user hasn't configured the URL yet, fallback to demo data
      if (GOOGLE_SCRIPT_WEB_APP_URL === "YOUR_DEPLOYED_WEB_APP_URL_HERE") {
        console.warn("Using demo data because GOOGLE_SCRIPT_WEB_APP_URL is not configured.");
        const demoData = getDefaultData();
        setContent(demoData);
        initializeTabs(demoData);
        setLoading(false);
        return;
      }

      const response = await fetch(GOOGLE_SCRIPT_WEB_APP_URL);
      if (!response.ok) {
        throw new Error(`HTTP network error! Status: ${response.status}`);
      }
      
      const json = await response.json();
      
      if (json.error) {
        throw new Error(json.error);
      }
      
      if (json.data) {
        setContent(json.data);
        initializeTabs(json.data);
      } else {
        throw new Error("Invalid response format received from API");
      }
    } catch (err) {
      setError(`Failed to load content: ${err.message}`);
      console.error('Error fetching sheet data:', err);
    } finally {
      setLoading(false);
    }
  };

  const initializeTabs = (dataObject) => {
    const tabSection = dataObject.tab_navigation || dataObject.tabs || {};
    const firstTab = Object.keys(tabSection).sort()[0];
    if (firstTab) {
      setSelectedTab(firstTab);
    }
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

function LoadingState() {
  return (
    <div style={styles.stateContainer}>
      <h2>Loading content...</h2>
      <p>Fetching data from Google Sheet</p>
    </div>
  );
}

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
              <strong>Deploy Google Apps Script:</strong> Make sure your Google Sheets backend is deployed as a Web App configured with "Execute as: Me" and "Who has access: Anyone".
            </li>
            <li>
              <strong>Configure Web App URL:</strong> Update the <code>GOOGLE_SCRIPT_WEB_APP_URL</code> variable at the top of this JSX file with your live link.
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

function getDefaultData() {
  return {
    hero: {
      title: 'DCI Partner Onboarding (Demo Mode)',
      content: 'This demo content will display until you paste your Google Apps Script URL into the top of the JSX file.'
    },
    tab_navigation: {
      tab_1: 'Phase 1',
      tab_2: 'Phase 2',
      tab_3: 'Phase 3',
      tab_4: 'Phase 4'
    }
  };
}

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
  }
};
```
eof

### Next steps to complete the link:
1. Open the file `dynamic-sheet-populator.jsx` in your local text editor on your Mac.
2. Select everything in that file and replace it with the new `.jsx` code generated above.
3. At the very top of your local file on **line 5**, replace `"YOUR_DEPLOYED_WEB_APP_URL_HERE"` with the URL you got when deploying your Google Apps Script web app.
4. Save the file, commit the change, and push it to GitHub using your Terminal:
   ```bash
   git add .
   git commit -m "add live Google Sheets API url"
   git push
   ```

Your live site on GitHub Pages will now dynamically query your Google Sheet every time the page loads! Let me know if you run into any issues during the final setup.