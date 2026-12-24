import { Template2EverAfterBloom } from "@/components/templates/template-2/Template2EverAfterBloom";
import { WEDDING_DATA } from "@/lib/wedding-data";

export default function HomePage() {
  return <Template2EverAfterBloom wedding={WEDDING_DATA} />;
}
