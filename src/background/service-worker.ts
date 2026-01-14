import type { GravityTab, GravityConfig } from '../shared/types';
import { loadTabs, saveTabs, loadConfig, saveSessionId, loadSessionId } from '../shared/storage';
import { calculateMass } from '../shared/mass';
import { generateStableId, generateSessionId } from '../utils/id';
import { parseUrl } from '../utils/domain';

let tabs: Record<string, GravityTab> = {};
let config: GravityConfig;
let currentSessionId: string;
let activeTabId: number | null = null;
let activeTabStartTime: number | null = null;

async function initialize(): Promise<void> {
  tabs = await loadTabs();
  config = await loadConfig();

  let sessionId = await loadSessionId();
  if (!sessionId) {
    sessionId = generateSessionId();
    await saveSessionId(sessionId);
  }
  currentSessionId = sessionId;

  await reconcileTabs();

  console.log('Tab Gravity initialized', { tabCount: Object.keys(tabs).length });
}

async function reconcileTabs(): Promise<void> {
  const chromeTabs = await chrome.tabs.query({});
  const urlToStoredTab = new Map<string, GravityTab>();

  for (const tab of Object.values(tabs)) {
    urlToStoredTab.set(tab.url, tab);
  }

  const newTabs: Record<string, GravityTab> = {};
  const seenStableIds = new Set<string>();

  for (const chromeTab of chromeTabs) {
    if (!chromeTab.id || !chromeTab.url) continue;
    if (chromeTab.url.startsWith('chrome://') || chromeTab.url.startsWith('chrome-extension://')) continue;

    const existingTab = urlToStoredTab.get(chromeTab.url);

    if (existingTab) {
      existingTab.id = chromeTab.id.toString();
      existingTab.title = chromeTab.title || existingTab.title;
      existingTab.isPinned = chromeTab.pinned || false;
      existingTab.faviconUrl = chromeTab.favIconUrl;
      existingTab.mass = calculateMass(existingTab, config);

      newTabs[existingTab.stableId] = existingTab;
      seenStableIds.add(existingTab.stableId);
    } else {
      const gravityTab = createGravityTab(chromeTab);
      newTabs[gravityTab.stableId] = gravityTab;
      seenStableIds.add(gravityTab.stableId);
    }
  }

  tabs = newTabs;
  await saveTabs(tabs);
}

function createGravityTab(chromeTab: chrome.tabs.Tab): GravityTab {
  const now = Date.now();
  const url = chromeTab.url || '';
  const parsed = parseUrl(url);
  const stableId = generateStableId(url, now);

  return {
    id: chromeTab.id?.toString() || '',
    stableId,
    url,
    domain: parsed.domain,
    title: chromeTab.title || 'New Tab',
    faviconUrl: chromeTab.favIconUrl,
    mass: 10,
    visitCount: 1,
    totalActiveMs: 0,
    lastVisitedAt: now,
    createdAt: now,
    childTabIds: [],
    isPinned: chromeTab.pinned || false,
    planetId: null,
    orbitRing: null,
    parentTabId: chromeTab.openerTabId?.toString(),
    sessionId: currentSessionId,
  };
}

function findTabByChromId(chromeId: number): GravityTab | undefined {
  return Object.values(tabs).find(t => t.id === chromeId.toString());
}

async function updateActiveTime(): Promise<void> {
  if (activeTabId !== null && activeTabStartTime !== null) {
    const tab = findTabByChromId(activeTabId);
    if (tab) {
      const duration = Date.now() - activeTabStartTime;
      tab.totalActiveMs += duration;
      tab.mass = calculateMass(tab, config);
      await saveTabs(tabs);
    }
  }
}

chrome.tabs.onCreated.addListener(async (chromeTab) => {
  if (!chromeTab.id) return;

  if (chromeTab.openerTabId) {
    const parentTab = findTabByChromId(chromeTab.openerTabId);
    if (parentTab) {
      parentTab.childTabIds.push(chromeTab.id.toString());
      parentTab.mass = calculateMass(parentTab, config);
    }
  }

  await saveTabs(tabs);
  console.log('Tab created:', chromeTab.id);
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, chromeTab) => {
  if (changeInfo.status !== 'complete') return;
  if (!chromeTab.url || chromeTab.url.startsWith('chrome://') || chromeTab.url.startsWith('chrome-extension://')) return;

  let tab = findTabByChromId(tabId);

  if (!tab) {
    tab = createGravityTab(chromeTab);
    tabs[tab.stableId] = tab;
  } else {
    const parsed = parseUrl(chromeTab.url);
    tab.url = chromeTab.url;
    tab.domain = parsed.domain;
    tab.title = chromeTab.title || tab.title;
    tab.faviconUrl = chromeTab.favIconUrl;
    tab.isPinned = chromeTab.pinned || false;
  }

  tab.mass = calculateMass(tab, config);
  await saveTabs(tabs);
  console.log('Tab updated:', tabId, tab.title);
});

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  await updateActiveTime();

  activeTabId = activeInfo.tabId;
  activeTabStartTime = Date.now();

  const tab = findTabByChromId(activeInfo.tabId);
  if (tab) {
    tab.visitCount += 1;
    tab.lastVisitedAt = Date.now();
    tab.mass = calculateMass(tab, config);
    await saveTabs(tabs);
  }

  console.log('Tab activated:', activeInfo.tabId);
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  if (activeTabId === tabId) {
    await updateActiveTime();
    activeTabId = null;
    activeTabStartTime = null;
  }

  const tab = findTabByChromId(tabId);
  if (tab) {
    delete tabs[tab.stableId];
    await saveTabs(tabs);
  }

  console.log('Tab removed:', tabId);
});

chrome.runtime.onInstalled.addListener(() => {
  console.log('Tab Gravity installed');
  initialize();
});

chrome.runtime.onStartup.addListener(() => {
  console.log('Tab Gravity starting up');
  initialize();
});

initialize();
