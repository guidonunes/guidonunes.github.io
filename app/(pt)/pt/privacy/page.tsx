import { PrivacyNotice, privacyMetadata } from "@/components/portfolio/privacy-notice";

export const metadata = privacyMetadata("pt");

export default function Page() {
  return <PrivacyNotice lang="pt" />;
}
