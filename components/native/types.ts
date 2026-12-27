import type { PageContent } from "../../lib/content";
import type { SiteConfig, Route } from "../../lib/site-config";

/** The props every native route component receives from PageRenderer. */
export interface NativeRouteProps {
  /** The route definition from the site config. */
  route: Route;
  /** The parsed page content from the matching JSON file in content/. */
  content: PageContent;
  /** The full site configuration. */
  config: SiteConfig;
}
