import { useState } from "react";
import { Button } from "@/components/ui/button";
import Header from "@/components/sections/header";
import Hero from "@/components/sections/hero";
import TrustedBy from "@/components/sections/trusted-by";
import DashboardShowcase from "@/components/sections/dashboard-showcase";
import Integrations from "@/components/sections/integrations";
import Testimonials from "@/components/sections/testimonials";
import FAQ from "@/components/sections/faq";
import Footer from "@/components/sections/footer";
import DemoRequestDialog from "@/components/demo-request-dialog";
import LoginDialog from "@/components/login-dialog";
import { useLocation } from "wouter";

export default function Home() {
  const [, setLocation] = useLocation();
  const [showDemoDialog, setShowDemoDialog] = useState(false);
  const [showLoginDialog, setShowLoginDialog] = useState(false);

  return (
    <div className="min-h-screen text-white relative overflow-hidden">
      <div className="relative z-10">
        <DemoRequestDialog open={showDemoDialog} onOpenChange={setShowDemoDialog} />
        <LoginDialog open={showLoginDialog} onOpenChange={setShowLoginDialog} />

        {/* Hero Section with Header */}
        <div>
          <Header onRequestDemo={() => setShowDemoDialog(true)} />
          <Hero onRequestDemo={() => setShowDemoDialog(true)} />
        </div>

        {/* Trusted By Section */}
        <TrustedBy />

        {/* Dashboard Showcase */}
        <DashboardShowcase />

        {/* Request Demo Section */}
        <div className="py-20 px-6 relative">
          <div className="container mx-auto text-center relative z-10">
            <button
              onClick={() => setShowDemoDialog(true)}
              className="bg-gradient-to-r from-[hsl(220,15%,10%)] to-[hsl(210,40%,35%)] text-white px-8 py-4 rounded-lg font-semibold text-lg hover:opacity-90 transition-all duration-300"
            >
              Request a Demo
            </button>
          </div>
        </div>

        {/* Integrations Section */}
        <Integrations />

        {/* Testimonials Section */}
        <Testimonials />

        {/* FAQ Section */}
        <FAQ />

        {/* Footer Section */}
        <Footer />
      </div>
    </div>
  );
}