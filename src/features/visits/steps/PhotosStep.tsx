import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import {
  Camera,
  Clock,
  ImagePlus,
  MapPin,
  RotateCcw,
  Trash,
  X,
} from 'lucide-react-native';
import { AppText } from '../../../components/AppText';
import { Button } from '../../../components/Button';
import { PressableScale } from '../../../components/PressableScale';
import { Sheet } from '../../../components/Sheet';
import { toast } from '../../../components/Toast';
import { useTheme } from '../../../theme/ThemeProvider';
import { RADII, SPACING } from '../../../theme/tokens';
import { FIELD_RULES } from '../../../config/env';
import { CameraError, capturePhoto } from '../../../services/camera';
import { deleteFile } from '../../../services/files';
import { openAppSettings } from '../../../services/permissions';
import { haptics } from '../../../services/haptics';
import { labelOf, PHOTO_KINDS } from '../../../domain/catalog';
import type {
  PhotoKind,
  VisitLocation,
  VisitPhoto,
} from '../../../domain/types';
import { formatDateTime } from '../../../utils/dates';
import { formatCoordinate } from '../../../utils/format';

interface PhotosStepProps {
  photos: VisitPhoto[];
  location: VisitLocation | null;
  error?: string;
  onChange: (photos: VisitPhoto[]) => void;
}

const EXTRA_KINDS = PHOTO_KINDS.filter(k => k.value !== 'doorstep');

