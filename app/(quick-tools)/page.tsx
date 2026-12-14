import { Schema } from "@/components/site";
import { home, pageMetadata, publicOrigin } from "@/lib/seo/metadata";

export const metadata = pageMetadata("/", home.title, home.description);
export default function HomePage() {
  return <Schema data={publicOrigin && {
    "@context": "https://schema.org", "@graph": [
      { "@type": "WebSite", "@id": `${publicOrigin}/#website`, name: "PicTaper", url: publicOrigin, inLanguage: "en" },
      { "@type": "Organization", "@id": `${publicOrigin}/#organization`, name: "PicTaper", url: publicOrigin },
    ],
  }} />;
}
