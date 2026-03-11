import React, { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useNavigation, type CompositeNavigationProp, useFocusEffect } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { Card, Screen } from "../components/Screen";
import { ActionButton, CoverImage, EmptyCard, ErrorCard, InfoPill } from "../components/Ui";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { bookService } from "../services/book";
import { favoriteService } from "../services/favorite";
import { getErrorMessage } from "../services/http";
import { loanService } from "../services/loan";
import { reservationService } from "../services/reservation";
import { searchService } from "../services/search";
import { useAuth } from "../store/auth";
import { colors, radius, spacing } from "../theme";
import type { MainTabParamList, RootStackParamList } from "../navigation/AppNavigator";
import type { Book, BookSearchSort, CategoryOption } from "../types/book";
import { subscribeAppEvent } from "../utils/events";
import { joinText } from "../utils/format";

type CatalogStatus = "loaned" | "reserved" | "favorited" | "available" | "out";
const sortOptions: Array<{ value: BookSearchSort; label: string }> = [
  { value: "RELEVANCE", label: "综合相关" },
  { value: "AVAILABILITY", label: "优先可借" },
  { value: "POPULARITY", label: "近期热门" },
  { value: "NEWEST", label: "最新入藏" },
];

function getCatalogStatus(
  book: Book,
  favoriteIds: Set<number>,
  loanedIds: Set<number>,
  reservedIds: Set<number>,
): CatalogStatus {
  if (loanedIds.has(book.bookId)) {
    return "loaned";
  }
  if (reservedIds.has(book.bookId)) {
    return "reserved";
  }
  if (favoriteIds.has(book.bookId)) {
    return "favorited";
  }
  if (book.availableCopies > 0) {
    return "available";
  }

  return "out";
}

function getStatusMeta(status: CatalogStatus): { label: string; tone: "primary" | "warning" | "danger" | "success" } {
  switch (status) {
    case "loaned":
      return { label: "我在借", tone: "primary" };
    case "reserved":
      return { label: "已预约", tone: "warning" };
    case "favorited":
      return { label: "已收藏", tone: "danger" };
    case "available":
      return { label: "可借阅", tone: "success" };
    default:
      return { label: "暂无库存", tone: "warning" };
  }
}

