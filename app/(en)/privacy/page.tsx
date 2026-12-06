import { PrivacyNotice, privacyMetadata } from "@/components/portfolio/privacy-notice";

export const metadata = privacyMetadata("en");

export default function Page() {
  return <PrivacyNotice lang="en" />;
}
