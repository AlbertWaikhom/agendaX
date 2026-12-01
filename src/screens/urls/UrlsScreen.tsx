import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Copy,
  ExternalLink,
  Globe,
  LayoutGrid,
  Link2,
  List,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { UrlCategories } from '../../constants/categories';
import { UrlService } from '../../services/urlService';
import { BrowserService } from '../../services/browserService';
import { UrlItem } from '../../types';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { getDomain } from '../../utils';

import { PageLockGuard } from '../../components/security/PageLockGuard';
import { PageHeader, SegmentedControl } from '../../components/ui/PageHeader';
import { AnimatedPage } from '../../components/animations';
import { AnimatedContainer } from '../../components/planora/AnimatedContainer';
import { EmptyState } from '../../components/dashboard/EmptyState';
import { UrlFormModal } from '../../components/urls/UrlFormModal';
import { BrowserPickerModal } from '../../components/urls/BrowserPickerModal';
import { CustomAlertModal, AlertButton } from '../../components/common/CustomAlertModal';

export const UrlsScreen: React.FC = () => {
  const { semantic, isDark } = useTheme();
  const layout = useResponsiveLayout();
  const { urls, addUrl, addUrls, updateUrl, toggleUrlFavorite, deleteUrl } = useWorkspace();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const [showModal, setShowModal] = useState(false);
  const [editingUrl, setEditingUrl] = useState<UrlItem | null>(null);
  const [browserPicker, setBrowserPicker] = useState<{ visible: boolean; url: string }>({
    visible: false,
    url: '',
  });

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    icon?: any;
    iconColor?: string;
    buttons: AlertButton[];
  }>({
    visible: false,
    title: '',
    message: '',
    buttons: [],
  });

  const favCount = useMemo(() => urls.filter((u) => u.favorite).length, [urls]);

  const displayedUrls = useMemo(() => {
    let list = UrlService.filterUrls(urls, selectedCategory, searchQuery);
    if (favoritesOnly) {
      list = list.filter((u) => u.favorite);
    }
    return [...list].sort((a, b) => Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)));
  }, [favoritesOnly, searchQuery, selectedCategory, urls]);

  const handleOpenUrl = async (targetUrl: string) => {
    const defaultBrowser = await BrowserService.getDefaultBrowser();
    if (defaultBrowser || Platform.OS === 'web') {
      await BrowserService.launchUrl(targetUrl, defaultBrowser || 'system');
    } else {
      setBrowserPicker({ visible: true, url: targetUrl });
    }
  };

  const handleSelectBrowser = async (browserId: string, isAlways: boolean) => {
    if (isAlways) {
      await BrowserService.setDefaultBrowser(browserId);
    }
    const target = browserPicker.url;
    setBrowserPicker({ visible: false, url: '' });
    if (target) {
      await BrowserService.launchUrl(target, browserId);
    }
  };

  const handleCopyLink = async (item: UrlItem) => {
    await Clipboard.setStringAsync(item.url);
    setAlertConfig({
      visible: true,
      title: 'URL Copied',
      message: `${item.url} copied to clipboard.`,
      icon: 'copy-outline',
      iconColor: semantic.urlAccent,
      buttons: [{ text: 'OK', style: 'primary' }],
    });
  };

  const confirmDeleteUrl = (item: UrlItem) => {
    setAlertConfig({
      visible: true,
      title: 'Delete Bookmark',
      message: `Remove "${item.title}" from your saved workspace links?`,
      icon: 'trash-outline',
      iconColor: semantic.danger,
      buttons: [
        {
          text: 'Delete',
          style: 'destructive',
          icon: 'trash',
          onPress: () => deleteUrl(item.id),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    });
  };

  const handleSave = async (data: any) => {
    if (editingUrl) {
      const res = await updateUrl(editingUrl.id, data);
      if (!res.success) {
        setAlertConfig({
          visible: true,
          title: 'Error Updating Link',
          message: res.error || 'Could not update bookmark.',
          icon: 'alert-circle-outline',
          iconColor: semantic.danger,
          buttons: [{ text: 'OK', style: 'primary' }],
        });
      }
    } else {
      const res = await addUrl(data);
      if (!res.success) {
        setAlertConfig({
          visible: true,
          title: 'Error Saving Link',
          message: res.error || 'Could not save bookmark.',
          icon: 'alert-circle-outline',
          iconColor: semantic.danger,
          buttons: [{ text: 'OK', style: 'primary' }],
        });
      }
    }
  };

  const handleSaveMultiple = async (items: any[]) => {
    const res = await addUrls(items);
    setAlertConfig({
      visible: true,
      title: res.success ? 'Bookmarks Saved' : 'Error Saving Links',
      message: res.success
        ? `Successfully added ${res.count} bookmarks to your workspace.`
        : res.error || 'Could not save bookmarks.',
      icon: res.success ? 'checkmark-circle-outline' : 'alert-circle-outline',
      iconColor: res.success ? semantic.success : semantic.danger,
      buttons: [{ text: 'OK', style: 'primary' }],
    });
  };

  const numColumns =
    viewMode === 'table'
      ? 1
      : layout.tier === 'desktop' || layout.tier === 'tablet-landscape'
      ? 3
      : layout.tier === 'tablet-portrait' || layout.tier === 'large-mobile'
      ? 2
      : 1;

  return (
    <AnimatedPage pageKey="URLs" style={[styles.root, { backgroundColor: semantic.background }]}>
      <PageLockGuard pageId="Urls" pageTitle="Saved URLs">
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: layout.isMobile ? 14 : 24 },
          ]}
        >
          <View style={styles.stage}>
            <PageHeader
              title="Saved URLs"
              subtitle={`${urls.length} bookmarks stored locally • ${favCount} favorites`}
              rightContent={
                <View style={styles.headerActions}>
                  {!layout.isMobile && (
                    <SegmentedControl
                      moduleKey="urls"
                      options={[
                        {
                          id: 'cards',
                          label: 'Cards',
                          icon: (
                            <LayoutGrid
                              size={13}
                              color={viewMode === 'cards' ? '#FFFFFF' : semantic.textSecondary}
                            />
                          ),
                        },
                        {
                          id: 'table',
                          label: 'Table',
                          icon: (
                            <List
                              size={13}
                              color={viewMode === 'table' ? '#FFFFFF' : semantic.textSecondary}
                            />
                          ),
                        },
                      ]}
                      value={viewMode}
                      onChange={(v) => setViewMode(v as 'cards' | 'table')}
                    />
                  )}

                  <Pressable
                    onPress={() => {
                      setEditingUrl(null);
                      setShowModal(true);
                    }}
                    style={styles.newBtnWrap}
                  >
                    <LinearGradient
                      colors={['#0EA5E9', '#635BDB']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.newBtn}
                    >
                      <Plus size={16} color="#FFFFFF" strokeWidth={2.5} />
                      <Text style={styles.newBtnText}>Save URL</Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              }
            />

            {/* Toolbar */}
            <AnimatedContainer padding={14} delay={40}>
              <View style={styles.toolbarTop}>
                <View
                  style={[
                    styles.searchBox,
                    { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                  ]}
                >
                  <Search size={15} color={semantic.textMuted} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Search URLs by title, domain, or notes..."
                    placeholderTextColor={semantic.textMuted}
                    style={[styles.searchInput, { color: semantic.textPrimary }]}
                  />
                  {!!searchQuery && (
                    <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                      <X size={14} color={semantic.textMuted} />
                    </Pressable>
                  )}
                </View>

                <Pressable
                  onPress={() => setFavoritesOnly((f) => !f)}
                  style={[
                    styles.favFilterBtn,
                    {
                      backgroundColor: favoritesOnly
                        ? semantic.notePastel
                        : semantic.surfaceSecondary,
                      borderColor: favoritesOnly ? semantic.noteAccent : semantic.border,
                    },
                  ]}
                >
                  <Star
                    size={13}
                    color={favoritesOnly ? semantic.noteAccent : semantic.textSecondary}
                    fill={favoritesOnly ? semantic.noteAccent : 'transparent'}
                  />
                  <Text
                    style={[
                      styles.favFilterText,
                      { color: favoritesOnly ? semantic.noteAccent : semantic.textSecondary },
                    ]}
                  >
                    Favorites ({favCount})
                  </Text>
                </Pressable>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.catRow}
                style={{ marginTop: 12 }}
              >
                {[{ id: 'All', label: 'All' }, ...UrlCategories].map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => setSelectedCategory(cat.id)}
                      style={[
                        styles.catChip,
                        {
                          backgroundColor: active
                            ? semantic.urlPastel
                            : semantic.surfaceSecondary,
                          borderColor: active ? semantic.urlAccent : semantic.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.catChipText,
                          { color: active ? semantic.urlAccent : semantic.textSecondary },
                        ]}
                      >
                        {cat.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </AnimatedContainer>

            {/* Bookmarks Content */}
            {displayedUrls.length === 0 ? (
              <AnimatedContainer padding={26} delay={80}>
                <EmptyState
                  icon={<Link2 size={22} color={semantic.urlAccent} />}
                  title="No saved links found"
                  subtitle={
                    searchQuery
                      ? 'No bookmarks match your current filter.'
                      : 'Save reference docs, portals, and resources for quick offline organization.'
                  }
                  actionLabel="Save First URL"
                  onAction={() => {
                    setEditingUrl(null);
                    setShowModal(true);
                  }}
                />
              </AnimatedContainer>
            ) : viewMode === 'table' && !layout.isMobile ? (
              <AnimatedContainer padding={0} delay={80}>
                <View style={styles.tableWrap}>
                  <View
                    style={[
                      styles.tableHead,
                      {
                        backgroundColor: semantic.surfaceSecondary,
                        borderBottomColor: semantic.border,
                      },
                    ]}
                  >
                    <Text style={[styles.th, { flex: 2.2, color: semantic.textSecondary }]}>
                      Bookmark
                    </Text>
                    <Text style={[styles.th, { flex: 1.4, color: semantic.textSecondary }]}>
                      Domain
                    </Text>
                    <Text style={[styles.th, { flex: 1, color: semantic.textSecondary }]}>
                      Category
                    </Text>
                    <Text
                      style={[
                        styles.th,
                        { width: 132, textAlign: 'right', color: semantic.textSecondary },
                      ]}
                    >
                      Actions
                    </Text>
                  </View>

                  {displayedUrls.map((item, idx) => {
                    const catColor = UrlCategories.find((c) => c.id === item.category)?.color || semantic.urlAccent;
                    const domain = getDomain(item.url);

                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => handleOpenUrl(item.url)}
                        style={({ pressed }) => [
                          styles.tableRow,
                          {
                            borderBottomColor:
                              idx < displayedUrls.length - 1 ? semantic.divider : 'transparent',
                            backgroundColor: pressed ? semantic.surfaceSecondary : semantic.surface,
                          },
                        ]}
                      >
                        <View style={{ flex: 2.2, minWidth: 0, gap: 2 }}>
                          <Text
                            style={[styles.urlTitle, { color: semantic.textPrimary }]}
                            numberOfLines={1}
                          >
                            {item.title}
                          </Text>
                          {!!item.note && (
                            <Text
                              style={[styles.urlNote, { color: semantic.textSecondary }]}
                              numberOfLines={1}
                            >
                              {item.note}
                            </Text>
                          )}
                        </View>

                        <View style={{ flex: 1.4, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Globe size={13} color={semantic.urlAccent} />
                          <Text
                            style={[styles.domainText, { color: semantic.urlAccent }]}
                            numberOfLines={1}
                          >
                            {domain}
                          </Text>
                        </View>

                        <View style={{ flex: 1, alignItems: 'flex-start' }}>
                          <View
                            style={[
                              styles.catBadge,
                              { backgroundColor: `${catColor}18`, borderColor: `${catColor}30` },
                            ]}
                          >
                            <Text style={[styles.catBadgeText, { color: catColor }]}>
                              {item.category}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.tableActions}>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              toggleUrlFavorite(item.id);
                            }}
                            style={[styles.rowBtn, { backgroundColor: semantic.surfaceSecondary }]}
                          >
                            <Star
                              size={13}
                              color={item.favorite ? semantic.noteAccent : semantic.textMuted}
                              fill={item.favorite ? semantic.noteAccent : 'transparent'}
                            />
                          </Pressable>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              handleCopyLink(item);
                            }}
                            style={[styles.rowBtn, { backgroundColor: semantic.surfaceSecondary }]}
                          >
                            <Copy size={13} color={semantic.textSecondary} />
                          </Pressable>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              setEditingUrl(item);
                              setShowModal(true);
                            }}
                            style={[styles.rowBtn, { backgroundColor: semantic.surfaceSecondary }]}
                          >
                            <Pencil size={13} color={semantic.textSecondary} />
                          </Pressable>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              confirmDeleteUrl(item);
                            }}
                            style={[styles.rowBtn, { backgroundColor: semantic.dangerBg }]}
                          >
                            <Trash2 size={13} color={semantic.danger} />
                          </Pressable>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </AnimatedContainer>
            ) : (
              <View style={[styles.cardsGrid]}>
                {displayedUrls.map((item) => {
                  const catColor = UrlCategories.find((c) => c.id === item.category)?.color || semantic.urlAccent;
                  const domain = getDomain(item.url);
                  const colStyle =
                    numColumns === 3
                      ? styles.colThird
                      : numColumns === 2
                      ? styles.colHalf
                      : styles.colFull;

                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => handleOpenUrl(item.url)}
                      style={({ pressed }) => [
                        styles.urlCard,
                        colStyle,
                        {
                          backgroundColor: semantic.surface,
                          borderColor: semantic.border,
                          opacity: pressed ? 0.94 : 1,
                        },
                        !isDark && ThemeShadows.sm,
                      ]}
                    >
                      <View style={styles.cardTop}>
                        <View
                          style={[
                            styles.faviconBox,
                            { backgroundColor: semantic.urlPastel, borderColor: `${semantic.urlAccent}30` },
                          ]}
                        >
                          <Globe size={18} color={semantic.urlAccent} />
                        </View>

                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text
                            style={[styles.urlTitle, { color: semantic.textPrimary }]}
                            numberOfLines={1}
                          >
                            {item.title}
                          </Text>
                          <Text
                            style={[styles.domainText, { color: semantic.urlAccent }]}
                            numberOfLines={1}
                          >
                            {domain}
                          </Text>
                        </View>

                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            toggleUrlFavorite(item.id);
                          }}
                          hitSlop={8}
                          style={[styles.rowBtn, { backgroundColor: semantic.surfaceSecondary }]}
                        >
                          <Star
                            size={14}
                            color={item.favorite ? semantic.noteAccent : semantic.textMuted}
                            fill={item.favorite ? semantic.noteAccent : 'transparent'}
                          />
                        </Pressable>
                      </View>

                      {!!item.note && (
                        <Text
                          style={[styles.urlNote, { color: semantic.textSecondary }]}
                          numberOfLines={2}
                        >
                          {item.note}
                        </Text>
                      )}

                      <View style={[styles.cardBottom, { borderTopColor: semantic.divider }]}>
                        <View
                          style={[
                            styles.catBadge,
                            { backgroundColor: `${catColor}18`, borderColor: `${catColor}30` },
                          ]}
                        >
                          <Text style={[styles.catBadgeText, { color: catColor }]}>
                            {item.category}
                          </Text>
                        </View>

                        <View style={styles.cardActions}>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              handleOpenUrl(item.url);
                            }}
                            style={[styles.openPill, { backgroundColor: semantic.urlPastel }]}
                          >
                            <ExternalLink size={12} color={semantic.urlAccent} />
                            <Text style={[styles.openPillText, { color: semantic.urlAccent }]}>
                              Open
                            </Text>
                          </Pressable>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              handleCopyLink(item);
                            }}
                            style={[styles.rowBtn, { backgroundColor: semantic.surfaceSecondary }]}
                          >
                            <Copy size={13} color={semantic.textSecondary} />
                          </Pressable>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              setEditingUrl(item);
                              setShowModal(true);
                            }}
                            style={[styles.rowBtn, { backgroundColor: semantic.surfaceSecondary }]}
                          >
                            <Pencil size={13} color={semantic.textSecondary} />
                          </Pressable>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              confirmDeleteUrl(item);
                            }}
                            style={[styles.rowBtn, { backgroundColor: semantic.dangerBg }]}
                          >
                            <Trash2 size={13} color={semantic.danger} />
                          </Pressable>
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>

        <UrlFormModal
          visible={showModal}
          initialItem={editingUrl}
          onClose={() => {
            setShowModal(false);
            setEditingUrl(null);
          }}
          onSave={handleSave}
          onSaveMultiple={handleSaveMultiple}
        />

        <BrowserPickerModal
          visible={browserPicker.visible}
          targetUrl={browserPicker.url}
          onClose={() => setBrowserPicker({ visible: false, url: '' })}
          onSelect={handleSelectBrowser}
        />

        <CustomAlertModal
          visible={alertConfig.visible}
          title={alertConfig.title}
          message={alertConfig.message}
          icon={alertConfig.icon}
          iconColor={alertConfig.iconColor}
          buttons={alertConfig.buttons}
          onClose={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
        />
      </PageLockGuard>
    </AnimatedPage>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingTop: 20, paddingBottom: 40 },
  stage: {
    width: '100%',
    maxWidth: 1380,
    alignSelf: 'center',
    gap: 16,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  newBtnWrap: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  newBtnText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  toolbarTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  searchBox: {
    flex: 1,
    minWidth: 210,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  favFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  favFilterText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
  },
  catRow: {
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  catChipText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  colFull: { width: '100%' },
  colHalf: { width: '48.8%', minWidth: 260, flexGrow: 1 },
  colThird: { width: '32.2%', minWidth: 250, flexGrow: 1 },
  urlCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  faviconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  urlTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 15,
  },
  domainText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12,
    marginTop: 1,
  },
  urlNote: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    marginTop: 2,
    borderTopWidth: 1,
    gap: 8,
  },
  catBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  catBadgeText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  openPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  openPillText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11.5,
  },
  rowBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableWrap: {
    borderRadius: 18,
    overflow: 'hidden',
  },
  tableHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
    gap: 12,
  },
  th: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11.5,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  tableActions: {
    width: 132,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 6,
  },
});
