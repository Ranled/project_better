import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hapticLight, hapticSuccess, hapticTick } from '../src/services/haptics';
import { AnimatedProgressBar } from '../src/better/components/AnimatedProgressBar';
import { BlockIconBadge } from '../src/better/components/BlockIconBadge';
import { GlossyNavyCard } from '../src/better/components/GlossyNavyCard';
import { PressableScale } from '../src/better/components/PressableScale';
import { ProfileModal } from '../src/better/components/ProfileModal';
import { ScheduleModal } from '../src/better/components/ScheduleModal';
import { WeeklyBentoCard } from '../src/better/components/WeeklyBentoCard';
import { createInitialState, STARTER_BLOCKS } from '../src/better/defaults';
import { syncBetterNotifications } from '../src/better/notifications';
import { loadBetterState, saveBetterState } from '../src/better/storage';
import { BETTER_COLORS, BETTER_SHADOWS } from '../src/better/theme';
import type {
  BetterSettings,
  BetterState,
  PeriodFilter,
  ScheduleBlock,
} from '../src/better/types';
import {
  computeStreakStats,
  findActiveBlock,
  formatDuration,
  formatEndTime12h,
  formatReadableDate,
  formatTime12h,
  getBlocksForDate,
  getDayCompletionCounts,
  getGreeting,
  getPeriodForTime,
  getTotalScheduledMinutes,
  toDateKey,
} from '../src/better/utils';

const BETTER_LOGO = require('../assets/better-logo.png');

const SCREEN_WIDTH = Dimensions.get('window').width;
const HERO_CARD_WIDTH = Math.min(SCREEN_WIDTH - 64, 312);

const PERIOD_CARDS: Array<{
  key: PeriodFilter;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'all', label: 'All Day', icon: 'apps' },
  { key: 'morning', label: 'Morning', icon: 'sunny' },
  { key: 'afternoon', label: 'Midday', icon: 'partly-sunny' },
  { key: 'evening', label: 'Evening', icon: 'moon' },
];

