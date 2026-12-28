import { useState } from 'react';
import { MessageSquarePlus, Star } from 'lucide-react';
import { submitFeedback } from '../api/admin';
import { Button, Modal, Textarea } from './ui';
import { cn } from '../lib/cn';
import { useUiStore } from '../store/uiStore';

export function FeedbackButton() {
  const addToast = useUiStore((s) => s.addToast);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitFeedback({ rating, message });
      addToast({ type: 'success', message: 'Thank you for your feedback!' });
      setOpen(false);
      setMessage('');
      setRating(5);
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to submit feedback.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        leftIcon={MessageSquarePlus}
        onClick={() => setOpen(true)}
        className="fixed bottom-20 sm:bottom-5 left-4 z-20 shadow-lg"
      >
        Feedback
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Send Feedback"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-text">Rating</p>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  aria-label={`Rate ${n} out of 5`}
                  className={cn(
                    'p-2 rounded-xl border transition cursor-pointer',
                    n <= rating
                      ? 'bg-accent-soft border-accent/40 text-accent-text'
                      : 'bg-surface-2 border-border text-muted'
                  )}
                >
                  <Star
                    className="w-4 h-4"
                    fill={n <= rating ? 'currentColor' : 'none'}
                  />
                </button>
              ))}
            </div>
          </div>

          <Textarea
            label="Your message"
            required
            minLength={5}
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share a bug, suggestion, or what helped you most..."
          />

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Submit Feedback
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
