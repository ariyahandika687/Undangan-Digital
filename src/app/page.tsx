import { Footer, Navbar } from "@/components/layout";
import {
  CategoriesSection,
  CustomInvitationSection,
  FaqSection,
  FeaturedTemplatesSection,
  FinalCtaSection,
  HeroSection,
  HowItWorksSection,
  TestimonialsSection,
  WhyChooseUsSection,
} from "@/features/landing/components";

/**
 * Public Website Landing Page (Stage 3).
 * Composes modular landing sections on top of the Stage 2 design system.
 */
export default function HomePage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <Navbar />

      <main id="main-content" className="flex-1">
        <HeroSection />
        <CategoriesSection />
        <FeaturedTemplatesSection />
        <WhyChooseUsSection />
        <HowItWorksSection />
        <CustomInvitationSection />
        <TestimonialsSection />
        <FaqSection />
        <FinalCtaSection />
      </main>

      <Footer />
    </div>
  );
}
