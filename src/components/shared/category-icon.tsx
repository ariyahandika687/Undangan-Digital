import {
  Baby,
  Building2,
  Cake,
  Gem,
  GraduationCap,
  Heart,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { InvitationCategorySlug } from "@/types/invitation";

const CATEGORY_ICONS: Record<InvitationCategorySlug, LucideIcon> = {
  wedding: Heart,
  birthday: Cake,
  aqiqah: Baby,
  khitanan: Sparkles,
  graduation: GraduationCap,
  anniversary: Gem,
  gathering: Users,
  "corporate-event": Building2,
};

interface CategoryIconProps {
  slug: InvitationCategorySlug;
  className?: string;
}

export function CategoryIcon({ slug, className }: CategoryIconProps) {
  const Icon = CATEGORY_ICONS[slug];
  return <Icon className={className} aria-hidden="true" strokeWidth={1.5} />;
}
