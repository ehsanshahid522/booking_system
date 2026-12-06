import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Radius, Spacing } from '@/constants/Colors';
import { bookingService, reviewService } from '@/services';
import { FormatUtils } from '@/utils/FormatUtils';
import Avatar from '@/components/Avatar';
import StatusBadge from '@/components/StatusBadge';
import { AnimatedEntrance, AnimatedPressable } from '@/components/ui/AnimatedContainer';

const TIMELINE_STEPS = ['Booked', 'Confirmed', 'Paid', 'Completed'] as const;

export default function BookingDetailScreen() {
  const router = useRouter();
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchBooking = useCallback(async () => {
    try {
      const found = await bookingService.getById(bookingId);
      if (found) {
        setBooking(found);
      } else {
        Alert.alert('Error', 'Booking not found');
        router.back();
      }
    } catch (e: any) {
      console.error('Fetch booking detail error:', e);
      Alert.alert('Error', e.response?.data?.message || 'Could not fetch booking details');
    } finally {
      setLoading(false);
    }
  }, [bookingId, router]);

  useEffect(() => {
    if (bookingId) fetchBooking();
  }, [bookingId, fetchBooking]);

  function handleCancel() {
    Alert.alert('Cancel Booking', 'Are you sure you want to cancel this booking?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Cancel Booking',
        style: 'destructive',
        onPress: async () => {
          try {
            await bookingService.updateStatus(bookingId, 'cancelled');
            Alert.alert('Cancelled', 'Your booking has been cancelled.');
            router.replace('/(customer)/my-bookings' as any);
          } catch (e: any) {
            Alert.alert('Error', e.response?.data?.message || 'Could not cancel booking');
          }
        }
      }
    ]);
  }

  async function handleSubmitReview() {
    if (!comment.trim()) {
      Alert.alert('Comment Required', 'Please write a short comment about your experience.');
      return;
    }
    try {
      setSubmittingReview(true);
      await reviewService.submitReview({
        bookingId,
        rating,
        comment: comment.trim()
      });
      setShowReviewModal(false);
      setComment('');
      Alert.alert('Thank You!', 'Your review has been submitted.');
      fetchBooking();
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message || 'Could not submit review');
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator color={Colors.gold} size="large" />
      </View>
    );
  }

  if (!booking) return null;

  const formattedDate = new Date(booking.date).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const isPaid = booking.paymentStatus === 'paid' || booking.status === 'completed';
  const currentStepIdx = booking.status === 'completed'
    ? 3
    : isPaid
      ? 2
      : booking.status === 'confirmed'
        ? 1
        : 0;
  const isCancelled = booking.status === 'cancelled' || booking.status === 'no_show';

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Appointment Pass</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing.lg }}>
        {/* Status Banner */}
        <AnimatedEntrance delay={20}>
          <LinearGradient
            colors={[Colors.goldDark + '30', Colors.card]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.statusBanner}
          >
            <View>
              <Text style={styles.bookingIdLabel}>BOOKING REFERENCE</Text>
              <Text style={styles.bookingId}># {booking._id.slice(-6).toUpperCase()}</Text>
            </View>
            <StatusBadge status={booking.status} />
          </LinearGradient>
        </AnimatedEntrance>

        {/* Visual Progress Timeline */}
        {!isCancelled && (
          <AnimatedEntrance delay={60}>
            <View style={styles.timelineCard}>
              <Text style={styles.cardLabel}>Appointment Progress</Text>
              <View style={styles.timelineRow}>
                {TIMELINE_STEPS.map((label, idx) => {
                  const done = idx <= currentStepIdx;
                  return (
                    <React.Fragment key={label}>
                      <View style={styles.timelineNode}>
                        <View style={[styles.timelineCircle, done && styles.timelineCircleDone]}>
                          <Ionicons
                            name={done ? 'checkmark' : 'ellipse-outline'}
                            size={13}
                            color={done ? Colors.black : Colors.textMuted}
                          />
                        </View>
                        <Text style={[styles.timelineText, done && styles.timelineTextDone]}>
                          {label}
                        </Text>
                      </View>
                      {idx < TIMELINE_STEPS.length - 1 && (
                        <View style={[styles.timelineLine, idx < currentStepIdx && styles.timelineLineDone]} />
                      )}
                    </React.Fragment>
                  );
                })}
              </View>
            </View>
          </AnimatedEntrance>
        )}

        {/* Barber */}
        <AnimatedEntrance delay={100}>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Salon & Stylist</Text>
            <View style={styles.barberRow}>
              <Avatar initials={FormatUtils.initials(booking.barber?.name)} color={Colors.gold} size={52} fontSize={18} />
              <View style={{ flex: 1 }}>
                <Text style={styles.barberName}>{booking.barber?.shopName || booking.barber?.name}</Text>
                <Text style={styles.barberService}>{booking.service?.name}</Text>
              </View>
              <MaterialCommunityIcons name="content-cut" size={22} color={Colors.gold} />
            </View>
          </View>
        </AnimatedEntrance>

        {/* Details */}
        <AnimatedEntrance delay={140}>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Appointment Details</Text>
            {[
              { icon: 'calendar-outline' as const, label: 'Date', value: formattedDate },
              { icon: 'time-outline' as const, label: 'Time', value: `${booking.startTime} – ${booking.endTime}` },
              { icon: 'cut-outline' as const, label: 'Service', value: booking.service?.name },
              { icon: 'chatbox-ellipses-outline' as const, label: 'Notes', value: booking.notes || 'No special instructions' }
            ].map(item => (
              <View key={item.label} style={styles.detailRow}>
                <Ionicons name={item.icon} size={16} color={Colors.gold} style={{ width: 22 }} />
                <Text style={styles.detailLabel}>{item.label}</Text>
                <Text style={styles.detailValue}>{item.value}</Text>
              </View>
            ))}
          </View>
        </AnimatedEntrance>

        {/* Payment */}
        <AnimatedEntrance delay={180}>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Payment</Text>
            {[
              { label: 'Amount', value: FormatUtils.currencyGBP(booking.amount || 0) },
              { label: 'Method', value: (booking.paymentMethod || 'Cash at Shop').toUpperCase() },
              { label: 'Status', value: isPaid ? 'Paid' : 'Unpaid' }
            ].map(item => (
              <View key={item.label} style={styles.detailRow}>
                <Text style={styles.detailLabel}>{item.label}</Text>
                <Text style={[styles.detailValue, item.label === 'Amount' && { color: Colors.goldLight, fontWeight: '800' }]}>
                  {item.value}
                </Text>
              </View>
            ))}
          </View>
        </AnimatedEntrance>

        {/* Review Display or Leave Review CTA */}
        {booking.status === 'completed' && (
          <AnimatedEntrance delay={210}>
            {booking.hasReviewed && booking.review ? (
              <View style={styles.card}>
                <Text style={styles.cardLabel}>Your Review</Text>
                <Text style={styles.reviewStars}>
                  {'★'.repeat(booking.review.rating)}{'☆'.repeat(5 - booking.review.rating)}
                </Text>
                <Text style={styles.reviewComment}>{booking.review.comment}</Text>
              </View>
            ) : (
              <AnimatedPressable style={styles.reviewBtn} onPress={() => setShowReviewModal(true)}>
                <Ionicons name="star" size={18} color={Colors.black} />
                <Text style={styles.reviewBtnText}>Rate & Review Experience</Text>
              </AnimatedPressable>
            )}
          </AnimatedEntrance>
        )}

        {/* Actions */}
        {(booking.status === 'pending' || booking.status === 'confirmed') && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.chatBtn}
              onPress={() => router.push({ pathname: '/(customer)/chat', params: { otherUserId: booking.barber?._id } } as any)}
            >
              <Text style={styles.chatBtnText}>💬 Message Barber</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}

        {!isPaid && !isCancelled && (
          <TouchableOpacity
            style={styles.payBtn}
            onPress={async () => {
              try {
                await bookingService.pay(bookingId);
                Alert.alert('Payment successful', 'Your booking is now paid.');
                fetchBooking();
              } catch (error: any) {
                Alert.alert('Payment failed', error.response?.data?.message || 'Could not complete payment');
              }
            }}
          >
            <Text style={styles.payBtnText}>Pay Now</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Review Modal */}
      <Modal visible={showReviewModal} transparent animationType="slide" onRequestClose={() => setShowReviewModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Rate Your Visit</Text>
            <View style={styles.starsPicker}>
              {[1, 2, 3, 4, 5].map(star => (
                <TouchableOpacity key={star} onPress={() => setRating(star)}>
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={32}
                    color={Colors.goldLight}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.reviewInput}
              placeholder="Share your feedback..."
              placeholderTextColor={Colors.textMuted}
              value={comment}
              onChangeText={setComment}
              multiline
              maxLength={300}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setShowReviewModal(false)}>
                <Text style={{ color: Colors.textSecondary, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSubmit} onPress={handleSubmitReview} disabled={submittingReview}>
                <Text style={{ color: Colors.black, fontWeight: '800' }}>
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: { justifyContent: 'center', alignItems: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: 56,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center'
  },
  title: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  statusBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.gold + '44',
    marginBottom: Spacing.md
  },
  bookingIdLabel: { color: Colors.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  bookingId: { color: Colors.goldLight, fontSize: 15, fontWeight: '900', letterSpacing: 1, marginTop: 2 },
  timelineCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md
  },
  timelineRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  timelineNode: { alignItems: 'center', gap: 4 },
  timelineCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  timelineCircleDone: { backgroundColor: Colors.gold, borderColor: Colors.goldLight },
  timelineText: { color: Colors.textMuted, fontSize: 10, fontWeight: '600' },
  timelineTextDone: { color: Colors.goldLight, fontWeight: '800' },
  timelineLine: { flex: 1, height: 2, backgroundColor: Colors.border, marginBottom: 16 },
  timelineLineDone: { backgroundColor: Colors.gold },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md
  },
  cardLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: Spacing.sm
  },
  barberRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  barberName: { color: Colors.text, fontSize: 16, fontWeight: '800' },
  barberService: { color: Colors.textSecondary, fontSize: 13, marginTop: 2 },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border
  },
  detailLabel: { color: Colors.textSecondary, fontSize: 14, flex: 1 },
  detailValue: { color: Colors.text, fontSize: 14, fontWeight: '600', textAlign: 'right', flex: 1 },
  reviewStars: { color: Colors.goldLight, fontSize: 16, marginBottom: 4 },
  reviewComment: { color: Colors.textSecondary, fontSize: 13, lineHeight: 20 },
  reviewBtn: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: Colors.gold,
    borderRadius: Radius.full,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md
  },
  reviewBtnText: { color: Colors.black, fontWeight: '900', fontSize: 15 },
  actionRow: { flexDirection: 'row', gap: Spacing.sm },
  chatBtn: { flex: 2, backgroundColor: Colors.gold, borderRadius: Radius.full, paddingVertical: 13, alignItems: 'center' },
  chatBtnText: { color: Colors.black, fontWeight: '800', fontSize: 14 },
  cancelBtn: {
    flex: 1,
    borderRadius: Radius.full,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.error + '88',
    backgroundColor: Colors.error + '18'
  },
  cancelBtnText: { color: Colors.error, fontWeight: '700', fontSize: 14 },
  payBtn: {
    backgroundColor: Colors.success + '22',
    borderWidth: 1,
    borderColor: Colors.success + '55',
    borderRadius: Radius.full,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: Spacing.sm
  },
  payBtnText: { color: Colors.success, fontWeight: '800', fontSize: 15 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', padding: Spacing.lg },
  modalBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.gold + '44',
    gap: Spacing.md
  },
  modalTitle: { color: Colors.text, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  starsPicker: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  reviewInput: {
    minHeight: 90,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    color: Colors.text,
    textAlignVertical: 'top'
  },
  modalBtns: { flexDirection: 'row', gap: Spacing.sm },
  modalCancel: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center'
  },
  modalSubmit: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Radius.full,
    backgroundColor: Colors.gold,
    alignItems: 'center'
  }
});