export function PhotosStep({
  photos,
  location,
  error,
  onChange,
}: PhotosStepProps) {
  const { colors, shadows } = useTheme();
  const [isBusy, setBusy] = useState(false);
  const [isKindSheetOpen, setKindSheetOpen] = useState(false);
  const doorstep = photos.find(p => p.kind === 'doorstep') ?? null;
  const extras = photos.filter(p => p.kind !== 'doorstep');

  const take = async (kind: PhotoKind) => {
    setBusy(true);
    try {
      const captured = await capturePhoto();
      if (!captured) {
        return;
      }
      const photo: VisitPhoto = {
        id: captured.id,
        uri: captured.uri,
        kind,
        takenAt: captured.takenAt,
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
      };
      if (kind === 'doorstep' && doorstep?.uri) {
        deleteFile(doorstep.uri);
      }
      onChange(kind === 'doorstep' ? [photo, ...extras] : [...photos, photo]);
      haptics.success();
    } catch (err) {
      haptics.error();
      if (err instanceof CameraError && err.code === 'permission_blocked') {
        toast.error('Camera blocked', 'Enable camera access in Settings.');
        openAppSettings();
      } else {
        toast.error(
          'Photo not saved',
          err instanceof Error ? err.message : undefined,
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = (photo: VisitPhoto) => {
    haptics.light();
    if (photo.uri) {
      deleteFile(photo.uri);
    }
    onChange(photos.filter(p => p.id !== photo.id));
  };

  return (
    <View style={styles.root}>
      <View>
        <AppText variant="title2">Doorstep photo</AppText>
        <AppText
          variant="subhead"
          color="secondaryLabel"
          style={styles.subtitle}
        >
          Capture the main door with the house number visible. Time and GPS are
          stamped automatically.
        </AppText>
      </View>

      {doorstep?.uri ? (
        <Animated.View
          entering={ZoomIn.springify().damping(16)}
          style={[styles.hero, shadows.raised]}
        >
          <Image
            source={{ uri: doorstep.uri }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
          <View style={styles.stamp}>
            <View style={styles.stampRow}>
              <Clock size={12} color="#FFFFFF" strokeWidth={2.4} />
              <AppText variant="caption" weight="semibold" tint="#FFFFFF">
                {formatDateTime(doorstep.takenAt)}
              </AppText>
            </View>
            {doorstep.latitude != null && doorstep.longitude != null ? (
              <View style={styles.stampRow}>
                <MapPin size={12} color="#FFFFFF" strokeWidth={2.4} />
                <AppText
                  variant="caption"
                  weight="semibold"
                  tint="#FFFFFF"
                  tabular
                >
                  {formatCoordinate(doorstep.latitude)},{' '}
                  {formatCoordinate(doorstep.longitude)}
                </AppText>
              </View>
            ) : null}
          </View>
          <View style={styles.heroActions}>
            <PressableScale
              testID="retake-doorstep"
              haptic="light"
              onPress={() => take('doorstep')}
              style={styles.glassButton}
            >
              <RotateCcw size={16} color="#FFFFFF" strokeWidth={2.4} />
              <AppText variant="footnote" weight="semibold" tint="#FFFFFF">
                Retake
              </AppText>
            </PressableScale>
            <PressableScale
              accessibilityLabel="Delete doorstep photo"
              haptic="light"
              onPress={() => remove(doorstep)}
              style={styles.glassRound}
            >
              <Trash size={16} color="#FFFFFF" strokeWidth={2.4} />
            </PressableScale>
          </View>
        </Animated.View>
      ) : (
        <PressableScale
          testID="capture-doorstep"
          haptic="medium"
          disabled={isBusy}
          onPress={() => take('doorstep')}
          style={[
            styles.placeholder,
            {
              borderColor: error ? colors.red : colors.tint,
              backgroundColor: colors.tintSoft,
            },
          ]}
        >
          <View style={[styles.cameraBadge, { backgroundColor: colors.tint }]}>
            <Camera size={30} color="#FFFFFF" strokeWidth={2.2} />
          </View>
          <AppText variant="headline" color="tint">
            Take doorstep photo
          </AppText>
          <AppText variant="footnote" color="secondaryLabel">
            Required for every visit
          </AppText>
        </PressableScale>
      )}
      {error && !doorstep ? (
        <AppText variant="footnote" color="red">
          {error}
        </AppText>
      ) : null}

      <View style={styles.extrasHeader}>
        <AppText variant="headline">Supporting photos</AppText>
        <AppText variant="footnote" color="secondaryLabel">
          {extras.length}/{FIELD_RULES.MAX_EXTRA_PHOTOS} · optional
        </AppText>
      </View>
      <View style={styles.grid}>
        {extras.map(photo => (
          <Animated.View
            key={photo.id}
            entering={FadeIn}
            style={[styles.thumb, { backgroundColor: colors.fill }]}
          >
            {photo.uri ? (
              <Image
                source={{ uri: photo.uri }}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <View style={styles.thumbLabel}>
              <AppText variant="caption2" tint="#FFFFFF">
                {labelOf(PHOTO_KINDS, photo.kind)}
              </AppText>
            </View>
            <PressableScale
              accessibilityLabel="Remove photo"
              haptic="light"
              onPress={() => remove(photo)}
              style={styles.thumbRemove}
            >
              <X size={12} color="#FFFFFF" strokeWidth={3} />
            </PressableScale>
          </Animated.View>
        ))}
        {extras.length < FIELD_RULES.MAX_EXTRA_PHOTOS ? (
          <PressableScale
            testID="add-extra-photo"
            haptic="selection"
            disabled={isBusy}
            onPress={() => setKindSheetOpen(true)}
            style={[
              styles.thumb,
              styles.addThumb,
              {
                borderColor: colors.separator,
                backgroundColor: colors.surface,
              },
            ]}
          >
            <ImagePlus size={24} color={colors.tint} strokeWidth={2} />
            <AppText variant="caption" weight="semibold" color="tint">
              Add
            </AppText>
          </PressableScale>
        ) : null}
      </View>

      <Sheet
        visible={isKindSheetOpen}
        onClose={() => setKindSheetOpen(false)}
        title="What are you photographing?"
      >
        <View style={styles.kindList}>
          {EXTRA_KINDS.map(kind => (
            <Button
              key={kind.value}
              title={kind.label}
              variant="secondary"
              onPress={() => {
                setKindSheetOpen(false);
                // Let the sheet finish closing before the camera activity takes over.
                setTimeout(() => take(kind.value), 280);
              }}
            />
          ))}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: SPACING.lg },
  subtitle: { marginTop: 4 },
  hero: {
    height: 280,
    borderRadius: RADII.xl,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  stamp: {
    position: 'absolute',
    left: SPACING.md,
    bottom: SPACING.md,
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADII.sm,
  },
  stampRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroActions: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  glassButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 17,
  },
  glassRound: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: {
    height: 240,
    borderRadius: RADII.xl,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  cameraBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  extrasHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: SPACING.sm,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md },
  thumb: {
    width: '30.5%',
    aspectRatio: 1,
    borderRadius: RADII.md,
    overflow: 'hidden',
  },
  addThumb: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  thumbLabel: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  thumbRemove: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindList: { gap: SPACING.sm },
});
