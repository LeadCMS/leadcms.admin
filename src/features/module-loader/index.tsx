"use client";
import { ComponentType, lazy, Suspense } from "react";
import { useRouteParams } from "typesafe-routes";
import { CoreModule, coreModuleRoute, defaultModuleRoute } from "lib/router";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { Navigate } from "react-router-dom";
import { ErrorBoundary } from "react-error-boundary";
import { ErrorBoundaryFallbackPage } from "@components/error-boundary-fallback-page";

const ContentModule = lazy(() =>
  import("features/content").then((m) => ({ default: m.ContentModule }))
);
const DashboardModule = lazy(() =>
  import("features/dashboard").then((m) => ({ default: m.DashboardModule }))
);
const ContactsModule = lazy(() =>
  import("features/contacts/contacts-module").then((m) => ({ default: m.ContactsModule }))
);
const AccountsModule = lazy(() =>
  import("features/accounts/accounts-module").then((m) => ({ default: m.AccountsModule }))
);
const OrdersModule = lazy(() =>
  import("features/orders/orders-module").then((m) => ({ default: m.OrdersModule }))
);
const DomainsModule = lazy(() =>
  import("features/domains/domains-module").then((m) => ({ default: m.DomainsModule }))
);
const LinksModule = lazy(() => import("@features/links").then((m) => ({ default: m.LinksModule })));
const CommentsModule = lazy(() =>
  import("@features/comments").then((m) => ({ default: m.CommentsModule }))
);
const UnsubscribesModule = lazy(() =>
  import("@features/unsubscribes").then((m) => ({ default: m.UnsubscribesModule }))
);
const UserModule = lazy(() => import("@features/users").then((m) => ({ default: m.UserModule })));
const AboutModule = lazy(() => import("@features/about").then((m) => ({ default: m.AboutModule })));
const SegmentsModule = lazy(() =>
  import("@features/segments/segments-module").then((m) => ({ default: m.SegmentsModule }))
);
const EmailTemplatesModule = lazy(() =>
  import("@features/email-templates").then((m) => ({ default: m.EmailTemplatesModule }))
);
const ActivityLogModule = lazy(() =>
  import("@features/activity-log").then((m) => ({ default: m.ActivityLogModule }))
);
const MediaModule = lazy(() => import("@features/media/media-module"));
const SettingsModule = lazy(() =>
  import("@features/settings/settings-module").then((m) => ({ default: m.SettingsModule }))
);
const TasksModule = lazy(() => import("@features/tasks").then((m) => ({ default: m.TasksModule })));
const DeploymentsModule = lazy(() =>
  import("@features/deployments").then((m) => ({ default: m.DeploymentsModule }))
);
const CampaignsModule = lazy(() =>
  import("@features/campaigns/campaigns-module").then((m) => ({ default: m.CampaignsModule }))
);
const SequencesModule = lazy(() =>
  import("@features/sequences/sequences-module").then((m) => ({ default: m.SequencesModule }))
);
const RedirectsModule = lazy(() =>
  import("@features/redirects").then((m) => ({ default: m.RedirectsModule }))
);

// The modules the loader can render, one for every CoreModule except the ones without a module yet
// (deals). `satisfies` makes a CoreModule value with no entry here a type error, and an entry for
// deals one too, so remove it from the Exclude when a Deals module is added.
const MODULE_TABLE = {
  [CoreModule.content]: ContentModule,
  [CoreModule.contacts]: ContactsModule,
  [CoreModule.unsubscribes]: UnsubscribesModule,
  [CoreModule.links]: LinksModule,
  [CoreModule.comments]: CommentsModule,
  [CoreModule.accounts]: AccountsModule,
  [CoreModule.orders]: OrdersModule,
  [CoreModule.domains]: DomainsModule,
  [CoreModule.segments]: SegmentsModule,
  [CoreModule.users]: UserModule,
  [CoreModule.about]: AboutModule,
  [CoreModule.emailTemplates]: EmailTemplatesModule,
  [CoreModule.activityLogs]: ActivityLogModule,
  [CoreModule.dashboard]: DashboardModule,
  [CoreModule.media]: MediaModule,
  [CoreModule.settings]: SettingsModule,
  [CoreModule.tasks]: TasksModule,
  [CoreModule.deployments]: DeploymentsModule,
  [CoreModule.campaigns]: CampaignsModule,
  [CoreModule.sequences]: SequencesModule,
  [CoreModule.redirects]: RedirectsModule,
} satisfies Record<Exclude<CoreModule, CoreModule.deals>, ComponentType>;

// A module name that is not in the table (a CoreModule without a module, or a mistyped URL)
// redirects to the default route instead of rendering nothing. Object.entries takes own keys only,
// so an inherited name such as "constructor" is not a module.
const MODULE_BY_NAME = new Map<string, ComponentType>(Object.entries(MODULE_TABLE));

export const MODULE_NAMES = [...MODULE_BY_NAME.keys()];

export const ModuleLoader = () => {
  const { moduleName } = useRouteParams(coreModuleRoute);
  const Module = moduleName ? MODULE_BY_NAME.get(moduleName) : undefined;

  return (
    <ModuleWrapperProvider>
      <ErrorBoundary FallbackComponent={ErrorBoundaryFallbackPage} resetKeys={[moduleName]}>
        <Suspense fallback="Loading...">
          {Module ? <Module /> : <Navigate to={defaultModuleRoute} replace />}
        </Suspense>
      </ErrorBoundary>
    </ModuleWrapperProvider>
  );
};
