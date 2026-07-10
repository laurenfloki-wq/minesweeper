import { BRAND } from "@/config/brand";
import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Terms of use (draft)" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use" draft>
      <p>DRAFT - structured outline for solicitor review before launch. This is not final legal text.</p>
      <h2>Introduction service</h2>
      <p>
        {BRAND.name} is an introduction service. Any agreement for renovation or building work is between
        the homeowner and the trade business directly; the platform is not a party to that contract and
        does not supervise, certify or warrant any work.
      </p>
      <h2>Estimates</h2>
      <p>
        All estimates are indicative planning ranges generated from published industry benchmarks, not
        quotes, offers, or advice. The platform never represents that work is compliant, safe or approved.
      </p>
      <h2>Reviews</h2>
      <p>
        Reviews may only be left following a platform-recorded engagement. Trades have a right of reply.
        Removal happens only for legally legitimate reasons and every removal is logged.
      </p>
      <h2>TODO (solicitor)</h2>
      <p>Liability, acceptable use, subscription terms, termination, governing law (ACT), ACL interaction.</p>
    </LegalPage>
  );
}
