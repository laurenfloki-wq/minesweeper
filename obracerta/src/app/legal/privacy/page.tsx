import { BRAND } from "@/config/brand";
import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Privacy policy (draft)" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" draft>
      <p>
        DRAFT - structured outline for solicitor review before launch (see LAUNCH_BLOCKERS.md). This is
        not final legal text.
      </p>
      <h2>What we collect</h2>
      <p>
        Account email; the state and locality you nominate; project answers and measurements you enter;
        for trade businesses, business details including ABN and licence information. Data minimisation
        by default: nothing else is mandatory.
      </p>
      <h2>What we never do</h2>
      <p>
        {BRAND.name} never shares your contact details with a trade until you accept that trade&apos;s
        quote or explicitly share them. Briefs go only to the trades you select. We do not sell personal
        information.
      </p>
      <h2>APP compliance</h2>
      <p>
        TODO (solicitor): Australian Privacy Principles mapping, collection notice, overseas disclosure
        (cloud region ap-southeast-2), retention schedule, access and correction, complaints.
      </p>
    </LegalPage>
  );
}