export default function BetterOnePageScreen() {
  const insets = useSafeAreaInsets();
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<BetterState>(createInitialState);
  const [now, setNow] = useState<Date>(() => new Date());
  const todayKey = useMemo(() => toDateKey(now), [now]);

  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => toDateKey(new Date()));
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<ScheduleBlock | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Hydrate persisted state from device storage
  useEffect(() => {
    let active = true;
    loadBetterState().then((loaded) => {
      if (!active) return;
      setState(loaded);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Keep current time fresh every minute so active/next block updates automatically
  useEffect(() => {
    const timer = setInterval(() => {
      const nextNow = new Date();
      setNow(nextNow);
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  // Persist on state changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    void saveBetterState(state);
  }, [state, hydrated]);

  const streakStats = useMemo(
    () =>
      computeStreakStats(
        state.blocks,
        state.completions,
        todayKey,
        state.settings.streakThresholdPct,
        state.bestStreak
      ),
    [
      state.blocks,
      state.completions,
      todayKey,
      state.settings.streakThresholdPct,
      state.bestStreak,
    ]
  );

  // Sync bestStreak into persisted state whenever a new record is reached
  useEffect(() => {
    if (!hydrated) return;
    if (streakStats.bestStreak > state.bestStreak) {
      setState((prev) => ({
        ...prev,
        bestStreak: Math.max(prev.bestStreak, streakStats.bestStreak),
      }));
    }
  }, [hydrated, streakStats.bestStreak, state.bestStreak]);

  const isViewingToday = selectedDateKey === todayKey;

  const dayBlocks = useMemo(
    () => getBlocksForDate(state.blocks, selectedDateKey),
    [state.blocks, selectedDateKey]
  );

  const selectedCounts = useMemo(
    () => getDayCompletionCounts(state.blocks, state.completions, selectedDateKey),
    [state.blocks, state.completions, selectedDateKey]
  );

  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const activeInfo = useMemo(
    () =>
      findActiveBlock(
        dayBlocks,
        selectedCounts.completedSet,
        isViewingToday,
        nowMinutes
      ),
    [dayBlocks, selectedCounts.completedSet, isViewingToday, nowMinutes]
  );

  const totalPlannedMinutes = useMemo(
    () => getTotalScheduledMinutes(dayBlocks),
    [dayBlocks]
  );

  const routineCount = useMemo(
    () => state.blocks.filter((b) => b.isRoutine).length,
    [state.blocks]
  );

  // Period breakdown counts for the 4 category tiles
  const periodMeta = useMemo(() => {
    const map: Record<PeriodFilter, { done: number; total: number }> = {
      all: { done: selectedCounts.done, total: selectedCounts.total },
      morning: { done: 0, total: 0 },
      afternoon: { done: 0, total: 0 },
      evening: { done: 0, total: 0 },
    };
    for (const block of dayBlocks) {
      const p = getPeriodForTime(block.startTime);
      map[p].total += 1;
      if (selectedCounts.completedSet.has(block.id)) {
        map[p].done += 1;
      }
    }
    return map;
  }, [dayBlocks, selectedCounts]);

  const visibleBlocks = useMemo(() => {
    if (periodFilter === 'all') return dayBlocks;
    return dayBlocks.filter((b) => getPeriodForTime(b.startTime) === periodFilter);
  }, [dayBlocks, periodFilter]);

  const toggleBlockDone = useCallback(
    (blockId: string, dateKey: string) => {
      setState((prev) => {
        const currentList = prev.completions[dateKey] ?? [];
        const exists = currentList.includes(blockId);
        const nextList = exists
          ? currentList.filter((id) => id !== blockId)
          : [...currentList, blockId];

        if (exists) {
          void hapticTick();
        } else {
          void hapticSuccess();
        }

        const nextCompletions = {
          ...prev.completions,
          [dateKey]: nextList,
        };
        const nextStats = computeStreakStats(
          prev.blocks,
          nextCompletions,
          todayKey,
          prev.settings.streakThresholdPct,
          prev.bestStreak
        );

        return {
          ...prev,
          completions: nextCompletions,
          bestStreak: Math.max(prev.bestStreak, nextStats.bestStreak),
        };
      });
    },
    [todayKey]
  );

  const handleSaveBlock = useCallback((saved: ScheduleBlock) => {
    setState((prev) => {
      const exists = prev.blocks.some((b) => b.id === saved.id);
      const nextBlocks = exists
        ? prev.blocks.map((b) => (b.id === saved.id ? saved : b))
        : [...prev.blocks, saved];

      if (prev.settings.remindersEnabled) {
        void syncBetterNotifications(nextBlocks, true);
      }

      return {
        ...prev,
        blocks: nextBlocks,
      };
    });
  }, []);

  const handleDeleteBlock = useCallback((id: string) => {
    setState((prev) => {
      const nextBlocks = prev.blocks.filter((b) => b.id !== id);
      if (prev.settings.remindersEnabled) {
        void syncBetterNotifications(nextBlocks, true);
      }
      return {
        ...prev,
        blocks: nextBlocks,
      };
    });
  }, []);

  const handleSaveSettings = useCallback((nextSettings: BetterSettings) => {
    setState((prev) => {
      void syncBetterNotifications(prev.blocks, nextSettings.remindersEnabled);
      return {
        ...prev,
        settings: nextSettings,
      };
    });
  }, []);

  const handleResetRoutine = useCallback(() => {
    setState((prev) => {
      const starter = STARTER_BLOCKS.map((b) => ({ ...b }));
      if (prev.settings.remindersEnabled) {
        void syncBetterNotifications(starter, true);
      }
      return {
        ...prev,
        blocks: starter,
      };
    });
  }, []);

  const openAddModal = () => {
    void hapticLight();
    setEditingBlock(null);
    setScheduleModalOpen(true);
  };

  const openEditModal = (block: ScheduleBlock) => {
    void hapticTick();
    setEditingBlock(block);
    setScheduleModalOpen(true);
  };

  if (!hydrated) {
    return (
      <View style={styles.loadingScreen}>
        <Image source={BETTER_LOGO} style={styles.loadingLogo} resizeMode="contain" />
        <ActivityIndicator
          size="small"
          color={BETTER_COLORS.cobalt}
          style={{ marginTop: 14 }}
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* Subtle status-bar veil so scrolled content never collides with Android clock/battery icons */}
      <View
        pointerEvents="none"
        style={[styles.statusBarShield, { height: insets.top }]}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 10, 22),
            paddingBottom: Math.max(insets.bottom + 28, 36),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. TOP HEADER (Reference Screen 1: Stacked greeting/name left, Bell + Avatar/Logo right) */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>
              {getGreeting(now)} · {formatReadableDate(todayKey)}
            </Text>
            <View style={styles.brandTitleRow}>
              <Text
                style={styles.brandHeading}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
              >
                {state.settings.userName}
              </Text>
              <View style={styles.headerStreakChip}>
                <Ionicons name="flame" size={13} color={BETTER_COLORS.navyDeep} />
                <Text style={styles.headerStreakText}>{streakStats.currentStreak}d</Text>
              </View>
            </View>
          </View>

          <View style={styles.headerRight}>
            <PressableScale
              onPress={() => {
                void hapticTick();
                setProfileModalOpen(true);
              }}
              contentStyle={styles.bellBtn}
              accessibilityLabel="Reminders and preferences"
            >
              <Ionicons
                name={state.settings.remindersEnabled ? 'notifications' : 'notifications-outline'}
                size={20}
                color={BETTER_COLORS.navy}
              />
              {state.settings.remindersEnabled && <View style={styles.bellDot} />}
            </PressableScale>

            <PressableScale
              onPress={() => {
                void hapticTick();
                setProfileModalOpen(true);
              }}
              contentStyle={styles.logoAvatarWrap}
              accessibilityLabel="Open BETTER profile and streak settings"
            >
              <Image source={BETTER_LOGO} style={styles.logoAvatar} resizeMode="cover" />
            </PressableScale>
          </View>
        </View>

        {/* 2. HERO STREAK CAROUSEL (Reference Screen 1: "Your account" + "+ Add" + Glossy cards) */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeading}>Daily Streak</Text>
          <PressableScale
            onPress={openAddModal}
            contentStyle={styles.addInlineBtn}
            accessibilityLabel="Add schedule block"
          >
            <View style={styles.addCircle}>
              <Ionicons name="add" size={16} color={BETTER_COLORS.yellow} />
            </View>
            <Text style={styles.addInlineLabel}>Add</Text>
          </PressableScale>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={HERO_CARD_WIDTH + 12}
          decelerationRate="fast"
          contentContainerStyle={styles.heroCarouselContent}
          style={styles.heroCarousel}
        >
          {/* Card 1: Glossy Deep Midnight Navy Streak & Current Focus Card */}
          <GlossyNavyCard
            variant="navy"
            borderRadius={26}
            style={[styles.heroCard, { width: HERO_CARD_WIDTH }]}
          >
            <View style={styles.heroCardInner}>
              <View style={styles.heroTopRow}>
                <View style={styles.heroBrandBadge}>
                  <Text style={styles.heroBrandTag}>BETTER</Text>
                  <View style={styles.heroBrandRing} />
                </View>

                <View style={styles.heroStreakRight}>
                  <View style={styles.heroStreakValRow}>
                    <Ionicons name="trending-up" size={18} color={BETTER_COLORS.yellow} />
                    <Text style={styles.heroStreakNumber}>
                      {streakStats.currentStreak}{' '}
                      {streakStats.currentStreak === 1 ? 'Day' : 'Days'}
                    </Text>
                  </View>
                  <Text style={styles.heroBestText}>
                    {streakStats.todayQualified
                      ? 'Streak active today ✓'
                      : streakStats.remainingForStreak > 0
                      ? `${streakStats.remainingForStreak} more to keep streak`
                      : `Best ${streakStats.bestStreak} days`}
                  </Text>
                </View>
              </View>

              <View style={styles.heroBottomRow}>
                <View style={styles.heroNextCopy}>
                  <Text style={styles.heroNextEyebrow}>
                    {activeInfo.status === 'now'
                      ? 'HAPPENING NOW'
                      : activeInfo.status === 'next'
                      ? isViewingToday
                        ? 'UP NEXT'
                        : 'FIRST UP'
                      : activeInfo.status === 'done'
                      ? 'ALL COMPLETE'
                      : 'READY TO PLAN'}
                  </Text>
                  <Text style={styles.heroNextTitle} numberOfLines={1}>
                    {activeInfo.block
                      ? activeInfo.block.title
                      : activeInfo.status === 'done'
                      ? 'Full routine crushed!'
                      : 'Add your first block'}
                  </Text>
                  <Text style={styles.heroNextMeta} numberOfLines={1}>
                    {activeInfo.block
                      ? `${formatTime12h(activeInfo.block.startTime)} · ${formatDuration(
                          activeInfo.block.durationMinutes
                        )}`
                      : `Best record: ${streakStats.bestStreak} ${
                          streakStats.bestStreak === 1 ? 'day' : 'days'
                        }`}
                  </Text>
                </View>

                {activeInfo.block ? (
                  <PressableScale
                    onPress={() => toggleBlockDone(activeInfo.block!.id, selectedDateKey)}
                    contentStyle={styles.heroQuickDoneBtn}
                    accessibilityLabel={`Mark ${activeInfo.block.title} complete`}
                  >
                    <Ionicons name="checkmark" size={16} color={BETTER_COLORS.navyDeep} />
                    <Text style={styles.heroQuickDoneText}>Done</Text>
                  </PressableScale>
                ) : (
                  <PressableScale
                    onPress={openAddModal}
                    contentStyle={styles.heroQuickDoneBtn}
                    accessibilityLabel="Add new block"
                  >
                    <Ionicons name="add" size={16} color={BETTER_COLORS.navyDeep} />
                    <Text style={styles.heroQuickDoneText}>Add</Text>
                  </PressableScale>
                )}
              </View>
            </View>
          </GlossyNavyCard>

          {/* Card 2: Peeking Glossy Royal Cobalt Day Summary Card */}
          <GlossyNavyCard
            variant="cobalt"
            borderRadius={26}
            style={[styles.heroCard, { width: HERO_CARD_WIDTH * 0.86 }]}
          >
            <View style={styles.heroCardInner}>
              <View style={styles.heroTopRow}>
                <Text style={styles.heroBrandTag}>WHOLE DAY</Text>
                <Text style={styles.cobaltHours}>
                  {formatDuration(totalPlannedMinutes)}
                </Text>
              </View>

              <View style={styles.cobaltStatsGrid}>
                <View style={styles.cobaltStatCell}>
                  <Text style={styles.cobaltStatNum}>
                    {selectedCounts.done}/{selectedCounts.total}
                  </Text>
                  <Text style={styles.cobaltStatLbl}>Blocks done</Text>
                </View>
                <View style={styles.cobaltDivider} />
                <View style={styles.cobaltStatCell}>
                  <Text style={styles.cobaltStatNum}>{routineCount}</Text>
                  <Text style={styles.cobaltStatLbl}>Daily habits</Text>
                </View>
                <View style={styles.cobaltDivider} />
                <View style={styles.cobaltStatCell}>
                  <Text style={[styles.cobaltStatNum, { color: BETTER_COLORS.yellow }]}>
                    {streakStats.bestStreak}d
                  </Text>
                  <Text style={styles.cobaltStatLbl}>Best streak</Text>
                </View>
              </View>
            </View>
          </GlossyNavyCard>
        </ScrollView>

        {/* 3. DAILY PROGRESS BAR (Reference Screen 1: "Remaining Balance 54%") */}
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>
              {isViewingToday
                ? 'Daily Progress'
                : `${formatReadableDate(selectedDateKey)} Progress`}
            </Text>
            <View style={styles.progressRight}>
              <Text style={styles.progressCount}>
                {selectedCounts.done}/{selectedCounts.total}
              </Text>
              <Text style={styles.progressPct}>{selectedCounts.pct}%</Text>
            </View>
          </View>
          <AnimatedProgressBar percent={selectedCounts.pct} height={11} />
        </View>

        {/* 4. 7-DAY STREAK CIRCLE STRIP (Reference Screen 1: circular horizontal row) */}
        <View style={styles.weekStripSection}>
          <View style={styles.sectionHeaderRowTight}>
            <Text style={styles.sectionHeading}>This Week</Text>
            {!isViewingToday ? (
              <PressableScale
                onPress={() => {
                  void hapticTick();
                  setSelectedDateKey(todayKey);
                }}
                contentStyle={styles.backTodayPill}
              >
                <Text style={styles.backTodayText}>Back to Today</Text>
              </PressableScale>
            ) : (
              <Text style={styles.mutedHint}>
                {streakStats.todayQualified ? 'Today secured' : 'Tap any day'}
              </Text>
            )}
          </View>

          <View style={styles.weekCircleRow}>
            {streakStats.weekDays.map((day) => {
              const isSelected = day.dateKey === selectedDateKey;
              return (
                <PressableScale
                  key={day.dateKey}
                  onPress={() => {
                    void hapticTick();
                    setSelectedDateKey(day.dateKey);
                  }}
                  scaleTo={0.93}
                  style={styles.weekCircleItemWrap}
                  contentStyle={styles.weekCircleItem}
                  accessibilityLabel={`${day.shortLabel} ${day.dayNum}`}
                >
                  <View
                    style={[
                      styles.weekCircle,
                      day.qualified && styles.weekCircleQualified,
                      day.isToday && !day.qualified && styles.weekCircleToday,
                      isSelected && styles.weekCircleSelected,
                    ]}
                  >
                    {day.qualified ? (
                      <Ionicons name="checkmark" size={18} color={BETTER_COLORS.yellow} />
                    ) : (
                      <Text
                        style={[
                          styles.weekCircleNum,
                          day.isToday && styles.weekCircleNumToday,
                          day.isFuture && styles.weekCircleNumFuture,
                        ]}
                      >
                        {day.dayNum}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.weekCircleLabel,
                      (isSelected || day.isToday) && styles.weekCircleLabelActive,
                    ]}
                  >
                    {day.shortLabel}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </View>

        {/* 5. TIME-OF-DAY CATEGORY TILES (Reference Screen 2: Active dark glossy card + crisp light cards) */}
        <View style={styles.categorySection}>
          <View style={styles.sectionHeaderRowTight}>
            <Text style={styles.sectionHeading}>Routine Blocks</Text>
            <Text style={styles.mutedHint}>{routineCount} daily</Text>
          </View>

          <View style={styles.categoryGrid}>
            {PERIOD_CARDS.map((card) => {
              const active = periodFilter === card.key;
              const counts = periodMeta[card.key];
              return (
                <PressableScale
                  key={card.key}
                  onPress={() => {
                    void hapticTick();
                    setPeriodFilter(card.key);
                  }}
                  style={styles.categoryCardFlex}
                >
                  {active ? (
                    <GlossyNavyCard
                      variant="navy"
                      borderRadius={20}
                      style={styles.categoryCardActive}
                    >
                      <View style={styles.categoryInner}>
                        <Ionicons
                          name={card.icon}
                          size={19}
                          color={BETTER_COLORS.yellow}
                        />
                        <Text style={styles.categoryCountActive}>
                          {counts.done}/{counts.total}
                        </Text>
                        <Text style={styles.categoryLabelActive} numberOfLines={1}>
                          {card.label}
                        </Text>
                      </View>
                    </GlossyNavyCard>
                  ) : (
                    <View style={styles.categoryCardLight}>
                      <View style={styles.categoryInner}>
                        <Ionicons
                          name={card.icon}
                          size={19}
                          color={BETTER_COLORS.navy}
                        />
                        <Text style={styles.categoryCountLight}>
                          {counts.done}/{counts.total}
                        </Text>
                        <Text style={styles.categoryLabelLight} numberOfLines={1}>
                          {card.label}
                        </Text>
                      </View>
                    </View>
                  )}
                </PressableScale>
              );
            })}
          </View>
        </View>

        {/* 6. WHOLE-DAY SCHEDULE TIMELINE (Reference Screen 2: Glossy dark active card + white list cards) */}
        <View style={styles.scheduleSection}>
          <View style={styles.sectionHeaderRowTight}>
            <Text style={styles.sectionHeading}>
              {isViewingToday
                ? "Today's Schedule"
                : `Schedule · ${formatReadableDate(selectedDateKey)}`}
            </Text>
            <PressableScale onPress={openAddModal} contentStyle={styles.seeAllBtn}>
              <Text style={styles.seeAllText}>+ New block</Text>
            </PressableScale>
          </View>

          {visibleBlocks.length === 0 ? (
            <PressableScale onPress={openAddModal} contentStyle={styles.emptyCard}>
              <Ionicons
                name="calendar-outline"
                size={24}
                color={BETTER_COLORS.cobalt}
              />
              <Text style={styles.emptyTitle}>No blocks in this slot</Text>
              <Text style={styles.emptySub}>
                Tap to add a routine or scheduled block
              </Text>
            </PressableScale>
          ) : (
            <View style={styles.scheduleList}>
              {visibleBlocks.map((block) => {
                const isDone = selectedCounts.completedSet.has(block.id);
                const isActiveHero =
                  !isDone && activeInfo.block?.id === block.id;
                const timeRange = `${formatTime12h(block.startTime)} – ${formatEndTime12h(
                  block.startTime,
                  block.durationMinutes
                )}`;

                if (isActiveHero) {
                  return (
                    <PressableScale
                      key={block.id}
                      onPress={() => openEditModal(block)}
                      scaleTo={0.985}
                    >
                      <GlossyNavyCard
                        variant="navy"
                        borderRadius={22}
                        style={styles.activeBlockCard}
                      >
                        <View style={styles.blockRowInner}>
                          <BlockIconBadge icon={block.icon} tone="dark" size={46} />

                          <View style={styles.blockCopy}>
                            <View style={styles.activeEyebrowRow}>
                              <View style={styles.activeYellowPill}>
                                <Text style={styles.activeYellowPillText}>
                                  {activeInfo.status === 'now' ? 'NOW' : 'NEXT'}
                                </Text>
                              </View>
                              <Text style={styles.activeTimeText}>
                                {formatTime12h(block.startTime)}
                              </Text>
                              {block.isRoutine && (
                                <Ionicons
                                  name="repeat"
                                  size={12}
                                  color={BETTER_COLORS.whiteMuted}
                                />
                              )}
                            </View>
                            <Text style={styles.activeBlockTitle} numberOfLines={1}>
                              {block.title}
                            </Text>
                            <Text style={styles.activeBlockMeta} numberOfLines={1}>
                              {timeRange} · {formatDuration(block.durationMinutes)}
                            </Text>
                          </View>

                          <PressableScale
                            onPress={() => toggleBlockDone(block.id, selectedDateKey)}
                            hitSlop={10}
                            scaleTo={0.88}
                            contentStyle={styles.checkBtnDark}
                            accessibilityLabel={`Complete ${block.title}`}
                          >
                            <Ionicons
                              name="checkmark"
                              size={17}
                              color={BETTER_COLORS.yellow}
                            />
                          </PressableScale>
                        </View>
                      </GlossyNavyCard>
                    </PressableScale>
                  );
                }

                return (
                  <PressableScale
                    key={block.id}
                    onPress={() => openEditModal(block)}
                    scaleTo={0.985}
                    contentStyle={[
                      styles.lightBlockCard,
                      isDone && styles.lightBlockCardDone,
                    ]}
                  >
                    <View style={styles.blockRowInner}>
                      <BlockIconBadge
                        icon={block.icon}
                        tone={isDone ? 'completed' : 'light'}
                        size={44}
                      />

                      <View style={styles.blockCopy}>
                        <View style={styles.lightTitleRow}>
                          <Text
                            style={[
                              styles.lightBlockTitle,
                              isDone && styles.lightBlockTitleDone,
                            ]}
                            numberOfLines={1}
                          >
                            {block.title}
                          </Text>
                        </View>
                        <View style={styles.lightMetaRow}>
                          <Text style={styles.lightBlockMeta} numberOfLines={1}>
                            {formatTime12h(block.startTime)} ·{' '}
                            {formatDuration(block.durationMinutes)}
                          </Text>
                          {block.isRoutine && (
                            <View style={styles.routineTag}>
                              <Text style={styles.routineTagText}>Daily</Text>
                            </View>
                          )}
                        </View>
                      </View>

                      <PressableScale
                        onPress={() => toggleBlockDone(block.id, selectedDateKey)}
                        hitSlop={10}
                        scaleTo={0.88}
                        contentStyle={[
                          styles.checkBtnLight,
                          isDone && styles.checkBtnChecked,
                        ]}
                        accessibilityLabel={
                          isDone
                            ? `Uncheck ${block.title}`
                            : `Complete ${block.title}`
                        }
                      >
                        {isDone && (
                          <Ionicons
                            name="checkmark"
                            size={16}
                            color={BETTER_COLORS.yellow}
                          />
                        )}
                      </PressableScale>
                    </View>
                  </PressableScale>
                );
              })}
            </View>
          )}
        </View>

        {/* 7. WEEKLY CONSISTENCY BENTO + MON–SUN PILL CHART (Reference Screen 1 & 2) */}
        <WeeklyBentoCard
          stats={streakStats}
          selectedDateKey={selectedDateKey}
          onSelectDate={(dk) => {
            void hapticTick();
            setSelectedDateKey(dk);
          }}
        />
      </ScrollView>

      {/* Modals */}
      <ScheduleModal
        visible={scheduleModalOpen}
        editingBlock={editingBlock}
        selectedDateKey={selectedDateKey}
        onClose={() => setScheduleModalOpen(false)}
        onSave={handleSaveBlock}
        onDelete={handleDeleteBlock}
      />

      <ProfileModal
        visible={profileModalOpen}
        settings={state.settings}
        currentStreak={streakStats.currentStreak}
        bestStreak={streakStats.bestStreak}
        onClose={() => setProfileModalOpen(false)}
        onSave={handleSaveSettings}
        onResetRoutine={handleResetRoutine}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BETTER_COLORS.bg,
  },
  statusBarShield: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    backgroundColor: 'rgba(244, 246, 251, 0.94)',
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: BETTER_COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingLogo: {
    width: 84,
    height: 84,
    borderRadius: 22,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 20,
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  headerLeft: {
    flex: 1,
    paddingRight: 12,
  },
  greeting: {
    fontSize: 13,
    fontWeight: '600',
    color: BETTER_COLORS.inkSecondary,
    marginBottom: 2,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandHeading: {
    flexShrink: 1,
    fontSize: 23,
    fontWeight: '900',
    color: BETTER_COLORS.navy,
    letterSpacing: -0.7,
  },
  headerStreakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: BETTER_COLORS.yellow,
  },
  headerStreakText: {
    fontSize: 12,
    fontWeight: '800',
    color: BETTER_COLORS.navyDeep,
    fontVariant: ['tabular-nums'],
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: BETTER_COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: BETTER_COLORS.border,
    ...BETTER_SHADOWS.cardSubtle,
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: BETTER_COLORS.yellow,
    borderWidth: 1.5,
    borderColor: BETTER_COLORS.navy,
  },
  logoAvatarWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: BETTER_COLORS.navyDeep,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: BETTER_COLORS.borderStrong,
    ...BETTER_SHADOWS.cardSubtle,
  },
  logoAvatar: {
    width: '100%',
    height: '100%',
  },

  /* Section Headers */
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: -8,
  },
  sectionHeaderRowTight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: BETTER_COLORS.ink,
    letterSpacing: -0.3,
  },
  mutedHint: {
    fontSize: 12,
    fontWeight: '600',
    color: BETTER_COLORS.inkMuted,
  },
  addInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  addCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: BETTER_COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addInlineLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: BETTER_COLORS.inkSecondary,
  },

  /* Hero Carousel */
  heroCarousel: {
    marginHorizontal: -20,
  },
  heroCarouselContent: {
    paddingHorizontal: 20,
    gap: 12,
    paddingBottom: 6,
  },
  heroCard: {
    height: 158,
    ...BETTER_SHADOWS.hero,
  },
  heroCardInner: {
    flex: 1,
    padding: 18,
    justifyContent: 'space-between',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroBrandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroBrandTag: {
    fontSize: 12,
    fontWeight: '800',
    color: BETTER_COLORS.white,
    letterSpacing: 1.2,
  },
  heroBrandRing: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: BETTER_COLORS.yellow,
  },
  heroStreakRight: {
    alignItems: 'flex-end',
  },
  heroStreakValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroStreakNumber: {
    fontSize: 22,
    fontWeight: '900',
    color: BETTER_COLORS.white,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  heroBestText: {
    fontSize: 11,
    fontWeight: '600',
    color: BETTER_COLORS.yellow,
    marginTop: 2,
  },
  heroBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroNextCopy: {
    flex: 1,
  },
  heroNextEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: BETTER_COLORS.whiteMuted,
    letterSpacing: 0.9,
  },
  heroNextTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: BETTER_COLORS.white,
    marginTop: 2,
    letterSpacing: -0.2,
  },
  heroNextMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: BETTER_COLORS.whiteSoft,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  heroQuickDoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: BETTER_COLORS.yellow,
  },
  heroQuickDoneText: {
    fontSize: 12,
    fontWeight: '800',
    color: BETTER_COLORS.navyDeep,
  },
  cobaltHours: {
    fontSize: 22,
    fontWeight: '900',
    color: BETTER_COLORS.yellow,
    fontVariant: ['tabular-nums'],
  },
  cobaltStatsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(1, 12, 40, 0.28)',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  cobaltStatCell: {
    flex: 1,
    alignItems: 'center',
  },
  cobaltStatNum: {
    fontSize: 17,
    fontWeight: '800',
    color: BETTER_COLORS.white,
    fontVariant: ['tabular-nums'],
  },
  cobaltStatLbl: {
    fontSize: 10,
    fontWeight: '600',
    color: BETTER_COLORS.whiteSoft,
    marginTop: 2,
  },
  cobaltDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },

  /* Progress Section */
  progressSection: {
    gap: 9,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: BETTER_COLORS.ink,
  },
  progressRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  progressCount: {
    fontSize: 12,
    fontWeight: '600',
    color: BETTER_COLORS.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  progressPct: {
    fontSize: 16,
    fontWeight: '800',
    color: BETTER_COLORS.navy,
    fontVariant: ['tabular-nums'],
  },

  /* 7-Day Streak Circle Strip */
  weekStripSection: {},
  backTodayPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: BETTER_COLORS.surfaceTint,
  },
  backTodayText: {
    fontSize: 12,
    fontWeight: '700',
    color: BETTER_COLORS.cobalt,
  },
  weekCircleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  weekCircleItemWrap: {
    flex: 1,
  },
  weekCircleItem: {
    alignItems: 'center',
    gap: 6,
  },
  weekCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: BETTER_COLORS.surface,
    borderWidth: 1.5,
    borderColor: BETTER_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...BETTER_SHADOWS.cardSubtle,
  },
  weekCircleQualified: {
    backgroundColor: BETTER_COLORS.navy,
    borderColor: BETTER_COLORS.navy,
  },
  weekCircleToday: {
    backgroundColor: BETTER_COLORS.cobalt,
    borderColor: BETTER_COLORS.cobalt,
  },
  weekCircleSelected: {
    borderColor: BETTER_COLORS.yellow,
    borderWidth: 2.5,
  },
  weekCircleNum: {
    fontSize: 14,
    fontWeight: '700',
    color: BETTER_COLORS.navy,
    fontVariant: ['tabular-nums'],
  },
  weekCircleNumToday: {
    color: BETTER_COLORS.white,
    fontWeight: '800',
  },
  weekCircleNumFuture: {
    color: BETTER_COLORS.inkMuted,
  },
  weekCircleLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: BETTER_COLORS.inkMuted,
  },
  weekCircleLabelActive: {
    color: BETTER_COLORS.navy,
    fontWeight: '800',
  },

  /* Category Cards */
  categorySection: {},
  categoryGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  categoryCardFlex: {
    flex: 1,
  },
  categoryCardActive: {
    height: 86,
    ...BETTER_SHADOWS.hero,
  },
  categoryCardLight: {
    height: 86,
    backgroundColor: BETTER_COLORS.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BETTER_COLORS.border,
    ...BETTER_SHADOWS.cardSubtle,
  },
  categoryInner: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryCountActive: {
    fontSize: 15,
    fontWeight: '800',
    color: BETTER_COLORS.white,
    fontVariant: ['tabular-nums'],
  },
  categoryLabelActive: {
    fontSize: 11,
    fontWeight: '600',
    color: BETTER_COLORS.whiteSoft,
  },
  categoryCountLight: {
    fontSize: 15,
    fontWeight: '800',
    color: BETTER_COLORS.navy,
    fontVariant: ['tabular-nums'],
  },
  categoryLabelLight: {
    fontSize: 11,
    fontWeight: '600',
    color: BETTER_COLORS.inkSecondary,
  },

  /* Schedule List */
  scheduleSection: {},
  seeAllBtn: {
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: BETTER_COLORS.cobalt,
  },
  scheduleList: {
    gap: 11,
  },
  activeBlockCard: {
    ...BETTER_SHADOWS.hero,
  },
  lightBlockCard: {
    backgroundColor: BETTER_COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: BETTER_COLORS.border,
    ...BETTER_SHADOWS.cardSubtle,
  },
  lightBlockCardDone: {
    backgroundColor: '#FAFBFD',
    borderColor: BETTER_COLORS.border,
  },
  blockRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  blockCopy: {
    flex: 1,
    gap: 3,
  },
  activeEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activeYellowPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: BETTER_COLORS.yellow,
  },
  activeYellowPillText: {
    fontSize: 9,
    fontWeight: '900',
    color: BETTER_COLORS.navyDeep,
    letterSpacing: 0.6,
  },
  activeTimeText: {
    fontSize: 11,
    fontWeight: '700',
    color: BETTER_COLORS.yellow,
    fontVariant: ['tabular-nums'],
  },
  activeBlockTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: BETTER_COLORS.white,
    letterSpacing: -0.2,
  },
  activeBlockMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: BETTER_COLORS.whiteSoft,
    fontVariant: ['tabular-nums'],
  },
  lightTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lightBlockTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: BETTER_COLORS.ink,
    letterSpacing: -0.2,
  },
  lightBlockTitleDone: {
    color: BETTER_COLORS.inkMuted,
    textDecorationLine: 'line-through',
  },
  lightMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  lightBlockMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: BETTER_COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  routineTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: BETTER_COLORS.surfaceSoft,
  },
  routineTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: BETTER_COLORS.cobalt,
  },
  checkBtnDark: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1.5,
    borderColor: BETTER_COLORS.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnLight: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: BETTER_COLORS.borderStrong,
    backgroundColor: BETTER_COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnChecked: {
    backgroundColor: BETTER_COLORS.navy,
    borderColor: BETTER_COLORS.navy,
  },
  emptyCard: {
    backgroundColor: BETTER_COLORS.surface,
    borderRadius: 22,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: BETTER_COLORS.borderStrong,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: BETTER_COLORS.ink,
    marginTop: 4,
  },
  emptySub: {
    fontSize: 12,
    color: BETTER_COLORS.inkSecondary,
  },
});
