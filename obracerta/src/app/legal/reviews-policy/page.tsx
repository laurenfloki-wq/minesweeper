import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Reviews policy" };

export default function ReviewsPolicyPage() {
  return (
    <LegalPage title="Reviews Policy">
      <h2>Our commitments</h2>
      <p>
        Reviews can only be written by homeowners with a platform-recorded engagement with the trade.
        Negative reviews are published. Trades get a structured right of reply displayed alongside the
        review. Ratings are never influenced by payment: there is no pay-to-hide and no pay-to-boost.
      </p>
      <h2>Moderation</h2>
      <p>
        We remove reviews only where the Australian Consumer Law or other law requires or legitimately
        permits it: for example, reviews that are not from a genuine engagement, or content that is
        unlawful. Every removal is recorded in a moderation log with the reason.
      </p>
      <h2>Featured placement</h2>
      <p>
        Paid placement in the directory is always labelled &quot;Featured&quot;. Organic ranking and
        review scores are not for sale.
      </p>
    </LegalPage>
  );
}
