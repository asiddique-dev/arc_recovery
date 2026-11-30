import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Flag, ImageOff, MapPin } from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { Card } from '../../components/Card';
import { Tag } from '../../components/Chip';
import { IconTile, InfoRow, SectionHeader } from '../../components/ListGroup';
import { Divider } from '../../components/Misc';
import { useTheme } from '../../theme/ThemeProvider';
import { withAlpha } from '../../theme/colors';
import { RADII, SPACING } from '../../theme/tokens';
import {
  labelOf,
  NON_PAYMENT_REASONS,
  PHOTO_KINDS,
} from '../../domain/catalog';
import type { Visit } from '../../domain/types';
import { formatDateTime, formatShortDate } from '../../utils/dates';
import {
  formatCoordinate,
  formatDistance,
  formatPKR,
} from '../../utils/format';
import { outcomeVisual } from './outcome-meta';
import {
  describeContact,
  describeDetails,
  FLAG_TEXT,
} from './visit-details-text';

interface VisitSummaryProps {
  visit: Visit;
  /** Hide the timestamp while previewing an unsaved visit. */
  isPreview?: boolean;
}

export function VisitSummary({ visit, isPreview }: VisitSummaryProps) {
  const { colors } = useTheme();
  const outcome = outcomeVisual(visit.details.outcome, colors);
  const lines = describeDetails(visit.details);

  return (
    <View style={styles.root}>
      <Card
        style={[
          styles.hero,
          { backgroundColor: withAlpha(outcome.color, 0.1) },
        ]}
        elevated={false}
      >
        <IconTile icon={outcome.icon} color={outcome.color} size={46} />
        <View style={styles.flex}>
          <AppText variant="title3">{outcome.label}</AppText>
          <AppText variant="footnote" color="secondaryLabel">
            {visit.customerName} · #{visit.accountNumber}
          </AppText>
          {!isPreview ? (
            <AppText variant="footnote" color="secondaryLabel">
              {formatDateTime(visit.createdAt)}
            </AppText>
          ) : null}
        </View>
      </Card>

      {visit.flags.length > 0 ? (
        <View style={styles.flags}>
          {visit.flags.map(flag => (
            <Tag
              key={flag}
              label={FLAG_TEXT[flag]}
              color={
                flag === 'pending_approval' || flag === 'needs_verification'
                  ? colors.orange
                  : colors.red
              }
              icon={Flag}
              size="md"
            />
          ))}
        </View>
      ) : null}

      {lines.length > 0 || visit.contact || visit.reason || visit.remarks ? (
        <Card>
          {visit.contact ? (
            <InfoRow label="Met" value={describeContact(visit.contact)} />
          ) : null}
          {visit.reason ? (
            <InfoRow
              label="Reason not paid"
              value={labelOf(NON_PAYMENT_REASONS, visit.reason)}
            />
          ) : null}
          {lines.map(line => (
            <InfoRow key={line.label} label={line.label} value={line.value} />
          ))}
          {visit.remarks ? (
            <InfoRow label="Remarks" value={visit.remarks} />
          ) : null}
        </Card>
      ) : null}

      {visit.details.outcome === 'installment_plan' ? (
        <Card padded={false}>
          {visit.details.schedule.map((line, i) => (
            <View key={line.index}>
              {i > 0 ? <Divider inset={SPACING.lg} /> : null}
              <View style={styles.scheduleRow}>
                <AppText variant="subhead" color="secondaryLabel">
                  Installment {line.index} · {formatShortDate(line.dueDate)}
                </AppText>
                <AppText variant="subhead" weight="semibold" tabular>
                  {formatPKR(line.amount)}
                </AppText>
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      <View>
        <SectionHeader title="Location proof" />
        <Card>
          <View style={styles.locRow}>
            <MapPin size={18} color={colors.red} />
            <AppText variant="subhead" weight="semibold" tabular>
              {formatCoordinate(visit.location.latitude)},{' '}
              {formatCoordinate(visit.location.longitude)}
            </AppText>
          </View>
          <InfoRow
            label="GPS accuracy"
            value={`±${Math.round(visit.location.accuracy)} m`}
          />
          <InfoRow
            label="From registered address"
            value={
              visit.location.distanceFromRegistered != null
                ? formatDistance(visit.location.distanceFromRegistered)
                : 'No registered location'
            }
          />
          <InfoRow
            label="Captured"
            value={formatDateTime(visit.location.capturedAt)}
          />
        </Card>
      </View>

      <View>
        <SectionHeader title={`Photos · ${visit.photos.length}`} />
        {visit.photos.length === 0 ? (
          <Card style={styles.noPhotos}>
            <ImageOff size={20} color={colors.tertiaryLabel} />
            <AppText variant="subhead" color="secondaryLabel">
              Photos are stored on the server for this visit.
            </AppText>
          </Card>
        ) : (
          <View style={styles.photos}>
            {visit.photos.map(photo => (
              <View
                key={photo.id}
                style={[styles.photo, { backgroundColor: colors.fill }]}
              >
                {photo.uri ? (
                  <Image
                    source={{ uri: photo.uri }}
                    style={StyleSheet.absoluteFill}
                  />
                ) : null}
                <View style={styles.photoLabel}>
                  <AppText variant="caption2" tint="#FFFFFF">
                    {labelOf(PHOTO_KINDS, photo.kind)}
                  </AppText>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {visit.signature && !isPreview ? (
        <View>
          <SectionHeader title="Customer signature" />
          <Card style={styles.signature}>
            <Svg
              width="100%"
              height={140}
              viewBox={`0 0 ${visit.signature.width || 320} ${
                visit.signature.height
              }`}
            >
              {visit.signature.paths.map((d, i) => (
                <Path
                  key={i}
                  d={d}
                  stroke={colors.label}
                  strokeWidth={2.6}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </Svg>
          </Card>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: SPACING.xl },
  flex: { flex: 1, gap: 2 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  flags: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  scheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  noPhotos: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md },
  photo: {
    flexBasis: '47%',
    flexGrow: 1,
    height: 140,
    borderRadius: RADII.md,
    overflow: 'hidden',
  },
  photoLabel: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  signature: { paddingVertical: SPACING.sm },
});