export function BooksScreen() {
  const navigation = useNavigation<
    CompositeNavigationProp<
      BottomTabNavigationProp<MainTabParamList, "BooksTab">,
      NativeStackNavigationProp<RootStackParamList>
    >
  >();
  const { user } = useAuth();
  const [keyword, setKeyword] = useState("");
  const [titleKeyword, setTitleKeyword] = useState("");
  const [authorKeyword, setAuthorKeyword] = useState("");
  const [publisherKeyword, setPublisherKeyword] = useState("");
  const debouncedKeyword = useDebouncedValue(keyword, 400);
  const debouncedTitleKeyword = useDebouncedValue(titleKeyword, 400);
  const debouncedAuthorKeyword = useDebouncedValue(authorKeyword, 400);
  const debouncedPublisherKeyword = useDebouncedValue(publisherKeyword, 400);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedSort, setSelectedSort] = useState<BookSearchSort>("RELEVANCE");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [hotKeywords, setHotKeywords] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());
  const [loanedIds, setLoanedIds] = useState<Set<number>>(new Set());
  const [reservedIds, setReservedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function loadDiscovery() {
    const [nextCategories, nextHotKeywords] = await Promise.all([
      bookService.getCategories(),
      searchService.getHotKeywords(8),
    ]);

    setCategories(nextCategories);
    setHotKeywords(nextHotKeywords);
  }

  async function loadSearchHistory() {
    if (!user) {
      setSearchHistory([]);
      return;
    }

    const response = await searchService.getMyHistory(0, 12);
    setSearchHistory((response.content ?? []).map((item) => item.keyword));
  }

  async function loadUserStates() {
    if (!user) {
      setFavoriteIds(new Set());
      setLoanedIds(new Set());
      setReservedIds(new Set());
      return;
    }

    const [favorites, loans, reservations] = await Promise.all([
      favoriteService.getMyFavorites(),
      loanService.getMyLoans(),
      reservationService.getMyReservations(),
    ]);

    setFavoriteIds(new Set(favorites.map((item) => item.bookId)));
    setLoanedIds(
      new Set(
        loans
          .filter((item) => item.status === "BORROWED" || item.status === "OVERDUE")
          .map((item) => item.bookId)
          .filter((value): value is number => typeof value === "number"),
      ),
    );
    setReservedIds(
      new Set(
        reservations
          .filter((item) => item.status === "PENDING" || item.status === "AWAITING_PICKUP")
          .map((item) => item.bookId),
      ),
    );
  }

  async function loadBooks(isRefresh = false) {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setErrorMessage("");

    try {
      const response = await bookService.getBooks({
        keyword: debouncedKeyword.trim() || undefined,
        title: debouncedTitleKeyword.trim() || undefined,
        author: debouncedAuthorKeyword.trim() || undefined,
        publisher: debouncedPublisherKeyword.trim() || undefined,
        categoryId: selectedCategory ?? undefined,
        availableOnly,
        sort: selectedSort,
        page: 0,
        size: 60,
      });
      setBooks(response.items);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "馆藏目录加载失败"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function loadAll(isRefresh = false) {
    try {
      await Promise.all([
        loadDiscovery(),
        loadSearchHistory(),
        loadUserStates(),
      ]);
      await loadBooks(isRefresh);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "馆藏目录加载失败"));
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, [user]);

  useEffect(() => {
    void loadBooks();
  }, [debouncedKeyword, debouncedTitleKeyword, debouncedAuthorKeyword, debouncedPublisherKeyword, selectedCategory, availableOnly, selectedSort]);

  useEffect(() => {
    if (!debouncedKeyword.trim()) {
      setSuggestions([]);
      return;
    }

    void searchService.getSuggestions(debouncedKeyword.trim(), 8)
      .then((items) => setSuggestions(items))
      .catch(() => setSuggestions([]));
  }, [debouncedKeyword]);

  useFocusEffect(
    React.useCallback(() => {
      void loadUserStates();
      void loadSearchHistory();
    }, [user]),
  );

  useEffect(() => {
    return subscribeAppEvent((event) => {
      if (event === "books" || event === "favorites" || event === "loans" || event === "reservations") {
        void loadAll(true);
      }
    });
  }, [user, debouncedKeyword, debouncedTitleKeyword, debouncedAuthorKeyword, debouncedPublisherKeyword, selectedCategory, availableOnly, selectedSort]);

  const discoveryKeywords = useMemo(() => {
    const result: Array<{ group: string; items: string[] }> = [];

    if (suggestions.length > 0) {
      result.push({ group: "联想词", items: suggestions });
    }
    if (hotKeywords.length > 0) {
      result.push({ group: "热门搜索", items: hotKeywords });
    }
    if (searchHistory.length > 0) {
      result.push({ group: "最近搜索", items: searchHistory });
    }

    return result;
  }, [suggestions, hotKeywords, searchHistory]);

  const activeFilters = useMemo(() => {
    const items: string[] = [];

    if (debouncedKeyword.trim()) {
      items.push(`关键词: ${debouncedKeyword.trim()}`);
    }
    if (debouncedTitleKeyword.trim()) {
      items.push(`题名: ${debouncedTitleKeyword.trim()}`);
    }
    if (debouncedAuthorKeyword.trim()) {
      items.push(`作者: ${debouncedAuthorKeyword.trim()}`);
    }
    if (debouncedPublisherKeyword.trim()) {
      items.push(`出版社: ${debouncedPublisherKeyword.trim()}`);
    }
    if (selectedCategory !== null) {
      const match = categories.find((item) => item.categoryId === selectedCategory);
      items.push(`分类: ${match?.name || selectedCategory}`);
    }
    if (availableOnly) {
      items.push("仅看可借");
    }
    if (selectedSort !== "RELEVANCE") {
      items.push(`排序: ${sortOptions.find((item) => item.value === selectedSort)?.label || selectedSort}`);
    }

    return items;
  }, [
    availableOnly,
    categories,
    debouncedAuthorKeyword,
    debouncedKeyword,
    debouncedPublisherKeyword,
    debouncedTitleKeyword,
    selectedCategory,
    selectedSort,
  ]);

  return (
    <Screen
      title="图书目录"
      subtitle="支持关键词、题名、作者、出版社、分类和可借状态的联合检索。"
      refreshing={refreshing}
      onRefresh={() => {
        void loadAll(true);
      }}
    >
      <Card>
        <Text style={styles.sectionLabel}>综合检索</Text>
        <View style={styles.searchRow}>
          <TextInput
            value={keyword}
            onChangeText={setKeyword}
            placeholder="关键词：书名 / 作者 / ISBN / 分类 / 出版社"
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            returnKeyType="search"
          />
          <ActionButton
            label="清空"
            onPress={() => {
              setKeyword("");
              setTitleKeyword("");
              setAuthorKeyword("");
              setPublisherKeyword("");
              setSelectedCategory(null);
              setAvailableOnly(false);
              setSelectedSort("RELEVANCE");
            }}
            tone="secondary"
          />
        </View>

        <View style={styles.advancedRow}>
          <TextInput
            value={titleKeyword}
            onChangeText={setTitleKeyword}
            placeholder="题名精筛"
            placeholderTextColor={colors.textMuted}
            style={styles.advancedInput}
          />
          <TextInput
            value={authorKeyword}
            onChangeText={setAuthorKeyword}
            placeholder="作者"
            placeholderTextColor={colors.textMuted}
            style={styles.advancedInput}
          />
        </View>

        <TextInput
          value={publisherKeyword}
          onChangeText={setPublisherKeyword}
          placeholder="出版社"
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
        />

        <Text style={styles.sectionLabel}>分类筛选</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          <Pressable
            style={[styles.filterChip, selectedCategory === null ? styles.filterChipActive : undefined]}
            onPress={() => setSelectedCategory(null)}
          >
            <Text style={selectedCategory === null ? styles.filterChipActiveText : styles.filterChipText}>全部</Text>
          </Pressable>
          {categories.map((item) => (
            <Pressable
              key={item.categoryId}
              style={[styles.filterChip, selectedCategory === item.categoryId ? styles.filterChipActive : undefined]}
              onPress={() => setSelectedCategory(item.categoryId)}
            >
              <Text style={selectedCategory === item.categoryId ? styles.filterChipActiveText : styles.filterChipText}>
                {item.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Pressable
          style={[styles.availabilityRow, availableOnly ? styles.availabilityRowActive : undefined]}
          onPress={() => setAvailableOnly((current) => !current)}
        >
          <Text style={styles.availabilityText}>{availableOnly ? "仅看可借图书" : "显示全部图书"}</Text>
        </Pressable>

        <Text style={styles.sectionLabel}>排序方式</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {sortOptions.map((item) => (
            <Pressable
              key={item.value}
              style={[styles.filterChip, selectedSort === item.value ? styles.filterChipActive : undefined]}
              onPress={() => setSelectedSort(item.value)}
            >
              <Text style={selectedSort === item.value ? styles.filterChipActiveText : styles.filterChipText}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </Card>

      {activeFilters.length > 0 ? (
        <Card>
          <Text style={styles.discoveryTitle}>当前筛选</Text>
          <View style={styles.discoveryWrap}>
            {activeFilters.map((item) => (
              <View key={item} style={styles.discoveryChip}>
                <Text style={styles.discoveryChipText}>{item}</Text>
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      {discoveryKeywords.length > 0 ? (
        <Card>
          {discoveryKeywords.map((group) => (
            <View key={group.group} style={styles.discoveryGroup}>
              <Text style={styles.discoveryTitle}>{group.group}</Text>
              <View style={styles.discoveryWrap}>
                {group.items.map((item) => (
                  <Pressable
                    key={`${group.group}-${item}`}
                    style={styles.discoveryChip}
                    onPress={() => setKeyword(item)}
                  >
                    <Text style={styles.discoveryChipText}>{item}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      {errorMessage ? (
        <ErrorCard
          message={errorMessage}
          onRetry={() => {
            void loadAll(true);
          }}
        />
      ) : null}

      {!loading && !errorMessage && books.length === 0 ? (
        <EmptyCard title="未找到相关图书" description="试试调整关键词、作者、出版社、分类或排序方式。" />
      ) : null}

      {loading ? <Card><Text style={styles.helperText}>正在加载馆藏目录...</Text></Card> : null}

      {!loading && !errorMessage && books.length > 0 ? (
        books.map((book) => {
          const status = getCatalogStatus(book, favoriteIds, loanedIds, reservedIds);
          const statusMeta = getStatusMeta(status);

          return (
            <Pressable
              key={book.bookId}
              style={styles.bookCard}
              onPress={() => navigation.navigate("BookDetail", { bookId: book.bookId })}
            >
              <CoverImage title={book.title} uri={book.coverUrl} />
              <View style={styles.bookBody}>
                <View style={styles.bookHeader}>
                <Text style={styles.bookTitle}>{book.title}</Text>
                  <InfoPill label={statusMeta.label} tone={statusMeta.tone} />
                </View>
                <Text style={styles.bookMeta}>{joinText(book.authorNames, "未知作者")}</Text>
                <Text style={styles.bookMeta}>
                  {book.categoryName || "未分类"} · {book.publisherName || "未标注出版社"}
                </Text>
                <Text style={styles.bookMeta}>
                  可借 {book.availableCopies} / 总藏 {book.totalCopies}
                  {book.pendingReservationCount > 0 ? ` · 排队 ${book.pendingReservationCount} 人` : ""}
                </Text>
                <View style={styles.bookFooter}>
                  {book.onlineAccessUrl ? <InfoPill label="含线上资源" tone="primary" /> : null}
                  {book.pendingReservationCount > 0 ? <InfoPill label={`排队 ${book.pendingReservationCount}`} tone="warning" /> : null}
                  {book.isbn ? <InfoPill label={`ISBN ${book.isbn}`} /> : null}
                </View>
              </View>
            </Pressable>
          );
        })
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  searchRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  advancedRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
  },
  advancedInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
  },
  filterRow: {
    gap: spacing.sm,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    backgroundColor: colors.surface,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    color: colors.text,
    fontWeight: "600",
  },
  filterChipActiveText: {
    color: colors.white,
    fontWeight: "700",
  },
  availabilityRow: {
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
  },
  availabilityRowActive: {
    backgroundColor: "#dff4ee",
  },
  availabilityText: {
    color: colors.text,
    fontWeight: "700",
  },
  discoveryGroup: {
    gap: spacing.sm,
  },
  discoveryTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  discoveryWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  discoveryChip: {
    borderRadius: 999,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  discoveryChipText: {
    color: colors.text,
    fontWeight: "600",
  },
  helperText: {
    color: colors.textMuted,
  },
  bookCard: {
    flexDirection: "row",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  coverBlock: {
    width: 58,
    height: 78,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  coverBlockText: {
    color: colors.primaryDark,
    fontSize: 22,
    fontWeight: "800",
  },
  bookBody: {
    flex: 1,
    gap: 6,
  },
  bookHeader: {
    gap: spacing.xs,
  },
  bookTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
  },
  bookMeta: {
    color: colors.textMuted,
    lineHeight: 20,
  },
  bookFooter: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
});
