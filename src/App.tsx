import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { AppLayout } from '@/components/layout/AppLayout';
import { UpgradeDialog } from '@/components/common/UpgradeDialog';
import { ScrollToTop } from '@/components/layout/ScrollToTop';

const HomePage = lazy(() => import('@/pages/public/HomePage').then((m) => ({ default: m.HomePage })));
const ToolsPage = lazy(() => import('@/pages/public/ToolsPage').then((m) => ({ default: m.ToolsPage })));
const ToolLandingPage = lazy(() =>
  import('@/pages/public/ToolLandingPage').then((m) => ({ default: m.ToolLandingPage })),
);
const PricingPage = lazy(() => import('@/pages/public/PricingPage').then((m) => ({ default: m.PricingPage })));
const DocsPage = lazy(() => import('@/pages/public/DocsPage').then((m) => ({ default: m.DocsPage })));
const AboutPage = lazy(() => import('@/pages/public/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('@/pages/public/ContactPage').then((m) => ({ default: m.ContactPage })));
const PrivacyPage = lazy(() => import('@/pages/public/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('@/pages/public/TermsPage').then((m) => ({ default: m.TermsPage })));
const NotFoundPage = lazy(() => import('@/pages/public/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

const DashboardPage = lazy(() =>
  import('@/pages/app/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const SettingsPage = lazy(() =>
  import('@/pages/app/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const BillingPage = lazy(() =>
  import('@/pages/app/BillingPage').then((m) => ({ default: m.BillingPage })),
);
const ZarinpalCallbackPage = lazy(() =>
  import('@/pages/app/ZarinpalCallbackPage').then((m) => ({ default: m.ZarinpalCallbackPage })),
);
const AdminPaymentsPage = lazy(() =>
  import('@/pages/app/AdminPaymentsPage').then((m) => ({ default: m.AdminPaymentsPage })),
);
const OptimizerTool = lazy(() =>
  import('@/pages/app/tools/OptimizerTool').then((m) => ({ default: m.OptimizerTool })),
);
const PreviewTool = lazy(() =>
  import('@/pages/app/tools/PreviewTool').then((m) => ({ default: m.PreviewTool })),
);
const SpriteTool = lazy(() =>
  import('@/pages/app/tools/SpriteTool').then((m) => ({ default: m.SpriteTool })),
);
const ColorTool = lazy(() =>
  import('@/pages/app/tools/ColorTool').then((m) => ({ default: m.ColorTool })),
);
const ConverterTool = lazy(() =>
  import('@/pages/app/tools/ConverterTool').then((m) => ({ default: m.ConverterTool })),
);
const InspectorTool = lazy(() =>
  import('@/pages/app/tools/InspectorTool').then((m) => ({ default: m.InspectorTool })),
);

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/tools" element={<ToolsPage />} />
          <Route path="/tools/:slug" element={<ToolLandingPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/docs" element={<DocsPage />} />
          <Route path="/docs/:sectionId" element={<DocsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="/app" element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="optimizer" element={<OptimizerTool />} />
          <Route path="preview" element={<PreviewTool />} />
          <Route path="sprite" element={<SpriteTool />} />
          <Route path="colors" element={<ColorTool />} />
          <Route path="converter" element={<ConverterTool />} />
          <Route path="inspector" element={<InspectorTool />} />
          <Route path="billing" element={<BillingPage />} />
          <Route path="billing/callback" element={<ZarinpalCallbackPage />} />
          <Route path="admin" element={<AdminPaymentsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      <UpgradeDialog />
    </>
  );
}
