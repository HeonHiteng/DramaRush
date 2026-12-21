import React, { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, gradients, radius, spacing, typography } from '@/theme';
import { AppButton } from '@/components/ui/AppButton';
import { PosterArt } from './PosterArt';
import { useTranslation } from '@/i18n/useTranslation';
import { useLibraryStore } from '@/store';
import { getNextEpisode } from '@/utils/nextEpisode';
import type { Episode, Series } from '@/types';

/** Height / width of the art. 2:3 keeps the title printed in the lower part of
 * a 9:16 poster inside the crop; a shorter card cuts it off. */
const POSTER_RATIO = 1.5;

interface HeroCarouselProps {
  series: Series[];
  /** Used to resolve each series' next episode to play — the same
   * "first incomplete episode, else episode 1" rule as the series detail
   * page — so "Watch Now" here starts playback immediately instead of
   * just opening the series page (that's what "More Info" is for). */
  episodes: Episode[];
}

export function HeroCarousel({ series, episodes }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<FlatList<Series>>(null);
  const progress = useLibraryStore((s) => s.progress);
  const { t } = useTranslation();
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = Math.min(windowWidth, 480) - spacing.lg * 2;

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / (cardWidth + spacing.md));
    setActiveIndex(index);
  }, [cardWidth]);

  if (series.length === 0) return null;

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={series}
        horizontal
        pagingEnabled={false}
        snapToInterval={cardWidth + spacing.md}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item: Series) => item.id}
        contentContainerStyle={styles.listContent}
        onScroll={onScroll}
        scrollEventThrottle={16}
        renderItem={({ item }: { item: Series }) => (
          <View style={[styles.card, { width: cardWidth }]}>
            <Pressable
              onPress={() => router.push(`/series/${item.id}`)}
              accessibilityRole="button"
              accessibilityLabel={item.title}
            >
              <LinearGradient
                colors={[item.bannerColorFrom, item.bannerColorTo]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.art, { height: Math.round(cardWidth * POSTER_RATIO) }]}
              >
                {item.posterImageUri ? (
                  // Shown clear, with nothing laid over it: real posters carry
                  // their own title, so ours would only repeat it.
                  <Image source={{ uri: item.posterImageUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                ) : (
                  <>
                    <PosterArt series={item} size="hero" />
                    <LinearGradient colors={gradients.scrimBottom} locations={[0.3, 0.7]} style={StyleSheet.absoluteFill} />
                    <View style={styles.textBlock}>
                      <Text style={styles.title} numberOfLines={2}>
                        {item.title}
                      </Text>
                      <Text style={styles.synopsis} numberOfLines={2}>
                        {item.synopsis}
                      </Text>
                    </View>
                  </>
                )}
              </LinearGradient>
            </Pressable>
            <View style={styles.ctaRow}>
              <AppButton
                label={t('common.watchNow')}
                onPress={() => {
                  const nextEpisode = getNextEpisode(episodes, item.id, progress);
                  router.push(nextEpisode ? `/player/${nextEpisode.id}` : `/series/${item.id}`);
                }}
                icon={<Ionicons name="play" size={16} color={colors.textInverse} />}
                style={styles.cta}
              />
              <AppButton
                label={t('common.moreInfo')}
                onPress={() => router.push(`/series/${item.id}`)}
                variant="secondary"
                icon={<Ionicons name="information-circle-outline" size={18} color={colors.textPrimary} />}
                style={styles.cta}
              />
            </View>
          </View>
        )}
      />
      <View style={styles.dots}>
        {series.map((_, i) => (
          <View key={i} style={[styles.dot, i === activeIndex && styles.dotActive]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.xl },
  listContent: { paddingHorizontal: spacing.lg },
  card: { marginRight: spacing.md },
  art: {
    borderRadius: radius.xxl,
    overflow: 'hidden',
    padding: spacing.lg,
    justifyContent: 'flex-end',
  },
  textBlock: { gap: spacing.xs },
  title: { ...typography.display, color: colors.textPrimary },
  synopsis: { ...typography.body, color: colors.textSecondary },
  // flexWrap so "More Info" drops to its own line on narrow screens instead
  // of being squeezed to zero width (its label vanished entirely at 320px
  // before this — RN doesn't ellipsize a Pressable's content, it just clips).
  ctaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  cta: { flexGrow: 1 },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.md,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceRaised,
  },
  dotActive: {
    width: 18,
    backgroundColor: colors.accent,
  },
});
